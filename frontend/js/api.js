/* CampusHub — Shared API client for Node.js + Express + MySQL
   Open the site through Express: http://localhost:3000/ */
(function () {
  'use strict';

  var TOKEN_KEY = 'campushub-token';
  var USER_KEY = 'campushub-user';

  function getApiBase() {
    // Express serves the frontend and exposes the REST API on the same origin.
    return '/api';
  }

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setSession(token, user) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) {}
  }

  function getUser() {
    try {
      var raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  async function request(path, options) {
    var opts = options || {};
    var headers = Object.assign({}, opts.headers || {});
    var token = getToken();
    var isFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData;
    var body;

    if (token) headers.Authorization = 'Bearer ' + token;

    // The browser must set the multipart boundary for FormData uploads.
    if (opts.body !== undefined && opts.body !== null) {
      if (isFormData || typeof opts.body === 'string') {
        body = opts.body;
      } else {
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
        body = JSON.stringify(opts.body);
      }
    }

    try {
      var response = await fetch(getApiBase() + path, {
        method: opts.method || 'GET',
        headers: headers,
        credentials: 'include',
        body: body,
      });

      var contentType = response.headers.get('content-type') || '';
      var data;
      if (contentType.indexOf('application/json') !== -1) {
        data = await response.json();
      } else {
        var text = await response.text();
        data = text ? { message: text } : {};
      }

      if (!data || typeof data !== 'object') data = {};
      if (!response.ok) {
        return Object.assign({}, data, {
          ok: false,
          status: response.status,
          error: data.error || data.message || 'The request could not be completed.',
        });
      }
      return Object.assign({}, data, { ok: true, status: response.status });
    } catch (networkErr) {
      return {
        ok: false,
        offline: true,
        status: 0,
        error: 'Cannot reach the server. Check that the Express backend is running and the API URL is correct.',
      };
    }
  }

  window.CampusHubAPI = {
    getApiBase: getApiBase,
    getToken: getToken,
    getUser: getUser,
    setSession: setSession,
    clearSession: clearSession,
    request: request,

    health: function () {
      return request('/health');
    },
    register: function (payload) {
      return request('/auth/register', { method: 'POST', body: payload }).then(function (res) {
        if (res.ok && res.token) setSession(res.token, res.user);
        return res;
      });
    },
    login: function (email, password) {
      return request('/auth/login', { method: 'POST', body: { email: email, password: password } }).then(function (res) {
        if (res.ok && res.token) setSession(res.token, res.user);
        return res;
      });
    },
    logout: function () {
      return request('/auth/logout', { method: 'POST' }).then(function (res) {
        clearSession();
        return res;
      });
    },
    me: function () {
      return request('/auth/me').then(function (res) {
        if (res.ok && res.user) setSession(getToken(), res.user);
        return res;
      });
    },

    /* Public Opportunities & Categories */
    getOpportunities: function (params) {
      var qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request('/opportunities' + qs);
    },
    getOpportunity: function (id) {
      return request('/opportunities/' + encodeURIComponent(id));
    },
    getCategories: function () {
      return request('/categories');
    },
    sendContactMessage: function (payload) {
      return request('/contact', { method: 'POST', body: payload });
    },

    /* Student Endpoints */
    getProfile: function () {
      return request('/student/profile');
    },
    updateProfile: function (payload) {
      return request('/student/profile', { method: 'PUT', body: payload }).then(function (res) {
        if (res.ok && res.user) setSession(getToken(), res.user);
        return res;
      });
    },
    uploadProfileImage: function (formData, endpoint) {
      // Pass the endpoint agreed with the backend team; do not hard-code an unapproved route.
      return request(endpoint, { method: 'POST', body: formData });
    },
    getSaved: function () {
      return request('/student/saved');
    },
    saveOpportunity: function (oppId) {
      return request('/student/saved', { method: 'POST', body: { opportunity_id: oppId } });
    },
    unsaveOpportunity: function (oppId) {
      return request('/student/saved/' + encodeURIComponent(oppId), { method: 'DELETE' });
    },
    submitApplication: function (payload) {
      return request('/student/applications', { method: 'POST', body: payload });
    },
    getNotifications: function () {
      return request('/student/notifications');
    },
    markAllNotificationsRead: function () {
      return request('/student/notifications/read-all', { method: 'PUT' });
    },
    submitOpportunity: function (payload) {
      return request('/student/submissions', { method: 'POST', body: payload });
    },

    /* Admin Endpoints */
    createOpportunity: function (payload) {
      return request('/opportunities', { method: 'POST', body: payload });
    },
    updateOpportunity: function (id, payload) {
      return request('/opportunities/' + encodeURIComponent(id), { method: 'PUT', body: payload });
    },
    deleteOpportunity: function (id) {
      return request('/opportunities/' + encodeURIComponent(id), { method: 'DELETE' });
    },
    getAdminAnalytics: function () {
      return request('/admin/analytics');
    },
    getAdminStudents: function () {
      return request('/admin/students');
    },
    setStudentStatus: function (id, status) {
      return request('/admin/students/' + encodeURIComponent(id) + '/status', { method: 'PUT', body: { status: status } });
    },
    getAdminSubmissions: function () {
      return request('/admin/submissions');
    },
    decideSubmission: function (id, decision, note) {
      return request('/admin/submissions/' + encodeURIComponent(id) + '/decision', {
        method: 'PUT',
        body: { decision: decision, reviewer_note: note || '' },
      });
    },
    getAdminSettings: function () {
      return request('/admin/settings');
    },
    saveWebsiteSettings: function (settings) {
      return request('/admin/settings', { method: 'PUT', body: { settings: settings } });
    },
  };
})();

window.UI={esc:function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});},
day:function(v){return v?new Date(String(v).slice(0,10)+'T00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';},
login:function(){try{sessionStorage.setItem('campushub-redirect',location.href);}catch(e){}location.href='campushub_student_login.html';}};
