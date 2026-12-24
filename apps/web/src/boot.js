/* Applies the saved room before the first paint, so the page never flashes another theme. */
(function () {
  try {
    var root = document.documentElement;
    var look = JSON.parse(localStorage.getItem('ascend.look.v1') || '{}');
    var dark = look.mode === 'dark' || (look.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    if (/^[a-z-]{3,20}$/.test(look.theme || '')) root.dataset.theme = look.theme;
    if (/^[a-z]{3,12}$/.test(look.style || '')) root.dataset.style = look.style;
    root.dataset.mode = dark ? 'dark' : 'light';
    if (look.motion === 'none') root.dataset.motion = 'none';
    if (look.locale === 'en') { root.lang = 'en'; root.dir = 'ltr'; }
  } catch { /* storage can be blocked; defaults are fine */ }

  // Who is here, and what is on today, are asked for while the app's code is still on its way.
  try {
    var early = window.__early = {};
    var ask = function (path) {
      var url = '/api/v1' + path;
      early[url] = fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      early[url].catch(function () { /* the app asks again and explains */ });
    };
    ask('/auth/me');
    if (location.pathname === '/' && localStorage.getItem('ascend.here')) {
      ask('/home');
      // The home page's own code, by the name it got in this build. Nobody else needs it this early.
      var code = '__HOME__';
      if (code) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: code }));
    }
  } catch { /* the app asks by itself */ }
})();
