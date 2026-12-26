/* CampusHub — External JavaScript for campushub_submit_opportunity.html */

var requiredIds = ['opp-title', 'opp-org', 'opp-category', 'opp-location', 'opp-description', 'opp-deadline', 'opp-apply-url'];

    function isValidUrl(value) {
      if (!value) return false;
      try {
        var u = new URL(value.trim());
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch (e) {
        return false;
      }
    }

    function updateProgress() {
      var filled = 0;
      requiredIds.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var val = (el.value || '').trim();
        if (id === 'opp-apply-url') {
          if (isValidUrl(val)) filled++;
        } else if (val.length > 0) {
          filled++;
        }
      });

      var pct = Math.round((filled / requiredIds.length) * 100);
      document.getElementById('progress-label').textContent = filled + ' of ' + requiredIds.length + ' required fields completed (' + pct + '%)';
      document.getElementById('progress-bar-fill').style.width = pct + '%';
      document.getElementById('progress-bar-role').setAttribute('aria-valuenow', String(pct));

      var step1Done = ['opp-title', 'opp-org', 'opp-category', 'opp-location', 'opp-description'].every(function (id) {
        return (document.getElementById(id).value || '').trim().length > 0;
      });
      var step2Active = (document.getElementById('opp-eligibility').value || '').trim().length > 0 || (document.getElementById('opp-skills').value || '').trim().length > 0;
      var step3Done = (document.getElementById('opp-deadline').value || '').trim().length > 0 && isValidUrl(document.getElementById('opp-apply-url').value);

      setStepVisual('step-1', step1Done ? 'done' : 'active');
      setStepVisual('step-2', step2Active ? 'done' : (step1Done ? 'active' : 'idle'));
      setStepVisual('step-3', step3Done ? 'done' : (step1Done ? 'active' : 'idle'));
    }

    function setStepVisual(prefix, state) {
      var pill = document.getElementById(prefix + '-pill');
      var icon = document.getElementById(prefix + '-icon');
      if (state === 'done') {
        icon.textContent = 'check_circle';
        icon.className = 'material-symbols-outlined fs-18 text-success shrink-0';
        pill.className = 'p-gutter-sm rounded border border-light-border d-border bg-light-surface-elevated d-bg-elevated flex items-center gap-gutter-xs';
      } else if (state === 'active') {
        icon.textContent = 'radio_button_checked';
        icon.className = 'material-symbols-outlined fs-18 text-light-primary d-text-primary shrink-0';
        pill.className = 'p-gutter-sm rounded border border-light-border d-border bg-light-surface-elevated d-bg-elevated flex items-center gap-gutter-xs';
      } else {
        icon.textContent = 'radio_button_unchecked';
        icon.className = 'material-symbols-outlined fs-18 text-light-on-surface-muted d-text-muted shrink-0';
        pill.className = 'p-gutter-sm rounded border border-light-border d-border bg-light-surface d-bg-surface flex items-center gap-gutter-xs';
      }
    }

    function showBanner(text, isError) {
      var banner = document.getElementById('status-banner');
      var icon = document.getElementById('status-banner-icon');
      var label = document.getElementById('status-banner-text');
      label.textContent = text;
      icon.textContent = isError ? 'error' : 'check_circle';
      icon.className = 'material-symbols-outlined fs-20 shrink-0 ' + (isError ? 'text-error' : 'text-success');
      banner.removeAttribute('hidden');
    }

    function saveDraft() {
      var draft = {
        title: document.getElementById('opp-title').value,
        org: document.getElementById('opp-org').value,
        category: document.getElementById('opp-category').value,
        location: document.getElementById('opp-location').value,
        description: document.getElementById('opp-description').value,
        eligibility: document.getElementById('opp-eligibility').value,
        skills: document.getElementById('opp-skills').value,
        deadline: document.getElementById('opp-deadline').value,
        applyUrl: document.getElementById('opp-apply-url').value,
        sourceUrl: document.getElementById('opp-source-url').value
      };
      try {
        localStorage.setItem('campushub-submit-draft', JSON.stringify(draft));
        showBanner('Draft saved. You can finish and submit this opportunity anytime.', false);
      } catch (e) {
        showBanner('The draft could not be saved in this browser. Please allow local storage and try again.', true);
      }
    }

    function restoreDraft() {
      var raw;
      try {
        raw = localStorage.getItem('campushub-submit-draft');
      } catch (e) {
        showBanner('A saved draft could not be read because browser storage is unavailable.', true);
        return;
      }
      if (!raw) return;
      try {
        var draft = JSON.parse(raw);
        var fields = {
          'opp-title': draft.title,
          'opp-org': draft.org,
          'opp-category': draft.category,
          'opp-location': draft.location,
          'opp-description': draft.description,
          'opp-eligibility': draft.eligibility,
          'opp-skills': draft.skills,
          'opp-deadline': draft.deadline,
          'opp-apply-url': draft.applyUrl,
          'opp-source-url': draft.sourceUrl
        };
        Object.keys(fields).forEach(function (id) {
          var input = document.getElementById(id);
          if (input && fields[id] !== undefined && fields[id] !== null) input.value = fields[id];
        });
        showBanner('Your saved draft was restored.', false);
      } catch (e) {
        showBanner('The saved draft is invalid and could not be restored.', true);
      }
    }

    function validateField(inputId, errId, checkFn) {
      var input = document.getElementById(inputId);
      var err = document.getElementById(errId);
      var valid = checkFn(input.value);
      if (valid) {
        err.setAttribute('hidden', '');
        input.classList.remove('border-error');
      } else {
        err.removeAttribute('hidden');
        input.classList.add('border-error');
      }
      return valid;
    }

    document.getElementById('opportunity-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ok = validateField('opp-title', 'err-title', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-org', 'err-org', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-category', 'err-category', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-location', 'err-location', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-description', 'err-description', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-deadline', 'err-deadline', function (v) { return v.trim().length > 0; }) && ok;
      ok = validateField('opp-apply-url', 'err-apply-url', function (v) { return isValidUrl(v); }) && ok;
      ok = validateField('opp-source-url', 'err-source-url', function (v) { return v.trim() === '' || isValidUrl(v); }) && ok;

      if (!ok) {
        showBanner('Please fix the highlighted required fields or invalid URLs before submitting.', true);
        return;
      }

      var subPayload = {
        title: (document.getElementById('opp-title').value || '').trim(),
        organization: (document.getElementById('opp-org').value || '').trim(),
        category_name: (document.getElementById('opp-category').value || 'Events').trim(),
        location: (document.getElementById('opp-location').value || 'Remote').trim(),
        deadline: (document.getElementById('opp-deadline').value || '').trim() || null,
        description: (document.getElementById('opp-description').value || '').trim(),
        eligibility: (document.getElementById('opp-eligibility') ? document.getElementById('opp-eligibility').value : '').trim(),
        skills: (document.getElementById('opp-skills') ? document.getElementById('opp-skills').value : '').trim(),
        apply_url: (document.getElementById('opp-apply-url').value || '').trim(),
        source_url: (document.getElementById('opp-source-url') ? document.getElementById('opp-source-url').value : '').trim(),
        status: 'pending',
      };
      if (window.CampusHubAPI && window.CampusHubAPI.getToken()) {
        window.CampusHubAPI.submitOpportunity(subPayload).then(function (res) {
          if (res.ok) {
            document.getElementById('status-banner').setAttribute('hidden', '');
            document.getElementById('opportunity-form').setAttribute('hidden', '');
            document.getElementById('submit-success-card').removeAttribute('hidden');
            try { localStorage.removeItem('campushub-submit-draft'); } catch (err) {}
          } else {
            showBanner(res.error || 'Could not submit opportunity. Please sign in first.', true);
          }
        });
      } else {
        showBanner('Please sign in to submit. Nothing has been sent; keep this page open or save a draft.', true);
      }
    });

    function resetSubmissionForm() {
      document.getElementById('opportunity-form').reset();
      document.getElementById('submit-success-card').setAttribute('hidden', '');
      document.getElementById('opportunity-form').removeAttribute('hidden');
      updateProgress();
      restoreDraft();
    }

    document.querySelectorAll('#opportunity-form input, #opportunity-form select, #opportunity-form textarea').forEach(function (el) {
      el.addEventListener('input', updateProgress);
      el.addEventListener('change', updateProgress);
    });

    function openMobileSidebar() {
      document.getElementById('mobile-sidebar-overlay').removeAttribute('hidden');
    }

    function closeMobileSidebar() {
      document.getElementById('mobile-sidebar-overlay').setAttribute('hidden', '');
    }

    function openQuickModal(title, body) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').textContent = body;
      document.getElementById('modal-overlay').removeAttribute('hidden');
    }

    function closeQuickModal() {
      document.getElementById('modal-overlay').setAttribute('hidden', '');
    }

    updateProgress();


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeMobileSidebar === 'function') window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;
if (typeof closeQuickModal === 'function') window.CampusHubActions.closeQuickModal = closeQuickModal;
if (typeof isValidUrl === 'function') window.CampusHubActions.isValidUrl = isValidUrl;
if (typeof openMobileSidebar === 'function') window.CampusHubActions.openMobileSidebar = openMobileSidebar;
if (typeof openQuickModal === 'function') window.CampusHubActions.openQuickModal = openQuickModal;
if (typeof resetSubmissionForm === 'function') window.CampusHubActions.resetSubmissionForm = resetSubmissionForm;
if (typeof restoreDraft === 'function') window.CampusHubActions.restoreDraft = restoreDraft;
if (typeof saveDraft === 'function') window.CampusHubActions.saveDraft = saveDraft;
if (typeof setStepVisual === 'function') window.CampusHubActions.setStepVisual = setStepVisual;
if (typeof showBanner === 'function') window.CampusHubActions.showBanner = showBanner;
if (typeof updateProgress === 'function') window.CampusHubActions.updateProgress = updateProgress;
if (typeof validateField === 'function') window.CampusHubActions.validateField = validateField;
