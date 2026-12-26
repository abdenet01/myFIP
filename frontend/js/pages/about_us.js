/* CampusHub — External JavaScript for campushub_about_us.html */

function openAuthNotice(mode) {
      document.getElementById('modal-badge').textContent = 'Student Account';
      document.getElementById('modal-title').textContent = mode === 'login' ? 'Sign in to CampusHub' : 'Create Your CampusHub Account';
      document.getElementById('modal-subtitle').textContent = 'Personalized student features';
      document.getElementById('modal-body').textContent = 'Visitors can browse opportunities without registering. Signing in unlocks saved opportunities, readiness questionnaires, and personalized deadline reminders.';
      document.getElementById('modal-overlay').removeAttribute('hidden');
    }

    function closeModal() {
      document.getElementById('modal-overlay').setAttribute('hidden', '');
    }


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeModal === 'function') window.CampusHubActions.closeModal = closeModal;
if (typeof openAuthNotice === 'function') window.CampusHubActions.openAuthNotice = openAuthNotice;
