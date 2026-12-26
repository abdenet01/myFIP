/* CampusHub — External JavaScript for campushub_student_registration.html */

function toggleVisibility(inputId, iconId, btnId) {
      var input = document.getElementById(inputId);
      var icon = document.getElementById(iconId);
      var btn = document.getElementById(btnId);
      if (input.type === 'password') {
        input.type = 'text';
        icon.textContent = 'visibility_off';
        btn.setAttribute('aria-pressed', 'true');
      } else {
        input.type = 'password';
        icon.textContent = 'visibility';
        btn.setAttribute('aria-pressed', 'false');
      }
    }

    function setRegValidation(field, hasError) {
      var msg = document.getElementById('validation-' + field);
      var input = document.getElementById('reg-' + field);
      if (!msg) return;
      if (hasError) {
        msg.removeAttribute('hidden');
        if (input && input.type !== 'checkbox') {
          input.classList.add('border-error');
          input.classList.remove('border-light-border', 'd-border');
          input.setAttribute('aria-invalid', 'true');
        }
      } else {
        msg.setAttribute('hidden', '');
        if (input && input.type !== 'checkbox') {
          input.classList.remove('border-error');
          input.classList.add('border-light-border', 'd-border');
          input.removeAttribute('aria-invalid');
        }
      }
    }

    function clearRegValidation(field) {
      setRegValidation(field, false);
    }

    function onPasswordInput() {
      clearRegValidation('password');
      var val = document.getElementById('reg-password').value;
      var score = 0;
      if (val.length >= 8) score++;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;

      var colors = ['bg-error', 'bg-warning', 'bg-light-primary', 'bg-success'];
      var labels = ['Weak', 'Fair', 'Good', 'Strong'];
      var labelEl = document.getElementById('str-label');

      for (var i = 1; i <= 4; i++) {
        var bar = document.getElementById('str-bar-' + i);
        bar.className = 'h-1h rounded-full transition-colors duration-state-change ' + (val.length > 0 && i <= score ? colors[Math.max(0, score - 1)] : 'bg-light-border d-bg-border');
      }

      if (val.length === 0) {
        labelEl.textContent = 'Enter a password';
      } else {
        labelEl.textContent = labels[Math.max(0, score - 1)];
      }

      if (document.getElementById('reg-confirm').value.length > 0) {
        checkPasswordMatch(false);
      }
    }

    function checkPasswordMatch(forceShow) {
      var pass = document.getElementById('reg-password').value;
      var confirmVal = document.getElementById('reg-confirm').value;
      var mismatch = (confirmVal.length > 0 || forceShow) && pass !== confirmVal;
      setRegValidation('confirm', mismatch);
      return pass === confirmVal && confirmVal.length > 0;
    }

    function getSafeStudentRedirect() {
      var saved = '';
      try {
        saved = sessionStorage.getItem('campushub-redirect') || '';
        sessionStorage.removeItem('campushub-redirect');
      } catch (e) {}
      var isAdminPage = /campushub_(admin_|create_new_opportunity|manage_)/.test(saved);
      var isSafeSameOrigin = saved && (saved.indexOf(window.location.origin) === 0 || /^campushub_[a-z0-9_]+\.html/i.test(saved));
      if (isSafeSameOrigin && !isAdminPage) return saved;
      return 'campushub_student_dashboard.html';
    }

    function handleRegisterSubmit(e) {
      e.preventDefault();
      document.getElementById('reg-success').setAttribute('hidden', '');
      document.getElementById('reg-error-banner').setAttribute('hidden', '');

      var name = document.getElementById('reg-name').value.trim();
      var email = document.getElementById('reg-email').value.trim();
      var pass = document.getElementById('reg-password').value;
      var confirmVal = document.getElementById('reg-confirm').value;
      var termsChecked = document.getElementById('reg-terms').checked;

      var nameOk = name.length >= 2;
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      var passOk = pass.length >= 8;
      var matchOk = passOk && pass === confirmVal;

      setRegValidation('name', !nameOk);
      setRegValidation('email', !emailOk);
      setRegValidation('password', !passOk);
      setRegValidation('confirm', !matchOk && (confirmVal.length > 0 || passOk));
      setRegValidation('terms', !termsChecked);

      if (nameOk && emailOk && passOk && matchOk && termsChecked) {
        if (window.CampusHubAPI) {
          window.CampusHubAPI.register({ full_name: name, email: email, password: pass }).then(function (res) {
            if (res.ok) {
              document.getElementById('reg-success').removeAttribute('hidden');
              setTimeout(function () {
                window.location.href = getSafeStudentRedirect();
              }, 800);
            } else {
              var banner = document.getElementById('reg-error-banner');
              var p = banner.querySelector('p:last-child') || banner;
              p.textContent = res.error || 'Could not create your account. Please try again.';
              banner.removeAttribute('hidden');
            }
          });
        } else {
          var banner = document.getElementById('reg-error-banner');
          banner.querySelector('p:last-child').textContent = 'Registration service is unavailable. Please try again later.';
          banner.removeAttribute('hidden');
        }
      } else {
        document.getElementById('reg-error-banner').removeAttribute('hidden');
      }
    }


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof checkPasswordMatch === 'function') window.CampusHubActions.checkPasswordMatch = checkPasswordMatch;
if (typeof clearRegValidation === 'function') window.CampusHubActions.clearRegValidation = clearRegValidation;
if (typeof handleRegisterSubmit === 'function') window.CampusHubActions.handleRegisterSubmit = handleRegisterSubmit;
if (typeof onPasswordInput === 'function') window.CampusHubActions.onPasswordInput = onPasswordInput;
if (typeof setRegValidation === 'function') window.CampusHubActions.setRegValidation = setRegValidation;
if (typeof toggleVisibility === 'function') window.CampusHubActions.toggleVisibility = toggleVisibility;
