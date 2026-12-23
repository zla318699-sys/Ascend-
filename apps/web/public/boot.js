/* Applies the saved room before the first paint, so the page never flashes another theme. */
(function () {
  try {
    var root = document.documentElement;
    var look = JSON.parse(localStorage.getItem('ascend.look.v1') || '{}');
    var dark = look.mode === 'dark' || (look.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    if (/^[a-z-]{3,20}$/.test(look.theme || '')) root.dataset.theme = look.theme;
    root.dataset.mode = dark ? 'dark' : 'light';
    if (look.motion === 'none') root.dataset.motion = 'none';
    if (look.locale === 'en') { root.lang = 'en'; root.dir = 'ltr'; }
  } catch { /* storage can be blocked; defaults are fine */ }
})();
