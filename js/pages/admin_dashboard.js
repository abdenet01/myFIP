/* CampusHub — Admin dashboard */

var API = window.CampusHubAPI;
var U = window.UI;
var A = window.CampusHubActions = window.CampusHubActions || {};

function setText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value;
}

function showError(message) {
  var list = document.getElementById('submissions-list');
  if (list) list.innerHTML = '<p class="font-body text-body-md text-error">' + U.esc(message) + '</p>';
}

function renderAnalytics(data) {
  var container = document.getElementById('analytics-section');
  if (!container) return;
  if (!data || typeof data !== 'object') {
    container.innerHTML = '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">No analytics data was returned.</p>';
    return;
  }
  container.innerHTML = Object.keys(data).map(function (key) {
    var value = data[key];
    var display = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return '<article class="p-gutter-lg rounded-md border border-light-border d-border bg-light-surface-card d-bg-card"><span class="font-label text-label-md text-light-on-surface-muted d-text-muted">' +
      U.esc(key.replace(/_/g, ' ')) + '</span><strong class="font-display text-headline-md block">' + U.esc(display) + '</strong></article>';
  }).join('') || '<p>No analytics data was returned.</p>';
}

function renderSubmissions(rows) {
  var list = document.getElementById('submissions-list');
  if (!list) return;
  setText('stat-pending-count', String(rows.length));
  setText('sidebar-pending-badge', String(rows.length));
  list.innerHTML = rows.map(function (submission) {
    var id = submission.id;
    var title = submission.title || submission.opportunity_title || 'Submission #' + id;
    var organization = submission.organization || '';
    var category = submission.category_name || submission.category || '';
    return '<div class="submission-row p-gutter-md rounded border border-light-border d-border flex flex-col sm-flex-row sm-items-center justify-between gap-gutter-sm">' +
      '<div><strong>' + U.esc(title) + '</strong><p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' +
      U.esc(organization) + (category ? ' • ' + U.esc(category) : '') + '</p></div>' +
      '<div class="flex gap-2"><button type="button" data-action="approveSubmission" data-args="[' + id + ']" class="min-h-10 px-3 rounded bg-light-primary d-bg-primary text-light-on-primary d-text-on-primary">Approve</button>' +
      '<button type="button" data-action="rejectSubmission" data-args="[' + id + ']" class="min-h-10 px-3 rounded border border-light-border d-border">Reject</button></div></div>';
  }).join('') || '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">No pending submissions.</p>';
}

function decide(id, decision) {
  var note = decision === 'rejected' ? prompt('Reviewer note (optional):') || '' : '';
  API.decideSubmission(id, decision, note).then(function (res) {
    if (!res.ok) return showError(res.error || 'The submission decision could not be saved.');
    loadSubmissions();
  });
}

function approveSubmission(id) {
  decide(id, 'approved');
}

function rejectSubmission(id) {
  decide(id, 'rejected');
}

function loadSubmissions() {
  API.getAdminSubmissions().then(function (res) {
    if (!res.ok) return showError(res.error || 'Submissions could not be loaded.');
    renderSubmissions(res.data || []);
  });
}

function loadUsers() {
  var body = document.getElementById('admin-modal-body');
  API.getAdminStudents().then(function (res) {
    if (!res.ok) {
      body.textContent = res.error || 'Students could not be loaded.';
      return;
    }
    body.innerHTML = (res.data || []).map(function (user) {
      var status = user.status || 'active';
      return '<div class="flex items-center justify-between gap-2 p-2 border-b border-light-border d-border"><div><strong>' +
        U.esc(user.full_name || user.name || 'Student') + '</strong><p>' + U.esc(user.email || '') + '</p></div>' +
        '<button type="button" data-action="setStudentStatus" data-args="[' + user.id + ',&quot;' + (status === 'active' ? 'inactive' : 'active') + '&quot;]" class="min-h-10 px-3 rounded border border-light-border d-border">' +
        (status === 'active' ? 'Deactivate' : 'Activate') + '</button></div>';
    }).join('') || '<p>No students found.</p>';
  });
}

function setStudentStatus(id, status) {
  API.setStudentStatus(id, status).then(function (res) {
    if (!res.ok) {
      document.getElementById('admin-modal-body').textContent = res.error || 'Student status could not be updated.';
      return;
    }
    loadUsers();
  });
}

function openAdminModal(title, body) {
  document.getElementById('admin-modal-title').textContent = title;
  document.getElementById('admin-modal-body').textContent = body || '';
  document.getElementById('admin-modal').removeAttribute('hidden');
  if (title === 'Manage Users') loadUsers();
  if (title === 'Add New Opportunity') {
    document.getElementById('admin-modal-body').innerHTML = '<a href="campushub_create_new_opportunity.html" class="font-label text-label-lg text-light-primary d-text-primary">Open Create Opportunity</a>';
  }
  if (title === 'Admin Notifications') {
    document.getElementById('admin-modal-body').textContent = 'No admin notification endpoint is configured in the current frontend API contract.';
  }
  if (title === 'Admin Profile') {
    var user = API.getUser();
    document.getElementById('admin-modal-body').textContent = user
      ? (user.full_name || user.name || '') + (user.email ? ' • ' + user.email : '')
      : 'No authenticated user was found.';
  }
}

function closeAdminModal() {
  document.getElementById('admin-modal').setAttribute('hidden', '');
}

function openMobileSidebar() {
  document.getElementById('mobile-sidebar').removeAttribute('hidden');
}

function closeMobileSidebar() {
  document.getElementById('mobile-sidebar').setAttribute('hidden', '');
}

function load() {
  API.me().then(function (res) {
    if (!res.ok || !res.user || res.user.role !== 'admin') {
      window.location.href = 'campushub_student_login.html';
      return;
    }
    if (window.CampusHubHydrateUser) window.CampusHubHydrateUser(res.user);
    var activity = document.getElementById('admin-activity-log');
    if (activity) activity.innerHTML = '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">No admin activity endpoint is configured.</li>';
    API.getAdminAnalytics().then(function (analytics) {
      if (!analytics.ok) {
        document.getElementById('analytics-section').innerHTML = '<p class="font-body text-body-md text-error">' + U.esc(analytics.error || 'Analytics could not be loaded.') + '</p>';
      } else {
        var analyticsData = analytics.data || Object.assign({}, analytics);
        delete analyticsData.ok;
        delete analyticsData.status;
        renderAnalytics(analyticsData);
      }
    });
    loadSubmissions();
  });
}

A.approveSubmission = approveSubmission;
A.rejectSubmission = rejectSubmission;
A.setStudentStatus = setStudentStatus;
A.closeAdminModal = closeAdminModal;
A.closeMobileSidebar = closeMobileSidebar;
A.openAdminModal = openAdminModal;
A.openMobileSidebar = openMobileSidebar;

load();
