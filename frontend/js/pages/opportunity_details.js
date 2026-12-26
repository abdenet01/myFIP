(function () {
  var API = window.CampusHubAPI;
  var U = window.UI;
  var A = window.CampusHubActions;
  var box = document.getElementById('details');
  var id = +new URLSearchParams(location.search).get('id');
  var opp;
  var existing = false;

  var btnClass = 'px-gutter-md py-2 rounded border border-light-border d-border bg-light-surface d-bg-surface text-light-on-surface d-text-surface hover-bg-elevated d-hover-bg-elevated font-label text-label-lg cursor-pointer';
  var primaryBtnClass = 'px-gutter-lg py-2 rounded bg-light-primary d-bg-primary text-light-on-primary d-text-on-primary hover-opacity-90 font-label text-label-lg inline-flex items-center justify-center';

  function isOpportunityClosed(o) {
    if (!o) return false;
    var status = String(o.status || '').toLowerCase();
    if (status === 'closed' || status === 'expired' || status === 'draft') return true;
    if (o.deadline) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      var due = new Date(String(o.deadline).slice(0, 10) + 'T00:00:00');
      if (!isNaN(due.getTime()) && due < today) return true;
    }
    return false;
  }

  function say(text) {
    var msg = document.getElementById('msg');
    if (msg) msg.textContent = text;
  }

  function show() {
    var closed = isOpportunityClosed(opp);
    var hasApplyUrl = /^https?:/i.test(opp.apply_url || '');
    var applyHtml = '';

    if (closed) {
      applyHtml = '<span class="inline-flex items-center px-gutter-md py-2 rounded border border-error text-error font-label text-label-lg">Applications Closed (Deadline Passed)</span>';
    } else if (existing) {
      applyHtml = '<a href="campushub_my_applications.html" class="' + btnClass + '">Already Applied — View My Applications</a>';
    } else if (hasApplyUrl) {
      applyHtml = '<a id="apply" class="' + primaryBtnClass + '" target="_blank" rel="noopener" href="' + U.esc(opp.apply_url) + '">Apply on Official Site</a>';
    } else {
      applyHtml = '<button type="button" id="apply" class="' + primaryBtnClass + ' cursor-pointer">Apply Now</button>';
    }

    box.innerHTML =
      '<a href="campushub_explore_opportunities.html" class="inline-flex items-center gap-1 font-label text-label-lg text-light-primary d-text-primary hover-underline">← Back to Explore</a>' +
      '<h1 class="font-headline text-headline-sm text-light-on-surface d-text-surface">' + U.esc(opp.title) + '</h1>' +
      '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' + U.esc(opp.organization) + ' • ' + U.esc(opp.location) + (opp.work_mode ? ' • ' + U.esc(opp.work_mode) : '') + '</p>' +
      '<p class="font-label text-label-md text-light-on-surface d-text-surface">Deadline: ' + U.day(opp.deadline) + (opp.stipend ? ' • ' + U.esc(opp.stipend) : '') + '</p>' +
      '<p class="font-body text-body-md text-light-on-surface d-text-surface">' + U.esc(opp.description) + '</p>' +
      '<h2 class="font-title text-title-md text-light-on-surface d-text-surface">Eligibility</h2>' +
      '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' + U.esc(opp.eligibility || 'Not specified') + '</p>' +
      (opp.skills ? '<p class="font-label text-label-md text-light-on-surface-muted d-text-muted">Skills: ' + U.esc(opp.skills) + '</p>' : '') +
      '<div class="flex flex-wrap items-center gap-2 pt-2">' +
        applyHtml +
        '<button type="button" data-action="saveOpp" class="' + btnClass + '">Save</button>' +
      '</div>' +
      '<p id="msg" role="status" class="font-label text-label-md text-light-primary d-text-primary"></p>';

    var applyEl = document.getElementById('apply');
    if (applyEl && !closed && !existing) {
      applyEl.addEventListener('click', function (e) {
        if (!API.getToken()) {
          if (e && e.preventDefault) e.preventDefault();
          return U.login();
        }
        API.submitApplication({
          opportunity_id: id,
          status: 'ready_to_apply',
          eligibility_result: 'review'
        }).then(function (r) {
          if (r.status === 401) return U.login();
          if (r.ok) {
            existing = true;
            show();
            say('Application recorded in My Applications.');
          } else {
            say(r.error || 'Could not submit application.');
          }
        });
      });
    }
  }

  A.saveOpp = function () {
    if (!API.getToken()) return U.login();
    API.saveOpportunity(id).then(function (r) {
      if (r.status === 401) return U.login();
      say(r.ok ? 'Saved to your list.' : (r.error || 'Could not save opportunity.'));
    });
  };

  A.closeModal = function () {
    var modal = document.getElementById('modal-overlay');
    if (modal) modal.hidden = true;
  };

  if (!id) {
    box.textContent = 'Choose an opportunity from Explore Opportunities.';
    return;
  }

  API.getOpportunity(id).then(function (r) {
    if (!r.ok || !r.data) {
      box.textContent = r.error || 'Opportunity could not be loaded.';
      return;
    }
    opp = r.data;
    if (!API.getToken()) return show();
    API.request('/student/applications').then(function (x) {
      existing = (x.data || []).some(function (a) { return +a.opportunity_id === id; });
      show();
    });
  });
})();
