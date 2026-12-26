const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
require('express-async-errors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'campushub-development-secret';
const frontendRoot = path.join(__dirname, '..', 'frontend');

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

function sendError(res, status, message, details) {
  const body = { ok: false, error: message };
  if (details) body.details = details;
  return res.status(status).json(body);
}

function cleanText(value, max) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, max);
}

function parseJson(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    status: row.status,
    bio: row.bio || '',
    skills: row.skills || '',
    university: row.university || '',
    major: row.major || '',
  };
}

async function optionalAuthenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return next();
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return next();
  }
  try {
    const rows = await db.query(
      'SELECT id, full_name, email, role, status, bio, skills, university, major FROM users WHERE id = ? LIMIT 1',
      [payload.sub]
    );
    if (rows.length && rows[0].status === 'active') req.user = rows[0];
  } catch (error) {
    return next(error);
  }
  next();
}

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return sendError(res, 401, 'Authentication required.');

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return sendError(res, 401, 'Your session is invalid or expired.');
  }
  try {
    const rows = await db.query(
      'SELECT id, full_name, email, role, status, bio, skills, university, major FROM users WHERE id = ? LIMIT 1',
      [payload.sub]
    );
    if (!rows.length || rows[0].status !== 'active') {
      return sendError(res, 401, 'Your account is unavailable. Sign in again.');
    }
    req.user = rows[0];
    next();
  } catch (error) {
    return next(error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return sendError(res, 403, 'Administrator access required.');
  next();
}

function normalizeOpportunity(row) {
  if (!row) return null;
  const questions = parseJson(row.questions_json, []).map((question) => ({
    ...question,
    options: parseJson(question.options, []),
  }));
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: row.category_name || '',
    title: row.title,
    organization: row.organization,
    location: row.location || '',
    work_mode: row.work_mode || '',
    deadline: row.deadline,
    stipend: row.stipend || '',
    description: row.description || '',
    eligibility: row.eligibility || '',
    skills: row.skills || '',
    apply_url: row.apply_url || '',
    source_url: row.source_url || '',
    status: row.status,
    created_at: row.created_at,
    questions,
  };
}

async function getOpportunityById(id) {
  const rows = await db.query(
    `SELECT o.*, c.name AS category_name,
       COALESCE((SELECT JSON_ARRAYAGG(JSON_OBJECT(
         'id', q.id, 'label', q.label, 'type', q.type, 'required', q.required,
         'options', q.options_json, 'ruleNote', q.rule_note
       )) FROM opportunity_questions q WHERE q.opportunity_id = o.id), JSON_ARRAY()) AS questions_json
     FROM opportunities o LEFT JOIN categories c ON c.id = o.category_id
     WHERE o.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] ? normalizeOpportunity(rows[0]) : null;
}

function opportunitySelect(where, params, limit) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  return db.query(
    `SELECT o.*, c.name AS category_name,
       COALESCE((SELECT JSON_ARRAYAGG(JSON_OBJECT(
         'id', q.id, 'label', q.label, 'type', q.type, 'required', q.required,
         'options', q.options_json, 'ruleNote', q.rule_note
       )) FROM opportunity_questions q WHERE q.opportunity_id = o.id), JSON_ARRAY()) AS questions_json
     FROM opportunities o LEFT JOIN categories c ON c.id = o.category_id
     ${where} ORDER BY o.created_at DESC LIMIT ${safeLimit}`,
    params
  );
}

function validateOpportunity(payload, requireFull) {
  const title = cleanText(payload.title, 190);
  const organization = cleanText(payload.organization, 190);
  if (requireFull && (!title || !organization)) return 'Title and organization are required.';
  if (payload.apply_url && !/^https?:\/\/.+/i.test(payload.apply_url)) return 'Application URL must start with http:// or https://.';
  if (payload.source_url && !/^https?:\/\/.+/i.test(payload.source_url)) return 'Source URL must start with http:// or https://.';
  return null;
}

function mapQuestion(q, index) {
  const type = cleanText(q.type, 40);
  let frontendType = 'text';
  if (type === 'Multiple choice' || type === 'Dropdown') frontendType = 'radio';
  if (type === 'Checkbox') frontendType = 'checkbox';
  let options = [];
  if (frontendType === 'radio') options = ['Yes', 'No'];
  return {
    label: cleanText(q.prompt || q.label, 255) || `Question ${index + 1}`,
    type: frontendType,
    required: Boolean(q.required),
    options,
    ruleNote: cleanText(q.ruleNote, 500),
  };
}

async function replaceQuestions(connection, opportunityId, questions) {
  await connection.execute('DELETE FROM opportunity_questions WHERE opportunity_id = ?', [opportunityId]);
  for (let i = 0; i < (questions || []).length; i += 1) {
    const q = mapQuestion(questions[i], i);
    await connection.execute(
      `INSERT INTO opportunity_questions
       (opportunity_id, sort_order, label, type, required, options_json, rule_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [opportunityId, i, q.label, q.type, q.required, JSON.stringify(q.options), q.ruleNote]
    );
  }
}

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ ok: true, status: 'healthy', database: 'connected' });
  } catch (error) {
    sendError(res, 503, 'Database unavailable.', error.message);
  }
});

