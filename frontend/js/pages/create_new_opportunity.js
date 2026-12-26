/* CampusHub — External JavaScript for campushub_create_new_opportunity.html */

var questions = [
      { id: 1, prompt: 'Why are you interested in this opportunity?', type: 'Long text', required: true, hasRule: false, ruleNote: '' },
      { id: 2, prompt: 'Are you available during the required program dates?', type: 'Multiple choice', required: true, hasRule: true, ruleNote: 'Must select "Yes" to pass eligibility check' }
    ];
    var nextQId = 3;

    var questionTypes = [
      'Short text',
      'Long text',
      'Multiple choice',
      'Checkbox',
      'Dropdown',
      'File upload',
      'URL input',
      'Date'
    ];

    function renderQuestions() {
      var container = document.getElementById('question-builder-list');
      container.innerHTML = questions.map(function (q, idx) {
        var opts = questionTypes.map(function (t) {
          return '<option value="' + t + '" ' + (q.type === t ? 'selected' : '') + '>' + t + '</option>';
        }).join('');
        return (
          '<div class="p-gutter-md rounded border border-light-border d-border bg-light-surface d-bg-surface flex flex-col gap-gutter-sm">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<span class="font-label text-label-md text-light-primary d-text-primary" data-design-text-token="label-md">Question ' + (idx + 1) + '</span>' +
              '<button type="button" data-action="removeQuestion" data-args="[' + q.id + ']" aria-label="Remove question ' + (idx + 1) + '" class="min-h-10 px-2h rounded border border-light-border d-border text-error font-label text-label-sm cursor-pointer" data-design-text-token="label-sm">Remove</button>' +
            '</div>' +
            '<div class="grid grid-cols-1 md-grid-cols-12 gap-gutter-sm">' +
              '<div class="md-col-span-6 flex flex-col gap-1">' +
                '<label class="font-label text-label-sm text-light-on-surface-muted d-text-muted" data-design-text-token="label-sm">Question Prompt</label>' +
                '<input type="text" value="' + q.prompt.replace(/"/g, '&quot;') + '" data-change-action="updateQuestion" data-change-args="[' + q.id + ',&quot;prompt&quot;,&quot;$value&quot;]" class="w-full min-h-44 px-3 rounded border border-light-border d-border bg-light-surface-card d-bg-card font-body text-body-md" />' +
              '</div>' +
              '<div class="md-col-span-3 flex flex-col gap-1">' +
                '<label class="font-label text-label-sm text-light-on-surface-muted d-text-muted" data-design-text-token="label-sm">Question Type</label>' +
                '<select data-change-action="updateQuestion" data-change-args="[' + q.id + ',&quot;type&quot;,&quot;$value&quot;]" class="w-full min-h-44 px-3 rounded border border-light-border d-border bg-light-surface-card d-bg-card font-body text-body-md">' + opts + '</select>' +
              '</div>' +
              '<div class="md-col-span-3 flex flex-col gap-1">' +
                '<label class="font-label text-label-sm text-light-on-surface-muted d-text-muted" data-design-text-token="label-sm">Requirement</label>' +
                '<select data-change-action="updateQuestionReq" data-change-args="[' + q.id + ',&quot;$value&quot;]" class="w-full min-h-44 px-3 rounded border border-light-border d-border bg-light-surface-card d-bg-card font-body text-body-md">' +
                  '<option value="required" ' + (q.required ? 'selected' : '') + '>Required</option>' +
                  '<option value="optional" ' + (!q.required ? 'selected' : '') + '>Optional</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="flex flex-col sm-flex-row sm-items-center gap-gutter-sm pt-1">' +
              '<label class="inline-flex items-center gap-2 cursor-pointer">' +
                '<input type="checkbox" ' + (q.hasRule ? 'checked' : '') + ' data-change-action="updateQuestion" data-change-args="[' + q.id + ',&quot;hasRule&quot;,&quot;$checked&quot;]" class="rounded border-light-border d-border text-light-primary d-text-primary" />' +
                '<span class="font-label text-label-sm text-light-on-surface d-text-surface" data-design-text-token="label-sm">Associate eligibility rule with answer</span>' +
              '</label>' +
              (q.hasRule ? '<input type="text" value="' + q.ruleNote.replace(/"/g, '&quot;') + '" placeholder="Specify expected answer or rule..." data-change-action="updateQuestion" data-change-args="[' + q.id + ',&quot;ruleNote&quot;,&quot;$value&quot;]" class="flex-1 min-h-10 px-3 rounded border border-light-border d-border bg-light-surface-card d-bg-card font-body text-body-md" />' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    function addQuestion() {
      questions.push({ id: nextQId++, prompt: 'New opportunity-specific question', type: 'Short text', required: false, hasRule: false, ruleNote: '' });
      renderQuestions();
    }

    function removeQuestion(id) {
      questions = questions.filter(function (q) { return q.id !== id; });
      renderQuestions();
    }

    function updateQuestion(id, key, val) {
      questions.forEach(function (q) {
        if (q.id === id) q[key] = val;
      });
      if (key === 'hasRule') renderQuestions();
    }

    function updateProgress() {
      var fields = ['opp-title', 'opp-org', 'opp-location', 'opp-short-desc', 'opp-full-desc', 'opp-elig-req', 'opp-deadline', 'opp-url'];
      var filled = 0;
      fields.forEach(function (id) {
        var el = document.getElementById(id);
        if (el && el.value.trim().length > 0) filled++;
      });
      var pct = Math.max(10, Math.round((filled / fields.length) * 100));
      document.getElementById('form-progress-badge').textContent = pct + '% Complete';
      document.getElementById('form-progress-bar').style.width = pct + '%';
    }

    function showFeedback(text, isError) {
      var banner = document.getElementById('admin-feedback');
      var icon = document.getElementById('admin-feedback-icon');
      document.getElementById('admin-feedback-text').textContent = text;
      icon.textContent = isError ? 'error' : 'check_circle';
      icon.className = 'material-symbols-outlined fs-20 shrink-0 ' + (isError ? 'text-error' : 'text-success');
      banner.removeAttribute('hidden');
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function validateForm() {
      var ok = true;
      function check(id, errId, cond) {
        var el = document.getElementById(id);
        var err = document.getElementById(errId);
        if (cond(el.value)) {
          err.setAttribute('hidden', '');
          return true;
        }
        err.removeAttribute('hidden');
        return false;
      }
      ok = check('opp-title', 'err-opp-title', function (v) { return v.trim().length > 0; }) && ok;
      ok = check('opp-org', 'err-opp-org', function (v) { return v.trim().length > 0; }) && ok;
      ok = check('opp-short-desc', 'err-opp-short-desc', function (v) { return v.trim().length > 0; }) && ok;
      ok = check('opp-deadline', 'err-opp-deadline', function (v) { return v.trim().length > 0; }) && ok;
      ok = check('opp-url', 'err-opp-url', function (v) { return /^https?:\/\/.+/.test(v.trim()); }) && ok;
      return ok;
    }

    function buildPayload(status) {
      var shortDescription = (document.getElementById('opp-short-desc').value || '').trim();
      var fullDescription = (document.getElementById('opp-full-desc').value || '').trim();
      return {
        title: (document.getElementById('opp-title').value || '').trim(),
        organization: (document.getElementById('opp-org').value || '').trim(),
        category_id: (document.getElementById('opp-category').value || '').trim(),
        location: (document.getElementById('opp-location').value || 'Remote').trim(),
        deadline: (document.getElementById('opp-deadline').value || '').trim(),
        description: fullDescription || shortDescription,
        eligibility: (document.getElementById('opp-elig-req') ? document.getElementById('opp-elig-req').value : '').trim(),
        skills: (document.getElementById('opp-skills') ? document.getElementById('opp-skills').value : '').trim(),
        apply_url: (document.getElementById('opp-url').value || '').trim(),
        status: status,
        questions: questions,
      };
    }

    function saveDraft() {
      if (!window.CampusHubAPI) {
        showFeedback('The API service is unavailable. The draft was not saved.', true);
        return;
      }
      window.CampusHubAPI.createOpportunity(buildPayload('draft')).then(function (res) {
        if (res.ok) {
          showFeedback('Draft saved. Continue editing from Manage Opportunities.', false);
        } else {
          showFeedback(res.error || 'The draft could not be saved.', true);
        }
      });
    }

    function publishOpportunity() {
      if (!validateForm()) {
        showFeedback('Please complete all required fields and provide a valid https:// application URL before publishing.', true);
        return;
      }
      if (!window.CampusHubAPI) {
        showFeedback('The API service is unavailable. The opportunity was not published.', true);
        return;
      }
      window.CampusHubAPI.createOpportunity(buildPayload('published')).then(function (res) {
        if (res.ok) {
          showFeedback('Opportunity saved to MySQL database (ID #' + res.id + ') and published for CampusHub students!', false);
        } else {
          showFeedback(res.error || 'Please sign in with a backend-provided administrator account to publish opportunities.', true);
        }
      });
    }

    function openPreview() {
      var title = document.getElementById('opp-title').value.trim() || 'Untitled Opportunity';
      var org = document.getElementById('opp-org').value.trim() || 'Organization Name';
      var catEl = document.getElementById('opp-category'); var cat = catEl.selectedOptions[0] ? catEl.selectedOptions[0].text : '';
      var dl = document.getElementById('opp-deadline').value || 'No deadline set';
      document.getElementById('preview-modal-body').innerHTML =
        '<p><strong>Title:</strong> ' + title + '</p>' +
        '<p><strong>Organization:</strong> ' + org + '</p>' +
        '<p><strong>Category:</strong> ' + cat + '</p>' +
        '<p><strong>Deadline:</strong> ' + dl + '</p>' +
        '<p><strong>Custom Questions:</strong> ' + questions.length + ' configured</p>';
      document.getElementById('preview-modal').removeAttribute('hidden');
    }

    function closePreview() {
      document.getElementById('preview-modal').setAttribute('hidden', '');
    }

    function openMobileSidebar() {
      document.getElementById('mobile-sidebar').removeAttribute('hidden');
    }

    function closeMobileSidebar() {
      document.getElementById('mobile-sidebar').setAttribute('hidden', '');
    }

    renderQuestions();
    updateProgress();


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof addQuestion === 'function') window.CampusHubActions.addQuestion = addQuestion;
if (typeof check === 'function') window.CampusHubActions.check = check;
if (typeof closeMobileSidebar === 'function') window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;
if (typeof closePreview === 'function') window.CampusHubActions.closePreview = closePreview;
if (typeof openMobileSidebar === 'function') window.CampusHubActions.openMobileSidebar = openMobileSidebar;
if (typeof openPreview === 'function') window.CampusHubActions.openPreview = openPreview;
if (typeof publishOpportunity === 'function') window.CampusHubActions.publishOpportunity = publishOpportunity;
if (typeof removeQuestion === 'function') window.CampusHubActions.removeQuestion = removeQuestion;
if (typeof renderQuestions === 'function') window.CampusHubActions.renderQuestions = renderQuestions;
if (typeof saveDraft === 'function') window.CampusHubActions.saveDraft = saveDraft;
if (typeof showFeedback === 'function') window.CampusHubActions.showFeedback = showFeedback;
if (typeof updateProgress === 'function') window.CampusHubActions.updateProgress = updateProgress;
if (typeof updateQuestion === 'function') window.CampusHubActions.updateQuestion = updateQuestion;
if (typeof validateForm === 'function') window.CampusHubActions.validateForm = validateForm;
window.CampusHubActions.updateQuestionReq = function (id, val) { updateQuestion(id, 'required', val === 'required'); };

window.CampusHubAPI.me().then(function (me) {
  if (!me.ok || !me.user || me.user.role !== 'admin') {
    window.location.href = 'campushub_student_login.html';
    return;
  }
  window.CampusHubAPI.getCategories().then(function(r){var el=document.getElementById('opp-category');if(!r.ok||!el)return;
   el.innerHTML=r.data.filter(function(c){return c.status==='active';}).map(function(c){return '<option value="'+c.id+'">'+window.UI.esc(c.name)+'</option>';}).join('');});
});
