/* CampusHub — Application questionnaire */

var opportunityId = Number(new URLSearchParams(window.location.search).get('id'));
var opportunity = null;
var existingApplication = null;
var currentStep = 1;
var adminQuestions = [];

function setFeedback(text, isError) {
  var banner = document.getElementById('feedback-banner');
  var icon = document.getElementById('feedback-icon');
  document.getElementById('feedback-text').textContent = text;
  icon.textContent = isError ? 'error' : 'check_circle';
  icon.className = 'material-symbols-outlined fs-20 shrink-0 ' + (isError ? 'text-error' : 'text-success');
  banner.removeAttribute('hidden');
}

function showApiError(res) {
  setFeedback((res && res.error) || 'The questionnaire could not be saved. Please try again.', true);
}

function updateStepUI() {
  for (var step = 1; step <= 4; step++) {
    var panel = document.getElementById('step-panel-' + step);
    var button = document.getElementById('stepper-' + step);
    if (step === currentStep) {
      panel.removeAttribute('hidden');
      button.className = 'w-full p-2h rounded border border-light-primary d-border-primary bg-light-surface-elevated d-bg-elevated text-left flex items-center gap-2 cursor-pointer';
    } else {
      panel.setAttribute('hidden', '');
      button.className = 'w-full p-2h rounded border border-light-border d-border bg-light-surface d-bg-surface text-left flex items-center gap-2 cursor-pointer';
    }
  }
  var percent = currentStep * 25;
  document.getElementById('step-progress-badge').textContent = 'Step ' + currentStep + ' of 4 • ' + percent + '%';
  document.getElementById('app-progress-fill').style.width = percent + '%';
  document.getElementById('app-progress-role').setAttribute('aria-valuenow', String(percent));
  document.getElementById('btn-back').hidden = currentStep === 1;
  document.getElementById('btn-continue-label').textContent = currentStep === 4 ? 'Complete & Proceed' : 'Continue';
}

function validateStep(step) {
  var ids = step === 1
    ? ['q-university', 'q-department']
    : step === 2
      ? ['q-intro', 'q-skills', 'q-motivation']
      : [];
  var valid = true;
  ids.forEach(function (id) {
    var input = document.getElementById(id);
    var error = document.getElementById('err-' + id);
    var ok = input && input.value.trim().length > 0;
    if (error) error.hidden = ok;
    valid = ok && valid;
  });
  if (step === 4) {
    adminQuestions.forEach(function (question) {
      if (!question.required) return;
      var input = question.type === 'radio'
        ? document.querySelector('input[name="' + question.id + '"]:checked')
        : document.getElementById(question.id);
      var error = document.getElementById('err-' + question.id);
      var ok = input && (question.type === 'radio' || input.value.trim().length > 0);
      if (error) error.hidden = ok;
      valid = ok && valid;
    });
  }
  if (!valid) setFeedback('Please complete all required fields in this step.', true);
  return valid;
}

function collectAnswers() {
  var answers = {};
  ['q-telegram', 'q-university', 'q-department', 'q-year', 'q-intro', 'q-skills',
    'q-experience', 'q-motivation', 'link-github', 'link-drive', 'link-linkedin', 'link-portfolio']
    .forEach(function (id) {
      var input = document.getElementById(id);
      if (input) answers[id] = input.value.trim();
    });
  adminQuestions.forEach(function (question) {
    var input = question.type === 'radio'
      ? document.querySelector('input[name="' + question.id + '"]:checked')
      : document.getElementById(question.id);
    if (input) answers[question.id] = input.value.trim();
  });
  return answers;
}

function submit(status) {
  if (!opportunityId || !window.CampusHubAPI || !window.CampusHubAPI.getToken()) {
    setFeedback('Sign in to save or submit this questionnaire.', true);
    return;
  }
  if (existingApplication && existingApplication.status !== 'draft') {
    setFeedback('This opportunity has already been submitted.', true);
    return;
  }
  var payload = {
    opportunity_id: opportunityId,
    answers: collectAnswers(),
    status: status
  };
  if (existingApplication && existingApplication.eligibility_result) {
    payload.eligibility_result = existingApplication.eligibility_result;
  }
  window.CampusHubAPI.submitApplication(payload).then(function (res) {
    if (!res.ok) return showApiError(res);
    if (status === 'draft') {
      setFeedback('Draft saved to your application list.', false);
    } else {
      var result = (res.data && res.data.eligibility_result) || (existingApplication && existingApplication.eligibility_result);
      document.getElementById('completion-description').textContent = opportunity && opportunity.organization
        ? 'Your responses are saved. Proceed to ' + opportunity.organization + '’s official application portal.'
        : 'Your responses are saved. Proceed to the organization’s official application portal.';
      document.getElementById('completion-eligibility').textContent = result
        ? 'Eligibility result: ' + result
        : 'Eligibility result was not returned by the API.';
      document.getElementById('questionnaire-form').setAttribute('hidden', '');
      document.getElementById('completion-card').removeAttribute('hidden');
    }
  });
}