app.post('/api/auth/register', async (req, res) => {
  const fullName = cleanText(req.body.full_name, 120);
  const email = cleanText(req.body.email, 190).toLowerCase();
  const password = String(req.body.password || '');
  if (!fullName || !email || password.length < 8) {
    return sendError(res, 400, 'Full name, email, and an 8-character password are required.');
  }
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES (?, ?, ?, 'student', 'active')`,
      [fullName, email, hash]
    );
    const user = publicUser({
      id: result.insertId, full_name: fullName, email, role: 'student', status: 'active',
    });
    res.status(201).json({ ok: true, token: tokenFor(user), user });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 409, 'An account with that email already exists.');
    throw error;
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = cleanText(req.body.email, 190).toLowerCase();
  const password = String(req.body.password || '');
  const rows = await db.query(
    'SELECT id, full_name, email, password_hash, role, status, bio, skills, university, major FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  if (!rows.length || rows[0].status !== 'active' || !(await bcrypt.compare(password, rows[0].password_hash))) {
    return sendError(res, 401, 'Email or password is incorrect.');
  }
  const user = publicUser(rows[0]);
  res.json({ ok: true, token: tokenFor(user), user });
});

app.post('/api/auth/logout', authenticate, (req, res) => {
  res.json({ ok: true, message: 'Signed out.' });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ ok: true, user: publicUser(req.user) });
});

app.get('/api/categories', async (req, res) => {
  const rows = await db.query(
    `SELECT c.id, c.name, c.status,
       (SELECT COUNT(*) FROM opportunities o WHERE o.category_id = c.id AND o.status = 'published') AS opportunity_count
     FROM categories c ORDER BY c.name`
  );
  res.json({ ok: true, data: rows });
});

app.post('/api/categories', authenticate, requireAdmin, async (req, res) => {
  const name = cleanText(req.body.name, 120);
  if (!name) return sendError(res, 400, 'Category name is required.');
  try {
    const result = await db.query('INSERT INTO categories (name, status) VALUES (?, ?)', [name, 'active']);
    res.status(201).json({ ok: true, id: result.insertId, data: { id: result.insertId, name, status: 'active' } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 409, 'That category already exists.');
    throw error;
  }
});

app.put('/api/categories/:id', authenticate, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const updates = {};
  if (req.body.name !== undefined) updates.name = cleanText(req.body.name, 120);
  if (req.body.status !== undefined) updates.status = ['active', 'inactive'].includes(req.body.status) ? req.body.status : '';
  if (!updates.name && !updates.status) return sendError(res, 400, 'A valid name or status is required.');
  try {
    await db.query(
      'UPDATE categories SET name = COALESCE(?, name), status = COALESCE(?, status) WHERE id = ?',
      [updates.name || null, updates.status || null, id]
    );
    res.json({ ok: true, message: 'Category updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 409, 'That category already exists.');
    throw error;
  }
});

app.delete('/api/categories/:id', authenticate, requireAdmin, async (req, res) => {
  await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ ok: true, message: 'Category deleted.' });
});

app.get('/api/opportunities', optionalAuthenticate, async (req, res) => {
  const all = req.user && req.user.role === 'admin' && req.query.all === 'true';
  const where = all ? 'WHERE 1=1' : "WHERE o.status = 'published'";
  const rows = await opportunitySelect(where, [], req.query.limit);
  res.json({ ok: true, data: rows.map(normalizeOpportunity) });
});

app.get('/api/opportunities/:id', optionalAuthenticate, async (req, res) => {
  const opportunity = await getOpportunityById(req.params.id);
  if (!opportunity || (opportunity.status !== 'published' && (!req.user || req.user.role !== 'admin'))) {
    return sendError(res, 404, 'Opportunity not found.');
  }
  res.json({ ok: true, data: opportunity });
});

app.post('/api/opportunities', authenticate, requireAdmin, async (req, res) => {
  const error = validateOpportunity(req.body, true);
  if (error) return sendError(res, 400, error);
  const status = ['draft', 'published'].includes(req.body.status) ? req.body.status : 'draft';
  const result = await db.transaction(async (connection) => {
    const insert = await connection.execute(
      `INSERT INTO opportunities
       (category_id, title, organization, location, deadline, description, eligibility, skills, apply_url, source_url, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.body.category_id || null, cleanText(req.body.title, 190), cleanText(req.body.organization, 190),
        cleanText(req.body.location, 190), req.body.deadline || null, cleanText(req.body.description, 5000),
        cleanText(req.body.eligibility, 3000), cleanText(req.body.skills, 1000),
        cleanText(req.body.apply_url, 500), cleanText(req.body.source_url, 500), status, req.user.id,
      ]
    );
    await replaceQuestions(connection, insert[0].insertId, req.body.questions || []);
    return insert[0].insertId;
  });
  res.status(201).json({ ok: true, id: result, data: await getOpportunityById(result) });
});

