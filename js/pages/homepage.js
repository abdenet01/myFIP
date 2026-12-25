/* CampusHub — External JavaScript for campushub_homepage.html */

function filterByCategory(category, keyword, locationVal) {
      var cards = document.querySelectorAll('.opportunity-card');
      var visibleCount = 0;
      var q = (keyword || '').trim().toLowerCase();
      var loc = locationVal || 'All';

      cards.forEach(function (card) {
        var cardCat = card.getAttribute('data-category');
        var cardLoc = card.getAttribute('data-location');
        var cardText = (card.getAttribute('data-title') + ' ' + card.getAttribute('data-org') + ' ' + cardCat).toLowerCase();
        var catMatch = category === 'All' || cardCat === category;
        var locMatch = loc === 'All' || cardLoc === loc;
        var qMatch = !q || cardText.indexOf(q) !== -1;

        if (catMatch && locMatch && qMatch) {
          card.removeAttribute('hidden');
          visibleCount++;
        } else {
          card.setAttribute('hidden', '');
        }
      });

      document.querySelectorAll('.filter-pill').forEach(function (pill) {
        var active = pill.getAttribute('data-filter-btn') === category;
        if (active) {
          pill.classList.add('border-light-primary', 'd-border-primary', 'bg-light-primary', 'd-bg-primary', 'text-light-on-primary', 'd-text-on-primary');
          pill.classList.remove('border-light-border', 'd-border', 'bg-light-surface-card', 'd-bg-card', 'text-light-on-surface', 'd-text-surface');
        } else {
          pill.classList.remove('border-light-primary', 'd-border-primary', 'bg-light-primary', 'd-bg-primary', 'text-light-on-primary', 'd-text-on-primary');
          pill.classList.add('border-light-border', 'd-border', 'bg-light-surface-card', 'd-bg-card', 'text-light-on-surface', 'd-text-surface');
        }
      });

      var summary = document.getElementById('results-summary');
      if (summary) {
        summary.textContent = 'Showing ' + visibleCount + (visibleCount === 1 ? ' curated opportunity' : ' curated opportunities') + (category !== 'All' ? ' in ' + category : '') + '.';
      }
    }

    function handleHeroSearch(e) {
      e.preventDefault();
      var kw = document.getElementById('search-keyword').value;
      var catEl = document.getElementById('search-category');
      var locEl = document.getElementById('search-location');
      var cat = catEl ? catEl.value : 'All';
      var loc = locEl ? locEl.value : 'All';
      filterByCategory(cat, kw, loc);
      var exploreEl = document.getElementById('explore');
      if (exploreEl) exploreEl.scrollIntoView({ behavior: 'smooth' });
    }

    function toggleSave(btn) {
      var pressed = btn.getAttribute('aria-pressed') === 'true';
      var icon = btn.querySelector('.material-symbols-outlined');
      if (pressed) {
        btn.setAttribute('aria-pressed', 'false');
        icon.textContent = 'bookmark_border';
        icon.classList.remove('icon-filled');
      } else {
        btn.setAttribute('aria-pressed', 'true');
        icon.textContent = 'bookmark';
        icon.classList.add('icon-filled');
      }
    }

    function openDetailsModal(title, org, category, location, deadline, eligibility, summary) {
      document.getElementById('modal-badge').textContent = category + ' • ' + location;
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-subtitle').textContent = org + ' — Deadline: ' + deadline;
      var detailsText = summary ? summary + '\n\nEligibility: ' + eligibility : 'Eligibility & Readiness: ' + eligibility;
      document.getElementById('modal-body').textContent = detailsText + ' Click "Continue to Details" to review requirements and start your application.';
      document.getElementById('modal-overlay').removeAttribute('hidden');
    }

    function openAuthNotice(mode) {
      document.getElementById('modal-badge').textContent = 'Student Account';
      document.getElementById('modal-title').textContent = mode === 'login' ? 'Sign in to CampusHub' : 'Create Your CampusHub Account';
      document.getElementById('modal-subtitle').textContent = 'Personalized student features';
      document.getElementById('modal-body').textContent = 'Visitors can browse all opportunities without registering. Signing in unlocks saved opportunity lists, deadline reminders, and personalized recommendations.';
      document.getElementById('modal-overlay').removeAttribute('hidden');
    }

    function closeModal() {
      document.getElementById('modal-overlay').setAttribute('hidden', '');
    }


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeModal === 'function') window.CampusHubActions.closeModal = closeModal;
if (typeof filterByCategory === 'function') window.CampusHubActions.filterByCategory = filterByCategory;
if (typeof handleHeroSearch === 'function') window.CampusHubActions.handleHeroSearch = handleHeroSearch;
if (typeof openAuthNotice === 'function') window.CampusHubActions.openAuthNotice = openAuthNotice;
if (typeof openDetailsModal === 'function') window.CampusHubActions.openDetailsModal = openDetailsModal;
if (typeof toggleSave === 'function') window.CampusHubActions.toggleSave = toggleSave;