function nextStep() {
  if (!validateStep(currentStep)) return;
  if (currentStep < 4) {
    currentStep++;
    updateStepUI();
  } else {
    submit('ready_to_apply');
  }
}

function prevStep() {
  if (currentStep > 1) {
    currentStep--;
    updateStepUI();
  }
}

function goToStep(step) {
  currentStep = step;
  updateStepUI();
}

function saveDraft() {
  submit('draft');
}

function renderDynamicQuestions() {
  var container = document.getElementById('dynamic-questions-container');
  container.innerHTML = adminQuestions.map(function (question) {
    var required = question.required;
    var badge = required
      ? '<span class="px-2 py-half rounded bg-light-peach-tint d-bg-peach font-label text-label-sm text-light-on-peach-tint d-text-on-peach">Required</span>'
      : '<span class="px-2 py-half rounded bg-light-surface-elevated d-bg-elevated font-label text-label-sm text-light-on-surface-muted d-text-muted">Optional</span>';
    var field = question.type === 'radio'
      ? (question.options || []).map(function (option) {
          return '<label class="p-3 rounded border border-light-border d-border flex items-center gap-2"><input type="radio" name="' + question.id + '" value="' + window.UI.esc(option) + '"><span>' + window.UI.esc(option) + '</span></label>';
        }).join('')
      : '<textarea id="' + question.id + '" rows="3" class="w-full p-3 rounded border border-light-border d-border bg-light-surface d-bg-surface"></textarea>';
    return '<div class="flex flex-col gap-2"><div class="flex items-center justify-between gap-2"><label for="' + question.id + '">' + window.UI.esc(question.label) + '</label>' + badge + '</div>' + field +
      '<p id="err-' + question.id + '" hidden class="font-label text-label-md text-error">Please answer this required question.</p></div>';
  }).join('');
  if (!adminQuestions.length) container.innerHTML = '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">No additional questions are configured for this opportunity.</p>';
}

function applyExistingApplication() {
  if (!existingApplication || !existingApplication.answers_json) return;
  try {
    var answers = JSON.parse(existingApplication.answers_json);
    Object.keys(answers).forEach(function (id) {
      var input = document.getElementById(id);
      if (input) {
        input.value = answers[id] || '';
      } else {
        var radio = document.querySelector('input[name="' + id + '"][value="' + answers[id] + '"]');
        if (radio) radio.checked = true;
      }
    });
  } catch (e) {
    setFeedback('Saved questionnaire answers could not be read.', true);
  }
}

function load() {
  if (!opportunityId) {
    setFeedback('Choose an opportunity before opening the questionnaire.', true);
    return;
  }
  if (!window.CampusHubAPI || !window.CampusHubAPI.getToken()) {
    setFeedback('Sign in to access the application questionnaire.', true);
    return;
  }
  var user = window.CampusHubAPI.getUser();
  if (user) {
    document.getElementById('q-name').value = user.full_name || user.name || '';
    document.getElementById('q-email').value = user.email || '';
  }
  window.CampusHubAPI.getOpportunity(opportunityId).then(function (res) {
    if (!res.ok || !res.data) return showApiError(res);
    opportunity = res.data;
    adminQuestions = Array.isArray(opportunity.questions) ? opportunity.questions : [];
    document.getElementById('opportunity-title').textContent = opportunity.title || 'Opportunity';
    document.getElementById('opportunity-org').textContent = opportunity.organization || '';
    renderDynamicQuestions();
    window.CampusHubAPI.request('/student/applications').then(function (apps) {
      if (!apps.ok) return showApiError(apps);
      existingApplication = (apps.data || []).find(function (app) {
        return Number(app.opportunity_id) === opportunityId;
      }) || null;
      applyExistingApplication();
    });
  });
}

window.CampusHubActions = window.CampusHubActions || {};
window.CampusHubActions.nextStep = nextStep;
window.CampusHubActions.prevStep = prevStep;
window.CampusHubActions.goToStep = goToStep;
window.CampusHubActions.saveDraft = saveDraft;
window.CampusHubActions.saveAndContinueLater = saveDraft;

renderDynamicQuestions();
updateStepUI();
load();
