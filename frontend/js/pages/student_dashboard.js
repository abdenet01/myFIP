/* CampusHub — Student dashboard */

var API = window.CampusHubAPI;
var U = window.UI;

function setText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value;
}

function setDashboardError(message) {
  setText('dashboard-welcome', 'Dashboard data unavailable');
  var grid = document.getElementById('dashboard-saved-grid');
  if (grid) grid.innerHTML = '<p class="font-body text-body-md text-error">' + U.esc(message) + '</p>';
}

function clearStaticData() {
  ['dashboard-deadlines', 'dashboard-application-activity', 'dashboard-recent-activity', 'notif-list'].forEach(function (id) {
    var list = document.getElementById(id);
    if (list) list.innerHTML = '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">Loading…</li>';
  });
}

function loadProfile() {
  API.getProfile().then(function (res) {
    if (res.status === 401) return window.location.href = 'campushub_student_login.html';
    if (!res.ok || !res.data) return;
    var profile = res.data;
    if (window.CampusHubHydrateUser) window.CampusHubHydrateUser(profile);
    var name = profile.full_name || profile.name || '';
    setText('dashboard-welcome', name ? 'Welcome back, ' + name + '!' : 'Welcome back!');
    var fields = [profile.full_name || profile.name, profile.email, profile.university, profile.major, profile.skills, profile.bio];
    var complete = fields.filter(function (value) { return String(value || '').trim(); }).length;
    var percent = Math.round((complete / fields.length) * 100);
    setText('profile-completion-value', percent + '% Complete');
    var bar = document.getElementById('profile-completion-bar');
    if (bar) bar.style.width = percent + '%';
  });
}

function renderSaved(items) {
  setText('stat-saved', String(items.length));
  var grid = document.getElementById('dashboard-saved-grid');
  if (!grid) return;
  if (!items.length) {
    grid.innerHTML = '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">No saved opportunities yet.</p>';
    return;
  }
  grid.innerHTML = items.slice(0, 3).map(function (item) {
    return '<article class="p-gutter-lg rounded-md border border-light-border d-border bg-light-surface-card d-bg-card flex flex-col gap-gutter-sm">' +
      '<h3 class="font-title text-title-md">' + U.esc(item.title) + '</h3>' +
      '<p class="font-body text-body-md text-light-on-surface-muted d-text-muted">' + U.esc(item.organization) + '</p>' +
      '<a href="campushub_opportunity_details.html?id=' + encodeURIComponent(item.id) + '" class="font-label text-label-lg text-light-primary d-text-primary">View Details</a></article>';
  }).join('');
}

function renderApplications(items) {
  var started = items.filter(function (item) { return item.status === 'draft'; }).length;
  var completed = items.filter(function (item) { return item.status === 'applied'; }).length;
  setText('stat-applications-started', String(started));
  setText('stat-applications-completed', String(completed));
  var activity = document.getElementById('dashboard-application-activity');
  if (activity) {
    activity.innerHTML = items.slice(0, 4).map(function (item) {
      return '<li class="p-gutter-md rounded border border-light-border d-border"><span class="font-title text-title-md">' +
        U.esc(item.title) + '</span><span class="font-body text-body-md text-light-on-surface-muted d-text-muted">' +
        U.esc(item.status) + '</span></li>';
    }).join('') || '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">No application activity yet.</li>';
  }
}

function renderDeadlines(items) {
  var now = Date.now();
  var upcoming = items.filter(function (item) {
    var deadline = new Date(String(item.deadline).slice(0, 10) + 'T00:00:00').getTime();
    return deadline >= now;
  }).sort(function (a, b) { return String(a.deadline).localeCompare(String(b.deadline)); });
  setText('stat-deadlines', String(upcoming.length));
  var list = document.getElementById('dashboard-deadlines');
  if (list) {
    list.innerHTML = upcoming.slice(0, 4).map(function (item) {
      return '<li class="p-gutter-md rounded border border-light-border d-border"><a href="campushub_opportunity_details.html?id=' +
        encodeURIComponent(item.id) + '" class="font-title text-title-md">' + U.esc(item.title) + '</a><span class="font-body text-body-md text-light-on-surface-muted d-text-muted">' +
        U.esc(item.organization) + ' • ' + U.day(item.deadline) + '</span></li>';
    }).join('') || '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">No upcoming deadlines.</li>';
  }
}

function renderNotifications(items) {
  setText('sidebar-notif-count', String(items.filter(function (item) { return !item.read_at; }).length));
  var list = document.getElementById('notif-list');
  if (list) {
    list.innerHTML = items.slice(0, 4).map(function (item) {
      return '<li class="notif-item p-gutter-md rounded border border-light-border d-border"><span class="font-body text-body-md">' +
        U.esc(item.message || item.title || 'Notification') + '</span></li>';
    }).join('') || '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">No notifications.</li>';
  }
}

function load() {
  if (!API || !API.getToken()) {
    window.location.href = 'campushub_student_login.html';
    return;
  }
  clearStaticData();
  loadProfile();
  API.getSaved().then(function (res) {
    if (res.status === 401) return window.location.href = 'campushub_student_login.html';
    if (!res.ok) return setDashboardError(res.error || 'Saved opportunities could not be loaded.');
    var items = res.data || [];
    renderSaved(items);
    renderDeadlines(items);
  });
  API.request('/student/applications').then(function (res) {
    if (res.status === 401) return window.location.href = 'campushub_student_login.html';
    if (!res.ok) return setDashboardError(res.error || 'Applications could not be loaded.');
    renderApplications(res.data || []);
  });
  API.getNotifications().then(function (res) {
    if (res.status === 401) return window.location.href = 'campushub_student_login.html';
    if (res.ok) renderNotifications(res.data || []);
    else {
      var list = document.getElementById('notif-list');
      if (list) list.innerHTML = '<li class="font-body text-body-md text-error">' + U.esc(res.error || 'Notifications could not be loaded.') + '</li>';
    }
  });
  var recent = document.getElementById('dashboard-recent-activity');
  if (recent) recent.innerHTML = '<li class="font-body text-body-md text-light-on-surface-muted d-text-muted">No recent activity endpoint is configured.</li>';
}

function markAllRead() {
  API.markAllNotificationsRead().then(function (res) {
    if (res.ok) {
      setText('sidebar-notif-count', '0');
      document.querySelectorAll('.notif-item').forEach(function (item) {
        item.classList.remove('bg-light-surface-elevated', 'd-bg-elevated');
      });
    }
  });
}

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

window.CampusHubActions = window.CampusHubActions || {};
window.CampusHubActions.closeMobileSidebar = closeMobileSidebar;
window.CampusHubActions.closeQuickModal = closeQuickModal;
window.CampusHubActions.markAllRead = markAllRead;
window.CampusHubActions.openMobileSidebar = openMobileSidebar;
window.CampusHubActions.openQuickModal = openQuickModal;

load();