app.put('/api/opportunities/:id', authenticate, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const currentRows = await db.query('SELECT * FROM opportunities WHERE id = ? LIMIT 1', [id]);
  if (!currentRows.length) return sendError(res, 404, 'Opportunity not found.');
  const error = validateOpportunity(req.body, false);
  if (error) return sendError(res, 400, error);
  const current = currentRows[0];
  const values = {
    category_id: req.body.category_id !== undefined ? req.body.category_id : current.category_id,
    title: req.body.title !== undefined ? cleanText(req.body.title, 190) : current.title,
    organization: req.body.organization !== undefined ? cleanText(req.body.organization, 190) : current.organization,
    location: req.body.location !== undefined ? cleanText(req.body.location, 190) : current.location,
    deadline: req.body.deadline !== undefined ? (req.body.deadline || null) : current.deadline,
    stipend: req.body.stipend !== undefined ? cleanText(req.body.stipend, 120) : current.stipend,
    description: req.body.description !== undefined ? cleanText(req.body.description, 5000) : current.description,
    eligibility: req.body.eligibility !== undefined ? cleanText(req.body.eligibility, 3000) : current.eligibility,
    skills: req.body.skills !== undefined ? cleanText(req.body.skills, 1000) : current.skills,
    apply_url: req.body.apply_url !== undefined ? cleanText(req.body.apply_url, 500) : current.apply_url,
    source_url: req.body.source_url !== undefined ? cleanText(req.body.source_url, 500) : current.source_url,
    status: req.body.status !== undefined && ['draft', 'published', 'closed', 'expired'].includes(req.body.status)
      ? req.body.status : current.status,
  };
  await db.transaction(async (connection) => {
    await connection.execute(
      `UPDATE opportunities SET category_id=?, title=?, organization=?, location=?, deadline=?, stipend=?,
       description=?, eligibility=?, skills=?, apply_url=?, source_url=?, status=? WHERE id=?`,
      [values.category_id, values.title, values.organization, values.location, values.deadline, values.stipend,
        values.description, values.eligibility, values.skills, values.apply_url, values.source_url, values.status, id]
    );
    if (Array.isArray(req.body.questions)) await replaceQuestions(connection, id, req.body.questions);
  });
  res.json({ ok: true, data: await getOpportunityById(id) });
});

