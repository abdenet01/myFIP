var removed = [], queue = Promise.resolve();
/* CampusHub — External JavaScript for campushub_saved_opportunities.html */

var savedOpportunities = [];

    var onlyRecent = false;
    var lastRemovedItem = null;
    var lastRemovedIndex = -1;

    function getFilteredItems() {
      var query = (document.getElementById('saved-search').value || '').trim().toLowerCase();
      var category = document.getElementById('filter-category').value;
      var org = document.getElementById('filter-org').value;
      var deadline = document.getElementById('filter-deadline').value;
      var sortBy = document.getElementById('sort-saved').value;

      var items = savedOpportunities.filter(function (item) {
        if (query) {
          var haystack = (item.title + ' ' + item.org + ' ' + item.category + ' ' + item.location).toLowerCase();
          if (haystack.indexOf(query) === -1) return false;
        }
        if (category !== 'all' && item.category !== category) return false;
        if (org !== 'all' && item.org !== org) return false;
        if (deadline === 'soon' && !item.closingSoon) return false;
        if (deadline === 'jan' && item.deadlineBucket !== 'jan') return false;
        if (deadline === 'feb' && item.deadlineBucket !== 'feb') return false;
        if (onlyRecent && item.savedDaysAgo > 7) return false;
        return true;
      });

      items.sort(function (a, b) {
        if (sortBy === 'deadline') return a.deadlineSort.localeCompare(b.deadlineSort);
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'org') return a.org.localeCompare(b.org);
        return a.savedDaysAgo - b.savedDaysAgo;
      });

      return items;
    }

    function renderSaved() {
      var totalSaved = savedOpportunities.length;
      document.getElementById('total-saved-text').textContent = totalSaved + ' Saved';
      document.getElementById('sidebar-saved-count').textContent = String(totalSaved);

      var filtered = getFilteredItems();
      var totalFiltered = filtered.length;

      var grid = document.getElementById('saved-grid');
      var emptyState = document.getElementById('empty-state');
      var resultsSummary = document.getElementById('results-summary');

      if (totalFiltered === 0) {
        grid.innerHTML = '';
        emptyState.removeAttribute('hidden');
        resultsSummary.textContent = 'Showing 0 of ' + totalSaved + ' saved';

        var emptyTitle = document.getElementById('empty-title');
        var emptyDesc = document.getElementById('empty-desc');
        var emptyResetBtn = document.getElementById('empty-reset-btn');
        if (totalSaved === 0) {
          emptyTitle.textContent = 'No saved opportunities yet';
          emptyDesc.textContent = 'Bookmark internships, scholarships, and campus events while browsing so you can compare deadlines and apply when ready.';
          if (emptyResetBtn) emptyResetBtn.classList.add('hidden');
        } else {
          emptyTitle.textContent = 'No matching saved opportunities';
          emptyDesc.textContent = 'Try adjusting your search or filter criteria, or explore new opportunities across CampusHub.';
          if (emptyResetBtn) emptyResetBtn.classList.remove('hidden');
        }
        return;
      }

      emptyState.setAttribute('hidden', '');
      resultsSummary.textContent = 'Showing ' + totalFiltered + ' of ' + totalSaved + ' saved';

      grid.innerHTML = filtered.map(function (item) {
        var deadlineBadge = item.closingSoon
          ? '<span class="px-2 py-half rounded-full bg-light-peach-tint d-bg-peach font-label text-label-sm text-light-on-peach-tint d-text-on-peach whitespace-nowrap" data-design-text-token="label-sm">Closing soon</span>'
          : '';

        return (
          '<article class="h-full flex flex-col justify-between p-gutter-lg rounded-md border border-light-border d-border bg-light-surface-card d-bg-card gap-gutter-md">' +
            '<div class="flex flex-col gap-gutter-md">' +
              '<header class="flex items-start justify-between gap-gutter-sm">' +
                '<div class="flex items-center gap-gutter-sm min-w-0">' +
                  '<div class="w-11 h-11 rounded ' + item.logoBg + ' font-label text-label-lg flex items-center justify-center shrink-0" data-design-text-token="label-lg">' + item.orgInitials + '</div>' +
                  '<div class="flex flex-col min-w-0">' +
                    '<h2 class="font-title text-title-md text-light-on-surface-card d-text-card truncate" data-design-text-token="title-md">' + item.title + '</h2>' +
                    '<span class="font-label text-label-md text-light-on-surface-muted d-text-muted truncate" data-design-text-token="label-md">' + item.org + '</span>' +
                  '</div>' +
                '</div>' +
                '<button type="button" data-action="removeSaved" data-args="[&quot;' + item.id + '&quot;]" aria-label="Remove ' + item.title + ' from saved" title="Remove from saved" class="w-9 h-9 text-light-primary d-text-primary rounded flex items-center justify-center text-light-on-surface-muted d-text-muted hover-text-error hover-bg-elevated d-hover-bg-elevated shrink-0 cursor-pointer transition-colors duration-state-change">' +
                  '<span class="material-symbols-outlined fs-20" aria-hidden="true">bookmark</span>' +
                '</button>' +
              '</header>' +

              '<div class="flex flex-wrap items-center gap-gutter-xs">' +
                '<span class="px-2h py-1 rounded-full bg-light-surface-elevated d-bg-elevated border border-light-border d-border font-label text-label-sm text-light-on-surface d-text-surface" data-design-text-token="label-sm">' + item.category + '</span>' +
                deadlineBadge +
              '</div>' +

              '<dl class="flex flex-col gap-1h pt-1">' +
                '<div class="flex items-center gap-gutter-xs text-light-on-surface-muted d-text-muted">' +
                  '<span class="material-symbols-outlined fs-16 shrink-0" aria-hidden="true">location_on</span>' +
                  '<dd class="font-body text-body-md truncate" data-design-text-token="body-md">' + item.location + '</dd>' +
                '</div>' +
                '<div class="flex items-center gap-gutter-xs text-light-on-surface-muted d-text-muted">' +
                  '<span class="material-symbols-outlined fs-16 shrink-0" aria-hidden="true">event</span>' +
                  '<dd class="font-body text-body-md" data-design-text-token="body-md">Deadline: <strong class="font-medium text-light-on-surface-card d-text-card">' + item.deadline + '</strong></dd>' +
                '</div>' +
                '<div class="flex items-center gap-gutter-xs text-light-on-surface-muted d-text-muted">' +
                  '<span class="material-symbols-outlined fs-16 shrink-0" aria-hidden="true">bookmark_added</span>' +
                  '<dd class="font-label text-label-md" data-design-text-token="label-md">' + item.savedDate + '</dd>' +
                '</div>' +
              '</dl>' +
            '</div>' +

            '<footer class="pt-gutter-md border-t border-light-border d-border flex flex-wrap items-center gap-gutter-sm">' +
              '<a href="campushub_opportunity_details.html" class="flex-1 min-w-120 min-h-44 px-gutter-md rounded border border-light-border d-border bg-light-surface d-bg-surface text-light-on-surface d-text-surface hover-bg-elevated d-hover-bg-elevated font-label text-label-lg inline-flex items-center justify-center whitespace-nowrap" data-design-text-token="label-lg">View Details</a>' +
              '<button type="button" data-action="startQuestionnaire" data-args="[&quot;' + item.id + '&quot;]" class="flex-1 min-w-120 min-h-44 px-gutter-md rounded bg-light-primary d-bg-primary text-light-on-primary d-text-on-primary hover-opacity-90 font-label text-label-lg inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer" data-design-text-token="label-lg">Apply Now</button>' +
            '</footer>' +
          '</article>'
        );
      }).join('');
    }

    function removeSaved(id) {
      var idx = savedOpportunities.findIndex(function (item) { return item.id === id; });
      if (idx === -1) return;
      lastRemovedItem = savedOpportunities[idx];
      lastRemovedIndex = idx;
      savedOpportunities.splice(idx, 1);
      removed.push({item:lastRemovedItem,index:idx});
      queue=queue.then(function(){return window.CampusHubAPI.unsaveOpportunity(id);});
      document.getElementById('remove-toast-text').textContent = '"' + lastRemovedItem.title + '" removed from saved opportunities.';
      document.getElementById('remove-toast').removeAttribute('hidden');
      renderSaved();
    }

    function undoLastRemove() {
      var last = removed.pop();
      if (!last) return;
      queue = queue.then(function () { return window.CampusHubAPI.saveOpportunity(last.item.id); });
      savedOpportunities.splice(last.index, 0, last.item);
      if (!removed.length) document.getElementById('remove-toast').setAttribute('hidden', '');
      else document.getElementById('remove-toast-text').textContent = 'Undo again to restore the previous item.';
      renderSaved();
    }

    function toggleRecentlySaved() {
      onlyRecent = !onlyRecent;
      var btn = document.getElementById('btn-recently-saved');
      btn.setAttribute('aria-pressed', String(onlyRecent));
      if (onlyRecent) {
        btn.classList.add('bg-light-primary', 'd-bg-primary', 'text-light-on-primary', 'd-text-on-primary', 'border-transparent');
        btn.classList.remove('bg-light-surface', 'd-bg-surface', 'text-light-on-surface', 'd-text-surface');
      } else {
        btn.classList.remove('bg-light-primary', 'd-bg-primary', 'text-light-on-primary', 'd-text-on-primary', 'border-transparent');
        btn.classList.add('bg-light-surface', 'd-bg-surface', 'text-light-on-surface', 'd-text-surface');
      }
      currentPage = 1;
      renderSaved();
    }

    function resetFilters() {
      document.getElementById('saved-search').value = '';
      document.getElementById('filter-category').value = 'all';
      document.getElementById('filter-org').value = 'all';
      document.getElementById('filter-deadline').value = 'all';
      document.getElementById('sort-saved').value = 'recent';
      if (onlyRecent) toggleRecentlySaved();
      renderSaved();
    }

    ['saved-search', 'filter-category', 'filter-org', 'filter-deadline', 'sort-saved'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener(id === 'saved-search' ? 'input' : 'change', function () {
          renderSaved();
        });
      }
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

    renderSaved();


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeMobileSidebar === 'function') window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;
if (typeof closeQuickModal === 'function') window.CampusHubActions.closeQuickModal = closeQuickModal;
if (typeof getFilteredItems === 'function') window.CampusHubActions.getFilteredItems = getFilteredItems;
if (typeof openMobileSidebar === 'function') window.CampusHubActions.openMobileSidebar = openMobileSidebar;
if (typeof openQuickModal === 'function') window.CampusHubActions.openQuickModal = openQuickModal;
if (typeof removeSaved === 'function') window.CampusHubActions.removeSaved = removeSaved;
if (typeof renderSaved === 'function') window.CampusHubActions.renderSaved = renderSaved;
if (typeof resetFilters === 'function') window.CampusHubActions.resetFilters = resetFilters;
if (typeof toggleRecentlySaved === 'function') window.CampusHubActions.toggleRecentlySaved = toggleRecentlySaved;
if (typeof undoLastRemove === 'function') window.CampusHubActions.undoLastRemove = undoLastRemove;
window.CampusHubActions.startQuestionnaire = function (id) {
  var selected = savedOpportunities.find(function (item) {
    return String(item.id) === String(id);
  });
  if (selected) {
    window.location.href = 'campushub_application_questionnaire.html?id=' + encodeURIComponent(selected.id);
  }
};

function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function day(v){return v?new Date(String(v).slice(0,10)+'T00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';}
function loadList(call,done){call().then(function(r){if(r.status===401){location.href='campushub_student_login.html';return;}if(!r.ok){alert(r.error);return;}done(r.data);});}

loadList(window.CampusHubAPI.getSaved,function(rows){
  savedOpportunities=rows.map(function(o){var left=(new Date(o.deadline)-Date.now())/864e5;return{id:String(o.id),title:esc(o.title),org:esc(o.organization),orgInitials:esc(o.organization.slice(0,2).toUpperCase()),category:esc(o.category_name),location:esc(o.location),deadline:day(o.deadline),deadlineSort:o.deadline,deadlineBucket:['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][+o.deadline.slice(5,7)-1],closingSoon:left>=0&&left<14,savedDate:'Saved '+day(o.saved_at),savedDaysAgo:Math.floor((Date.now()-new Date(o.saved_at.replace(' ','T')))/864e5),logoBg:'bg-light-sky-tint d-bg-sky text-light-on-sky-tint d-text-on-sky'};});
  renderSaved();
});
