(function () {
  try {
    var saved = localStorage.getItem('portfolio_theme');
    if (saved === 'matrix' || saved === 'win95') {
      saved = 'dark';
      localStorage.setItem('portfolio_theme', 'dark');
    }
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.classList.add('theme-' + theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var colors = { light: '#f2f1ee', dark: '#121316' };
      meta.setAttribute('content', colors[theme]);
    }
    var l = localStorage.getItem('portfolio_lang');
    if (!l) {
      var userLangs = navigator.languages || [navigator.language || ''];
      var isId = userLangs.some(function (lang) { return lang && lang.toLowerCase().indexOf('id') === 0; });
      l = isId ? 'id' : 'en';
    }
    if (l && ['en', 'id'].indexOf(l) !== -1) {
      document.documentElement.lang = l;
    }
  } catch (e) { }
})();