app.delete('/api/opportunities/:id', authenticate, requireAdmin, async (req, res) => {
  await db.query('DELETE FROM opportunities WHERE id = ?', [req.params.id]);
  res.json({ ok: true, message: 'Opportunity deleted.' });
});

app.get('/api/student/profile', authenticate, (req, res) => {
  res.json({ ok: true, data: publicUser(req.user) });
});

app.put('/api/student/profile', authenticate, async (req, res) => {
  const fullName = cleanText(req.body.full_name, 120);
  if (!fullName) return sendError(res, 400, 'Full name is required.');
  await db.query(
    `UPDATE users SET full_name=?, bio=?, skills=?, university=?, major=? WHERE id=?`,
    [fullName, cleanText(req.body.bio, 3000), cleanText(req.body.skills, 1000),
      cleanText(req.body.university, 190), cleanText(req.body.major, 190), req.user.id]
  );
  const rows = await db.query(
    'SELECT id, full_name, email, role, status, bio, skills, university, major FROM users WHERE id=?',
    [req.user.id]
  );
  res.json({ ok: true, user: publicUser(rows[0]) });
});

app.get('/api/student/saved', authenticate, async (req, res) => {
  const rows = await db.query(
    `SELECT o.*, c.name AS category_name FROM saved_opportunities s
     JOIN opportunities o ON o.id=s.opportunity_id
     LEFT JOIN categories c ON c.id=o.category_id
     WHERE s.user_id=? ORDER BY s.saved_at DESC`,
    [req.user.id]
  );
  res.json({ ok: true, data: rows.map(normalizeOpportunity) });
});

app.post('/api/student/saved', authenticate, async (req, res) => {
  const opportunityId = Number(req.body.opportunity_id);
  if (!opportunityId) return sendError(res, 400, 'Opportunity ID is required.');
  const opportunity = await getOpportunityById(opportunityId);
  if (!opportunity) return sendError(res, 404, 'Opportunity not found.');
  await db.query(
    'INSERT IGNORE INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)',
    [req.user.id, opportunityId]
  );
  res.status(201).json({ ok: true, message: 'Opportunity saved.' });
});

app.delete('/api/student/saved/:opportunityId', authenticate, async (req, res) => {
  await db.query('DELETE FROM saved_opportunities WHERE user_id=? AND opportunity_id=?',
    [req.user.id, req.params.opportunityId]);
  res.json({ ok: true, message: 'Opportunity removed.' });
});

app.get('/api/student/applications', authenticate, async (req, res) => {
  const rows = await db.query(
    `SELECT a.*, o.title, o.organization, c.name AS category_name
     FROM applications a JOIN opportunities o ON o.id=a.opportunity_id
     LEFT JOIN categories c ON c.id=o.category_id
     WHERE a.user_id=? ORDER BY a.updated_at DESC`,
    [req.user.id]
  );
  res.json({ ok: true, data: rows.map((row) => ({
    ...row,
    answers_json: typeof row.answers_json === 'string' ? row.answers_json : JSON.stringify(row.answers_json || {}),
  })) });
});

