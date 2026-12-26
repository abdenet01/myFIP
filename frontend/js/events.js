/* CampusHub — Unified External Event Binder & Helper Utilities
   Handles declarative data-action / data-change-action / data-input-action / data-submit-action
   attributes via event delegation so HTML contains zero inline event handlers. */
(function () {
  'use strict';

  window.CampusHubActions = window.CampusHubActions || {};

  function parseArgs(raw, el, event) {
    if (!raw) return [];
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return [];
    }
    if (!Array.isArray(parsed)) parsed = [parsed];
    return parsed.map(function (item) {
      if (item === '$el') return el;
      if (item === '$event') return event;
      if (item === '$value') return el.value;
      if (item === '$checked') return Boolean(el.checked);
      return item;
    });
  }

  function dispatch(actionName, rawArgs, el, event) {
    if (!actionName) return;
    var fn = window.CampusHubActions[actionName];
    if (typeof fn !== 'function') return;
    var args = parseArgs(rawArgs, el, event);
    return fn.apply(null, args);
  }

  /* Apply dynamic bar/progress widths and heights set via data attributes (zero inline style= in HTML templates) */
  window.CampusHubApplyBarStyles = function (root) {
    var scope = root || document;
    scope.querySelectorAll('[data-bar-width]').forEach(function (el) {
      el.style.width = el.getAttribute('data-bar-width');
    });
    scope.querySelectorAll('[data-bar-height]').forEach(function (el) {
      el.style.height = el.getAttribute('data-bar-height');
    });
  };

  /* Sync theme switcher buttons consistently across all pages */
  function syncThemeButtons(mode) {
    var buttons = document.querySelectorAll('.theme-btn[data-theme-toggle]');
    buttons.forEach(function (btn) {
      var isDark = mode === 'dark';
      var icon = btn.querySelector('.material-symbols-outlined');
      btn.classList.remove(
        'bg-light-primary',
        'd-bg-primary',
        'text-light-on-primary',
        'd-text-on-primary',
        'text-light-on-surface-muted',
        'd-text-muted'
      );
      btn.setAttribute('role', 'switch');
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      if (icon) icon.textContent = isDark ? 'dark_mode' : 'light_mode';
    });
  }

  window.CampusHubApplyTheme = function (pref) {
    var mode = pref === 'dark' ? 'dark' : 'light';
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.setAttribute('data-theme-pref', mode);
    try {
      localStorage.setItem('campushub-theme', mode);
    } catch (e) {}
    syncThemeButtons(mode);
  };

  /* Delegated click handler */
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    var menuButton = target.closest('#mobile-menu-btn');
    if (menuButton) {
      var menu = document.getElementById(menuButton.getAttribute('aria-controls'));
      if (menu) {
        var isExpanded = menuButton.getAttribute('aria-expanded') === 'true';
        menuButton.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
        menu.hidden = isExpanded;
      }
      return;
    }

    /* Theme switcher button */
    var themeBtn = target.closest('.theme-btn[data-theme-toggle]');
    if (themeBtn) {
      var currentTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
      window.CampusHubApplyTheme(currentTheme === 'dark' ? 'light' : 'dark');
      return;
    }

    /* Hide target helper (replaces inline document.getElementById(...).hidden = true) */
    var hideBtn = target.closest('[data-hide-target]');
    if (hideBtn) {
      var hideEl = document.getElementById(hideBtn.getAttribute('data-hide-target'));
      if (hideEl) hideEl.setAttribute('hidden', '');
      return;
    }

    /* Generic declarative action */
    var actionEl = target.closest('[data-action]');
    if (actionEl) {
      if (actionEl.getAttribute('data-prevent') === 'true') {
        event.preventDefault();
      }
      dispatch(
        actionEl.getAttribute('data-action'),
        actionEl.getAttribute('data-args'),
        actionEl,
        event
      );
    }
  });

  /* Delegated change handler */
  document.addEventListener('change', function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    /* File name preview helper */
    if (target.hasAttribute('data-file-label')) {
      var labelId = target.getAttribute('data-file-label');
      var fallback = target.getAttribute('data-file-fallback') || 'PNG, JPG, or SVG';
      var labelEl = document.getElementById(labelId);
      if (labelEl) {
        labelEl.textContent = (target.files && target.files[0]) ? target.files[0].name : fallback;
      }
    }

    var el = target.closest('[data-change-action]');
    if (el) {
      dispatch(
        el.getAttribute('data-change-action'),
        el.getAttribute('data-change-args'),
        el,
        event
      );
    }
  });

  /* Delegated input handler */
  document.addEventListener('input', function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    var el = target.closest('[data-input-action]');
    if (el) {
      dispatch(
        el.getAttribute('data-input-action'),
        el.getAttribute('data-input-args'),
        el,
        event
      );
    }
  });

  /* Delegated submit handler */
  document.addEventListener('submit', function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    var form = target.closest('[data-submit-action]');
    if (form) {
      if (form.getAttribute('data-submit-prevent') === 'true') {
        event.preventDefault();
      }
      dispatch(
        form.getAttribute('data-submit-action'),
        form.getAttribute('data-submit-args'),
        form,
        event
      );
    }
  });

  /* Shared mobile sidebar helpers (works across student and admin portals) */
  function toggleSidebarOverlay(open) {
    var el = document.getElementById('mobile-sidebar-overlay') || document.getElementById('mobile-sidebar');
    if (!el) return;
    if (open) el.removeAttribute('hidden');
    else el.setAttribute('hidden', '');
  }

  window.CampusHubActions.openMobileSidebar = window.CampusHubActions.openMobileSidebar || function () {
    toggleSidebarOverlay(true);
  };
  window.CampusHubActions.closeMobileSidebar = window.CampusHubActions.closeMobileSidebar || function () {
    toggleSidebarOverlay(false);
  };

  window.CampusHubActions.openInfoModal = function (title, body) {
    var modal = document.getElementById('info-modal');
    if (!modal) return;
    var titleEl = document.getElementById('info-modal-title');
    var bodyEl = document.getElementById('info-modal-body');
    if (titleEl) titleEl.textContent = title || 'Details';
    if (bodyEl) {
      if (title === 'Admin Profile' && window.CampusHubAPI) {
        var user = window.CampusHubAPI.getUser();
        bodyEl.textContent = user
          ? (user.full_name || user.name || '') + (user.email ? ' • ' + user.email : '')
          : 'No authenticated user was found.';
      } else {
        bodyEl.textContent = body || '';
      }
    }
    modal.removeAttribute('hidden');
  };

  window.CampusHubActions.closeInfoModal = function () {
    var modal = document.getElementById('info-modal');
    if (modal) modal.setAttribute('hidden', '');
  };

  /* Shared logout helper: clears session via API and redirects to login */
  window.CampusHubActions.logout = function (event) {
    if (event && event.preventDefault) event.preventDefault();
    if (window.CampusHubAPI && typeof window.CampusHubAPI.logout === 'function') {
      window.CampusHubAPI.logout().finally(function () {
        window.location.href = 'campushub_student_login.html';
      });
    } else {
      window.location.href = 'campushub_student_login.html';
    }
  };

  /* Hydrate authenticated user name, initials, and email into shared header slots */
  window.CampusHubHydrateUser = function (userObj) {
    var user = userObj || (window.CampusHubAPI && window.CampusHubAPI.getUser ? window.CampusHubAPI.getUser() : null);
    if (!user) return;
    var fullName = user.full_name || user.name || '';
    var email = user.email || '';
    var initials = fullName
      ? fullName.trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join('')
      : '';

    if (fullName) {
      document.querySelectorAll('[data-user-name]').forEach(function (el) { el.textContent = fullName; });
    }
    if (initials) {
      document.querySelectorAll('[data-user-initials]').forEach(function (el) { el.textContent = initials; });
    }
    if (email) {
      document.querySelectorAll('[data-user-email]').forEach(function (el) { el.textContent = email; });
    }
  };

  /* Initialize theme state, user display, and dynamic bars when DOM is ready */
  document.addEventListener('DOMContentLoaded', function () {
    var current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    syncThemeButtons(current);
    window.CampusHubApplyBarStyles(document);
    window.CampusHubHydrateUser();
  });
})();
