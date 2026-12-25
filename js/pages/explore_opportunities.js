/* CampusHub — Explore opportunities */

(function () {
  var API = window.CampusHubAPI;
  var U = window.UI;
  var A = window.CampusHubActions = window.CampusHubActions || {};
  var opportunities = [];
  var saved = {};

  function el(id) { return document.getElementById(id); }

  function setEmpty(title, description) {
    var empty = el('empty-state');
    if (!empty) return;
    empty.hidden = false;
    var heading = empty.querySelector('h2');
    var text = empty.querySelector('p');
    if (heading) heading.textContent = title;
    if (text) text.textContent = description;
  }

  function fillFilters() {
    ['category_name', 'location', 'organization'].forEach(function (key) {
      var values = Array.from(new Set(opportunities.map(function (item) {
        return item[key];
      }).filter(Boolean))).sort();
      ['m-filter-'].forEach(function (prefix) {
        var select = el(prefix + (key === 'category_name' ? 'category' : key));
        if (!select) return;
        var current = select.value;
        select.innerHTML = '<option value="all">All</option>' + values.map(function (value) {
          return '<option value="' + U.esc(value) + '">' + U.esc(value) + '</option>';
        }).join('');
        if (Array.from(select.options).some(function (option) { return option.value === current; })) select.value = current;
      });
    });
  }

  function render() {
    var query = (el('search-input') ? el('search-input').value : '').trim().toLowerCase();
    var sort = el('sort-select') ? el('sort-select').value : 'deadline';
    var list = opportunities.filter(function (item) {
      var haystack = [item.title, item.organization, item.location, item.description, item.skills]
        .join(' ').toLowerCase();
      if (query && haystack.indexOf(query) === -1) return false;
      var category = el('m-filter-category');
      var location = el('m-filter-location');
      var organization = el('m-filter-organization');
      var deadline = el('m-filter-deadline');
      var deadlineDays = deadline && deadline.value !== 'all' ? Number(deadline.value) : 0;
      var now = Date.now();
      return (!category || category.value === 'all' || category.value === item.category_name) &&
        (!location || location.value === 'all' || location.value === item.location) &&
        (!organization || organization.value === 'all' || organization.value === item.organization) &&
        (!deadlineDays || (
          new Date(String(item.deadline).slice(0, 10) + 'T00:00:00').getTime() >= now &&
          new Date(String(item.deadline).slice(0, 10) + 'T00:00:00').getTime() - now <= deadlineDays * 86400000
        ));
    });
    if (sort === 'newest') list.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    if (sort === 'title') list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    if (sort === 'deadline') list.sort(function (a, b) { return String(a.deadline || '').localeCompare(String(b.deadline || '')); });

    el('loading-state').hidden = true;
    el('total-results').textContent = list.length + ' opportunity' + (list.length === 1 ? '' : 'ies') + ' found';
    el('empty-state').hidden = list.length > 0;
    el('results-grid').innerHTML = list.map(function (item) {
      var on = saved[item.id];
      return '<article class="opportunity-card h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md border border-light-border d-border bg-light-surface-card d-bg-card">' +
        '<div class="flex flex-col gap-gutter-md"><header class="flex items-start justify-between gap-gutter-sm"><div><h2 class="font-title text-title-md">' + U.esc(item.title) + '</h2><p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' + U.esc(item.organization) + '</p></div>' +
        '<button type="button" data-action="toggleSave" data-args="[' + item.id + ']" aria-pressed="' + (!!on) + '" class="w-10 h-10 rounded cursor-pointer"><span class="material-symbols-outlined">' + (on ? 'bookmark_added' : 'bookmark_border') + '</span></button></header>' +
        '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' + U.esc(item.location) + ' • ' + U.day(item.deadline) + '</p></div>' +
        '<button type="button" data-action="openDetailsModal" data-args="[' + item.id + ']" class="min-h-44 px-gutter-md rounded border border-light-border d-border cursor-pointer">View Details</button></article>';
    }).join('');
  }

  A.applyFilters = function () { render(); };
  A.syncCategoryAndFilter = function (value) {
    var select = el('m-filter-category');
    if (select) select.value = value === 'All' ? 'all' : value;
    render();
  };
  A.openMobileFilterDrawer = function () { el('mobile-filter-drawer').hidden = false; };
  A.closeMobileFilterDrawer = function () { el('mobile-filter-drawer').hidden = true; };
  A.applyMobileFilters = function () {
    A.closeMobileFilterDrawer();
    render();
  };
  A.openDetailsModal = function (id) {
    var item = opportunities.find(function (opportunity) { return String(opportunity.id) === String(id); });
    if (!item) return;
    el('modal-badge').textContent = item.category_name + ' • ' + item.location;
    el('modal-title').textContent = item.title;
    el('modal-subtitle').textContent = item.organization + ' — Deadline: ' + U.day(item.deadline);
    el('modal-body').textContent = item.description + (item.eligibility ? '\n\nEligibility: ' + item.eligibility : '');
    el('modal-continue-link').href = 'campushub_opportunity_details.html?id=' + encodeURIComponent(item.id);
    el('modal-overlay').hidden = false;
  };
  A.closeModal = function () { el('modal-overlay').hidden = true; };
  A.toggleSave = function (id) {
    if (!API.getToken()) return U.login();
    var isSaved = !!saved[id];
    (isSaved ? API.unsaveOpportunity(id) : API.saveOpportunity(id)).then(function (res) {
      if (res.status === 401) return U.login();
      if (!res.ok) {
        setEmpty('Unable to update saved opportunities', res.error || 'Please try again.');
        return;
      }
      saved[id] = !isSaved;
      render();
    });
  };

  el('loading-state').hidden = false;
  API.getOpportunities({ limit: 50 }).then(function (res) {
    el('loading-state').hidden = true;
    if (!res.ok) {
      setEmpty('Opportunities could not be loaded', res.error || 'Please try again.');
      return;
    }
    opportunities = Array.isArray(res.data) ? res.data : [];
    fillFilters();
    render();
    if (opportunities.length === 0) setEmpty('No opportunities available', 'There are currently no published opportunities.');
    if (API.getToken()) {
      API.getSaved().then(function (savedRes) {
        if (!savedRes.ok) return;
        (savedRes.data || []).forEach(function (item) { saved[item.id] = true; });
        render();
      });
    }
  });
})();