app.post('/api/student/applications', authenticate, async (req, res) => {
  const opportunityId = Number(req.body.opportunity_id);
  if (!opportunityId) return sendError(res, 400, 'Opportunity ID is required.');
  const opportunity = await getOpportunityById(opportunityId);
  if (!opportunity) return sendError(res, 404, 'Opportunity not found.');
  const status = ['draft', 'ready_to_apply', 'applied', 'not_applied', 'withdrawn'].includes(req.body.status)
    ? req.body.status : 'draft';
  const existing = await db.query(
    'SELECT id, status FROM applications WHERE user_id=? AND opportunity_id=? LIMIT 1',
    [req.user.id, opportunityId]
  );
  if (existing.length && existing[0].status !== 'draft' && status !== 'applied' && status !== 'not_applied' && status !== 'withdrawn') {
    return sendError(res, 409, 'This opportunity has already been submitted.');
  }
  const answers = req.body.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const eligibility = cleanText(req.body.eligibility_result, 255) || (status === 'ready_to_apply' ? 'Review required' : '');
  const notes = cleanText(req.body.notes, 3000);
  await db.query(
    `INSERT INTO applications (user_id, opportunity_id, answers_json, eligibility_result, notes, status)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE answers_json=VALUES(answers_json), eligibility_result=VALUES(eligibility_result),
       notes=VALUES(notes), status=VALUES(status)`,
    [req.user.id, opportunityId, JSON.stringify(answers), eligibility, notes, status]
  );
  const rows = await db.query(
    'SELECT * FROM applications WHERE user_id=? AND opportunity_id=? LIMIT 1',
    [req.user.id, opportunityId]
  );
  res.status(existing.length ? 200 : 201).json({
    ok: true,
    data: { ...rows[0], eligibility_result: eligibility },
  });
});

app.get('/api/student/notifications', authenticate, async (req, res) => {
  const rows = await db.query(
    'SELECT id, title, message, read_at, created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC',
    [req.user.id]
  );
  res.json({ ok: true, data: rows });
});

app.put('/api/student/notifications/read-all', authenticate, async (req, res) => {
  await db.query('UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE user_id=? AND read_at IS NULL', [req.user.id]);
  res.json({ ok: true, message: 'Notifications marked read.' });
});

app.post('/api/student/submissions', authenticate, async (req, res) => {
  const title = cleanText(req.body.title, 190);
  const organization = cleanText(req.body.organization, 190);
  if (!title || !organization) return sendError(res, 400, 'Title and organization are required.');
  const result = await db.query(
    `INSERT INTO opportunity_submissions
     (submitted_by, category_name, title, organization, location, deadline, description, eligibility, skills, apply_url, source_url, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [req.user.id, cleanText(req.body.category_name, 120), title, organization,
      cleanText(req.body.location, 190), req.body.deadline || null, cleanText(req.body.description, 5000),
      cleanText(req.body.eligibility, 3000), cleanText(req.body.skills, 1000),
      cleanText(req.body.apply_url, 500), cleanText(req.body.source_url, 500)]
  );
  res.status(201).json({ ok: true, id: result.insertId });
});

app.post('/api/contact', async (req, res) => {
  const name = cleanText(req.body.name, 120);
  const email = cleanText(req.body.email, 190);
  const message = cleanText(req.body.message, 5000);
  if (!name || !email || !message) return sendError(res, 400, 'Name, email, and message are required.');
  await db.query(
    'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
    [name, email, cleanText(req.body.subject, 190), message]
  );
  res.status(201).json({ ok: true, message: 'Your message has been received.' });
});

app.get('/api/admin/analytics', authenticate, requireAdmin, async (req, res) => {
  const rows = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role='student') AS students,
       (SELECT COUNT(*) FROM opportunities WHERE status='published') AS published_opportunities,
       (SELECT COUNT(*) FROM applications) AS applications,
       (SELECT COUNT(*) FROM opportunity_submissions WHERE status='pending') AS pending_submissions`
  );
  res.json({ ok: true, data: rows[0] });
});

app.get('/api/admin/students', authenticate, requireAdmin, async (req, res) => {
  const rows = await db.query(
    'SELECT id, full_name, email, role, status, created_at FROM users WHERE role=? ORDER BY created_at DESC',
    ['student']
  );
  res.json({ ok: true, data: rows });
});

app.put('/api/admin/students/:id/status', authenticate, requireAdmin, async (req, res) => {
  const status = ['active', 'inactive'].includes(req.body.status) ? req.body.status : '';
  if (!status) return sendError(res, 400, 'Status must be active or inactive.');
  await db.query('UPDATE users SET status=? WHERE id=? AND role=?', [status, req.params.id, 'student']);
  res.json({ ok: true, message: 'Student status updated.' });
});

