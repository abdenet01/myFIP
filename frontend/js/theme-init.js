/* CampusHub — Early Theme Initializer (external script in <head>)
   Applies saved Light/Dark preference immediately to prevent flash of wrong theme. */
(function () {
  var savedTheme = 'light';
  try {
    var stored = localStorage.getItem('campushub-theme');
    if (stored === 'dark' || stored === 'light') {
      savedTheme = stored;
    }
  } catch (e) {
    /* localStorage may be unavailable in restricted contexts */
  }

  var isDark = savedTheme === 'dark';

  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  document.documentElement.setAttribute('data-theme-pref', isDark ? 'dark' : 'light');
})();
