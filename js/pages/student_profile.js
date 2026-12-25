/* CampusHub — Student profile */

var isEditing = false;

function showProfileError(message) {
  document.getElementById('profile-error-text').textContent = message;
  document.getElementById('profile-error-banner').removeAttribute('hidden');
}

function clearProfileError() {
  document.getElementById('profile-error-banner').setAttribute('hidden', '');
}

function setText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value || '';
}

function setValue(id, value) {
  var el = document.getElementById(id);
  if (el) el.value = value || '';
}

function renderSkills(value) {
  var preview = document.getElementById('skills-preview');
  var skills = String(value || '').split(',').map(function (skill) {
    return skill.trim();
  }).filter(Boolean);
  preview.innerHTML = skills.map(function (skill) {
    return '<span class="px-2h py-1 rounded-full bg-light-surface-elevated d-bg-elevated border border-light-border d-border font-label text-label-sm text-light-on-surface d-text-surface">' +
      window.UI.esc(skill) + '</span>';
  }).join('');
}

function fillProfile(profile) {
  var name = profile.full_name || profile.name || '';
  var email = profile.email || '';
  setValue('prof-name', name);
  setValue('prof-email', email);
  setValue('prof-university', profile.university || '');
  setValue('prof-major', profile.major || '');
  setValue('prof-skills', profile.skills || '');
  setValue('prof-bio', profile.bio || '');
  setText('header-full-name', name || 'Student');
  setText('header-email', email);
  renderSkills(profile.skills);
  var initials = name.trim().split(/\s+/).slice(0, 2).map(function (part) {
    return part.charAt(0).toUpperCase();
  }).join('');
  document.querySelectorAll('[data-user-initials]').forEach(function (el) {
    el.textContent = initials;
  });
  if (window.CampusHubHydrateUser) window.CampusHubHydrateUser(profile);
}

function loadProfile() {
  if (!window.CampusHubAPI || !window.CampusHubAPI.getToken()) {
    window.location.href = 'campushub_student_login.html';
    return;
  }
  window.CampusHubAPI.getProfile().then(function (res) {
    if (res.status === 401) {
      window.location.href = 'campushub_student_login.html';
      return;
    }
    if (!res.ok || !res.data) {
      showProfileError(res.error || 'Your profile could not be loaded.');
      return;
    }
    fillProfile(res.data);
  });
}

function toggleEditMode(enable) {
  isEditing = enable;
  document.querySelectorAll('.profile-input').forEach(function (el) {
    el.readOnly = !enable;
    el.classList.toggle('bg-light-surface-card', enable);
    el.classList.toggle('d-bg-card', enable);
    el.classList.toggle('bg-light-surface', !enable);
    el.classList.toggle('d-bg-surface', !enable);
  });
  document.querySelectorAll('.profile-select').forEach(function (el) {
    el.disabled = !enable;
  });
  document.getElementById('cancel-edit-btn').hidden = !enable;
  document.getElementById('edit-mode-hint').textContent = enable
    ? 'Editing mode enabled. Update your details and click Save Changes.'
    : 'Click Edit Profile above to modify your details.';
  if (enable) document.getElementById('prof-name').focus();
}

document.getElementById('profile-form').addEventListener('submit', function (event) {
  event.preventDefault();
  clearProfileError();
  if (!window.CampusHubAPI || !window.CampusHubAPI.getToken()) {
    window.location.href = 'campushub_student_login.html';
    return;
  }
  var payload = {
    full_name: document.getElementById('prof-name').value.trim(),
    bio: document.getElementById('prof-bio').value.trim(),
    skills: document.getElementById('prof-skills').value.trim(),
    university: document.getElementById('prof-university').value.trim(),
    major: document.getElementById('prof-major').value.trim()
  };
  if (!payload.full_name) {
    showProfileError('Full name is required.');
    return;
  }
  window.CampusHubAPI.updateProfile(payload).then(function (res) {
    if (!res.ok) {
      showProfileError(res.error || 'Your profile was not saved.');
      return;
    }
    fillProfile(Object.assign({ email: document.getElementById('prof-email').value }, res.user || payload));
    toggleEditMode(false);
    document.getElementById('save-banner').removeAttribute('hidden');
  });
});

function openMobileSidebar() {
  document.getElementById('mobile-sidebar-overlay').removeAttribute('hidden');
}

function closeMobileSidebar() {
  document.getElementById('mobile-sidebar-overlay').setAttribute('hidden', '');
}

window.CampusHubActions = window.CampusHubActions || {};
window.CampusHubActions.toggleEditMode = toggleEditMode;
window.CampusHubActions.openMobileSidebar = openMobileSidebar;
window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;

loadProfile();