app.get('/api/admin/submissions', authenticate, requireAdmin, async (req, res) => {
  const rows = await db.query(
    `SELECT s.*, u.full_name AS submitted_by_name FROM opportunity_submissions s
     JOIN users u ON u.id=s.submitted_by WHERE s.status='pending' ORDER BY s.created_at DESC`
  );
  res.json({ ok: true, data: rows });
});

app.put('/api/admin/submissions/:id/decision', authenticate, requireAdmin, async (req, res) => {
  const decision = ['approved', 'rejected'].includes(req.body.decision) ? req.body.decision : '';
  if (!decision) return sendError(res, 400, 'Decision must be approved or rejected.');
  const rows = await db.query('SELECT * FROM opportunity_submissions WHERE id=? AND status=? LIMIT 1',
    [req.params.id, 'pending']);
  if (!rows.length) return sendError(res, 404, 'Pending submission not found.');

  await db.transaction(async (connection) => {
    await connection.execute(
      'UPDATE opportunity_submissions SET status=?, reviewer_note=?, reviewed_at=CURRENT_TIMESTAMP WHERE id=?',
      [decision, cleanText(req.body.reviewer_note, 3000), req.params.id]
    );
    if (decision === 'approved') {
      const submission = rows[0];
      let category = await connection.execute('SELECT id FROM categories WHERE name=? LIMIT 1', [submission.category_name]);
      let categoryId = category[0][0] ? category[0][0].id : null;
      if (!categoryId) {
        const created = await connection.execute('INSERT INTO categories (name, status) VALUES (?, ?)',
          [submission.category_name || 'General', 'active']);
        categoryId = created[0].insertId;
      }
      await connection.execute(
        `INSERT INTO opportunities
         (category_id, title, organization, location, deadline, description, eligibility, skills, apply_url, source_url, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
        [categoryId, submission.title, submission.organization, submission.location, submission.deadline,
          submission.description, submission.eligibility, submission.skills, submission.apply_url,
          submission.source_url, req.user.id]
      );
    }
  });
  res.json({ ok: true, message: decision === 'approved' ? 'Submission approved and published.' : 'Submission rejected.' });
});

app.get('/api/admin/settings', authenticate, requireAdmin, async (req, res) => {
  const rows = await db.query('SELECT setting_key, setting_value FROM site_settings');
  const settings = {};
  rows.forEach((row) => { settings[row.setting_key] = parseJson(row.setting_value, {}); });
  res.json({ ok: true, data: settings });
});

app.put('/api/admin/settings', authenticate, requireAdmin, async (req, res) => {
  const settings = req.body.settings && typeof req.body.settings === 'object' ? req.body.settings : {};
  for (const [key, value] of Object.entries(settings)) {
    await db.query(
      `INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
      [cleanText(key, 120), JSON.stringify(value)]
    );
  }
  res.json({ ok: true, message: 'Settings saved.' });
});

app.use('/api', (req, res) => sendError(res, 404, 'API route not found.'));

app.use('/backend', (req, res) => sendError(res, 404, 'Not found.'));
app.get('/', (req, res) => res.redirect(308, '/pages/campushub_homepage.html'));
app.get(/^\/(campushub[^/]*\.html)$/i, (req, res) =>
  res.redirect(308, '/pages/' + req.params[0])
);
app.use(express.static(frontendRoot, {
  index: 'campushub_homepage.html',
  extensions: ['html'],
  dotfiles: 'deny',
}));
app.get('*', (req, res) =>
  res.sendFile(path.join(frontendRoot, 'pages', 'campushub_homepage.html'))
);

app.use((error, req, res, next) => {
  console.error(error);
  if (error.type === 'entity.parse.failed') return sendError(res, 400, 'Request body must be valid JSON.');
  sendError(res, 500, 'The server could not complete the request.');
});

async function start() {
  try {
    await db.initialize();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`CampusHub running at http://localhost:${PORT}`);
      console.log(`Frontend: http://localhost:${PORT}/pages/campushub_homepage.html`);
    });
  } catch (error) {
    console.error('CampusHub failed to start:', error.message);
    process.exit(1);
  }
}

start();
