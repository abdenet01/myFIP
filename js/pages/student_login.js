/* CampusHub — External JavaScript for campushub_student_login.html */

function togglePasswordVisibility() {
      var input = document.getElementById('login-password');
      var icon = document.getElementById('toggle-password-icon');
      var btn = document.getElementById('toggle-password-btn');
      if (input.type === 'password') {
        input.type = 'text';
        icon.textContent = 'visibility_off';
        btn.setAttribute('aria-label', 'Hide password');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        input.type = 'password';
        icon.textContent = 'visibility';
        btn.setAttribute('aria-label', 'Show password');
        btn.setAttribute('aria-pressed', 'false');
      }
    }

    function hideAllAuthBanners() {
      document.getElementById('auth-success').setAttribute('hidden', '');
      document.getElementById('auth-error-password').setAttribute('hidden', '');
      document.getElementById('auth-error-not-found').setAttribute('hidden', '');
    }

    function setValidation(field, hasError) {
      var input = document.getElementById('login-' + field);
      var msg = document.getElementById('validation-' + field);
      if (hasError) {
        msg.removeAttribute('hidden');
        input.classList.add('border-error');
        input.classList.remove('border-light-border', 'd-border');
        input.setAttribute('aria-invalid', 'true');
      } else {
        msg.setAttribute('hidden', '');
        input.classList.remove('border-error');
        input.classList.add('border-light-border', 'd-border');
        input.removeAttribute('aria-invalid');
      }
    }

    function clearLoginValidation(field) {
      setValidation(field, false);
    }

    function setLoadingState(isLoading) {
      var btn = document.getElementById('login-submit-btn');
      var spinner = document.getElementById('login-spinner');
      var label = document.getElementById('login-btn-label');
      btn.disabled = isLoading;
      if (isLoading) {
        spinner.removeAttribute('hidden');
        label.textContent = 'Signing in...';
      } else {
        spinner.setAttribute('hidden', '');
        label.textContent = 'Login';
      }
    }

    function getSafeRedirect(role) {
      var saved = '';
      try {
        saved = sessionStorage.getItem('campushub-redirect') || '';
        sessionStorage.removeItem('campushub-redirect');
      } catch (e) {}

      var isAdminPage = /campushub_(admin_|create_new_opportunity|manage_)/.test(saved);
      var isStudentOnlyPage = /campushub_(student_|my_applications|saved_opportunities|submit_opportunity|application_questionnaire)/.test(saved);
      var isSafeSameOrigin = saved && (saved.indexOf(window.location.origin) === 0 || /^campushub_[a-z0-9_]+\.html/i.test(saved));

      if (isSafeSameOrigin) {
        if (role === 'admin' && !isStudentOnlyPage) return saved;
        if (role !== 'admin' && !isAdminPage) return saved;
      }
      return role === 'admin' ? 'campushub_admin_dashboard.html' : 'campushub_student_dashboard.html';
    }

    function handleLoginSubmit(e) {
      e.preventDefault();
      hideAllAuthBanners();

      var email = document.getElementById('login-email').value.trim();
      var password = document.getElementById('login-password').value;

      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      var passOk = password.length >= 6;

      setValidation('email', !emailOk);
      setValidation('password', !passOk);

      if (!emailOk || !passOk) return;

      setLoadingState(true);
      if (window.CampusHubAPI) {
        window.CampusHubAPI.login(email, password).then(function (res) {
          setLoadingState(false);
          if (res.ok && res.user) {
            var successBanner = document.getElementById('auth-success');
            successBanner.querySelector('p:first-child').textContent = 'Signed in as ' + res.user.full_name;
            successBanner.querySelector('p:last-child').textContent = 'Redirecting to your dashboard...';
            successBanner.removeAttribute('hidden');
            setTimeout(function () {
              window.location.href = getSafeRedirect(res.user.role);
            }, 600);
          } else if (res.code === 'NOT_FOUND') {
            document.getElementById('auth-error-not-found').removeAttribute('hidden');
          } else if (res.code === 'INVALID_PASSWORD') {
            document.getElementById('auth-error-password').removeAttribute('hidden');
          } else {
            var errBox = document.getElementById('auth-error-password');
            var lastP = errBox.querySelector('p:last-child');
            if (lastP && res.error) lastP.textContent = res.error;
            errBox.removeAttribute('hidden');
          }
        });
      } else {
        setLoadingState(false);
        document.getElementById('auth-error-not-found').removeAttribute('hidden');
      }
    }

    function showForgotNotice() {
      hideAllAuthBanners();
      var emailInput = document.getElementById('login-email');
      if (!emailInput.value.trim()) {
        setValidation('email', true);
        emailInput.focus();
      } else {
        var errorBox = document.getElementById('auth-error-password');
        errorBox.querySelector('p:last-child').textContent = 'Password reset is not available in the current frontend integration.';
        errorBox.removeAttribute('hidden');
      }
    }


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof clearLoginValidation === 'function') window.CampusHubActions.clearLoginValidation = clearLoginValidation;
if (typeof handleLoginSubmit === 'function') window.CampusHubActions.handleLoginSubmit = handleLoginSubmit;
if (typeof hideAllAuthBanners === 'function') window.CampusHubActions.hideAllAuthBanners = hideAllAuthBanners;
if (typeof setLoadingState === 'function') window.CampusHubActions.setLoadingState = setLoadingState;
if (typeof setValidation === 'function') window.CampusHubActions.setValidation = setValidation;
if (typeof showForgotNotice === 'function') window.CampusHubActions.showForgotNotice = showForgotNotice;
if (typeof togglePasswordVisibility === 'function') window.CampusHubActions.togglePasswordVisibility = togglePasswordVisibility;
