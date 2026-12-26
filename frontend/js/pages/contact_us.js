/* CampusHub — External JavaScript for campushub_contact_us.html */

    function toggleFaq(idx) {
      var panel = document.getElementById('faq-panel-' + idx);
      var icon = document.getElementById('faq-icon-' + idx);
      var btn = panel.previousElementSibling;
      var isHidden = panel.hasAttribute('hidden');
      if (isHidden) {
        panel.removeAttribute('hidden');
        btn.setAttribute('aria-expanded', 'true');
        icon.textContent = 'expand_less';
      } else {
        panel.setAttribute('hidden', '');
        btn.setAttribute('aria-expanded', 'false');
        icon.textContent = 'expand_more';
      }
    }

    function openAuthNotice(mode) {
      document.getElementById('modal-badge').textContent = 'Student Account';
      document.getElementById('modal-title').textContent = mode === 'login' ? 'Sign in to CampusHub' : 'Create Your CampusHub Account';
      document.getElementById('modal-subtitle').textContent = 'Personalized student features';
      document.getElementById('modal-body').textContent = 'Visitors can browse opportunities and contact our team without registering. Signing in unlocks saved opportunities, readiness questionnaires, and personalized deadline reminders.';
      document.getElementById('modal-overlay').removeAttribute('hidden');
    }

    function closeModal() {
      document.getElementById('modal-overlay').setAttribute('hidden', '');
    }


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeModal === 'function') window.CampusHubActions.closeModal = closeModal;
if (typeof openAuthNotice === 'function') window.CampusHubActions.openAuthNotice = openAuthNotice;
if (typeof toggleFaq === 'function') window.CampusHubActions.toggleFaq = toggleFaq;
