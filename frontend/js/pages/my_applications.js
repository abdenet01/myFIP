/* CampusHub — External JavaScript for campushub_my_applications.html */

var applications = [];

    function getStatusBadge(status) {
      if (status === 'Applied — Student Confirmed') {
        return '<span class="inline-flex items-center px-2h py-1 rounded-full bg-light-sky-tint d-bg-sky text-light-on-sky-tint d-text-on-sky font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">' + status + '</span>';
      }
      if (status === 'Redirected to Official Website') {
        return '<span class="inline-flex items-center px-2h py-1 rounded-full bg-light-primary d-bg-primary text-light-on-primary d-text-on-primary font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">' + status + '</span>';
      }
      if (status === 'Not Yet Applied' || status === 'Started') {
        return '<span class="inline-flex items-center px-2h py-1 rounded-full bg-light-peach-tint d-bg-peach text-light-on-peach-tint d-text-on-peach font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">' + status + '</span>';
      }
      return '<span class="inline-flex items-center px-2h py-1 rounded-full bg-light-surface-elevated d-bg-elevated border border-light-border d-border text-light-on-surface-muted d-text-muted font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">' + status + '</span>';
    }

    function updateSummaryStats() {
      var total = applications.length;
      var applied = applications.filter(function (a) { return a.status === 'Applied — Student Confirmed'; }).length;
      var notYet = applications.filter(function (a) {
        return a.status === 'Not Yet Applied' || a.status === 'Started' || a.status === 'Redirected to Official Website';
      }).length;
      var declined = applications.filter(function (a) { return a.status === 'Decided Not to Apply'; }).length;

      document.getElementById('stat-total').textContent = String(total);
      document.getElementById('stat-applied').textContent = String(applied);
      document.getElementById('stat-not-yet').textContent = String(notYet);
      document.getElementById('stat-declined').textContent = String(declined);
    }

    function updateConfirmationBanner() {
      var pending = applications.find(function (a) { return a.status === 'Redirected to Official Website'; });
      var banner = document.getElementById('confirmation-banner');
      if (!pending) {
        banner.setAttribute('hidden', '');
        return;
      }
      banner.removeAttribute('hidden');
      document.getElementById('confirm-opp-desc').innerHTML =
        'You were redirected to <strong class="font-medium text-light-on-surface-card d-text-card">' + pending.org + '</strong> for <strong class="font-medium text-light-on-surface-card d-text-card">' + pending.title + '</strong>.';
    }

    function resolveConfirmation(newStatus) {
      var pending = applications.find(function (a) { return a.status === 'Redirected to Official Website'; });
      if (pending) {
        window.CampusHubAPI.submitApplication({opportunity_id:pending.oppId,answers:pending.answers,eligibility_result:pending.eligibility,notes:pending.notes,status:Object.keys(STATUS).find(function(k){return STATUS[k]===newStatus;})||'applied'}).then(function(r){if(!r.ok){alert(r.error);return;}pending.status=newStatus;renderApplications();});
      }
      renderApplications();
    }

    function renderApplications() {
      updateSummaryStats();
      updateConfirmationBanner();

      var q = (document.getElementById('app-search').value || '').trim().toLowerCase();
      var statusFilter = document.getElementById('filter-status').value;
      var catFilter = document.getElementById('filter-category').value;

      var filtered = applications.filter(function (a) {
        if (q) {
          var text = (a.title + ' ' + a.org + ' ' + a.category).toLowerCase();
          if (text.indexOf(q) === -1) return false;
        }
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (catFilter !== 'all' && a.category !== catFilter) return false;
        return true;
      });

      document.getElementById('app-results-count').textContent = 'Showing ' + filtered.length + ' of ' + applications.length + ' applications';

      var tbody = document.getElementById('applications-tbody');
      var cards = document.getElementById('applications-cards');
      var tableWrapper = document.getElementById('table-wrapper');
      var emptyState = document.getElementById('app-empty-state');

      if (filtered.length === 0) {
        tbody.innerHTML = '';
        cards.innerHTML = '';
        tableWrapper.classList.remove('md-block');
        emptyState.removeAttribute('hidden');
        return;
      }

      emptyState.setAttribute('hidden', '');
      tableWrapper.classList.add('md-block');

      tbody.innerHTML = filtered.map(function (a) {
        return (
          '<tr class="hover-bg-elevated-soft d-hover-bg-elevated-50 transition-colors duration-state-change">' +
            '<td class="py-4 px-gutter-md font-title text-title-md text-light-on-surface-card d-text-card" data-design-text-token="title-md">' + a.title + '</td>' +
            '<td class="py-4 px-gutter-md font-body text-body-md text-light-on-surface-muted d-text-muted" data-design-text-token="body-md">' + a.org + '</td>' +
            '<td class="py-4 px-gutter-md"><span class="px-2h py-1 rounded bg-light-surface-elevated d-bg-elevated border border-light-border d-border font-label text-label-sm text-light-on-surface d-text-surface whitespace-nowrap" data-design-text-token="label-sm">' + a.category + '</span></td>' +
            '<td class="py-4 px-gutter-md font-body text-body-md text-light-on-surface-muted d-text-muted tabular-nums whitespace-nowrap" data-design-text-token="body-md">' + a.date + '</td>' +
            '<td class="py-4 px-gutter-md">' + getStatusBadge(a.status) + '</td>' +
            '<td class="py-4 px-gutter-md text-right"><a href="campushub_opportunity_details.html" class="inline-flex items-center justify-center min-h-38 px-3 rounded border border-light-border d-border bg-light-surface d-bg-surface text-light-on-surface d-text-surface hover-bg-elevated d-hover-bg-elevated font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">View Details</a></td>' +
          '</tr>'
        );
      }).join('');

      cards.innerHTML = filtered.map(function (a) {
        return (
          '<article class="p-gutter-md rounded-md border border-light-border d-border bg-light-surface-card d-bg-card flex flex-col gap-gutter-sm">' +
            '<div class="flex flex-col gap-1">' +
              '<h2 class="font-title text-title-md text-light-on-surface-card d-text-card" data-design-text-token="title-md">' + a.title + '</h2>' +
              '<span class="font-body text-body-md text-light-on-surface-muted d-text-muted" data-design-text-token="body-md">' + a.org + ' • ' + a.category + '</span>' +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-between gap-gutter-xs">' +
              getStatusBadge(a.status) +
              '<span class="font-label text-label-md text-light-on-surface-muted d-text-muted tabular-nums" data-design-text-token="label-md">' + a.date + '</span>' +
            '</div>' +
            '<div class="pt-gutter-sm border-t border-light-border d-border">' +
              '<a href="campushub_opportunity_details.html" class="w-full min-h-44 px-gutter-md rounded border border-light-border d-border bg-light-surface d-bg-surface text-light-on-surface d-text-surface hover-bg-elevated d-hover-bg-elevated font-label text-label-lg inline-flex items-center justify-center" data-design-text-token="label-lg">View Details</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function resetAppFilters() {
      document.getElementById('app-search').value = '';
      document.getElementById('filter-status').value = 'all';
      document.getElementById('filter-category').value = 'all';
      renderApplications();
    }

    ['app-search', 'filter-status', 'filter-category'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener(id === 'app-search' ? 'input' : 'change', renderApplications);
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

    renderApplications();


/* Register page actions for declarative external event binding */
window.CampusHubActions = window.CampusHubActions || {};
if (typeof closeMobileSidebar === 'function') window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;
if (typeof closeQuickModal === 'function') window.CampusHubActions.closeQuickModal = closeQuickModal;
if (typeof getStatusBadge === 'function') window.CampusHubActions.getStatusBadge = getStatusBadge;
if (typeof openMobileSidebar === 'function') window.CampusHubActions.openMobileSidebar = openMobileSidebar;
if (typeof openQuickModal === 'function') window.CampusHubActions.openQuickModal = openQuickModal;
if (typeof renderApplications === 'function') window.CampusHubActions.renderApplications = renderApplications;
if (typeof resetAppFilters === 'function') window.CampusHubActions.resetAppFilters = resetAppFilters;
if (typeof resolveConfirmation === 'function') window.CampusHubActions.resolveConfirmation = resolveConfirmation;
if (typeof updateConfirmationBanner === 'function') window.CampusHubActions.updateConfirmationBanner = updateConfirmationBanner;
if (typeof updateSummaryStats === 'function') window.CampusHubActions.updateSummaryStats = updateSummaryStats;

function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function day(v){return v?new Date(String(v).slice(0,10)+'T00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';}
function loadList(call,done){call().then(function(r){if(r.status===401){location.href='campushub_student_login.html';return;}if(!r.ok){alert(r.error);return;}done(r.data);});}

var STATUS={applied:'Applied — Student Confirmed',ready_to_apply:'Redirected to Official Website',not_applied:'Not Yet Applied',draft:'Started',withdrawn:'Decided Not to Apply'};
loadList(function(){return window.CampusHubAPI.request('/student/applications');},function(rows){
  applications=rows.map(function(a){return{id:a.id,oppId:a.opportunity_id,answers:JSON.parse(a.answers_json||'{}'),eligibility:a.eligibility_result,notes:a.notes||'',title:esc(a.title),org:esc(a.organization),category:esc(a.category_name),date:day(a.submitted_at),status:STATUS[a.status]};});
  renderApplications();
});
