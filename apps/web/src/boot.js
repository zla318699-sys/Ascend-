/* global __ROOMS__:readonly */
/* Applies the saved room before the first paint, so the page never flashes another theme. */
(function () {
  var root = document.documentElement;
  var rooms = __ROOMS__; // generated from ADE by Vite
  var ahead = function (rel, more) { document.head.append(Object.assign(document.createElement('link'), { rel: rel }, more)); };
  var here = null;
  // The letters of the great word behind a page are not here yet. The app says when they are.
  root.dataset.bare = '';
  try {
    here = localStorage.getItem('ascend.here');
    var look = JSON.parse(localStorage.getItem('ascend.look.v1') || '{}');
    var dark = look.mode === 'dark' || (look.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    if (Object.prototype.hasOwnProperty.call(rooms, look.theme || '')) root.dataset.theme = look.theme;
    if (/^[a-z]{3,12}$/.test(look.style || '')) root.dataset.style = look.style;
    root.dataset.mode = dark ? 'dark' : 'light';
    if (look.motion === 'none') root.dataset.motion = 'none';
    if (look.locale === 'en') { root.lang = 'en'; root.dir = 'ltr'; }
    // The shadow on the wall lies over the whole window. Four kilobytes now, before the code, and it is there with the first word.
    if (root.dataset.style === 'botanical' && look.quiet !== true) ahead('preload', { as: 'image', type: 'image/avif', fetchPriority: 'high', href: '/objects/leaves.avif' });
    // A visitor reads the welcome while the app's code is on its way: it is in the page itself. Only in the language and
    // the style that the page is written in.
    if (!here && /^\/(signin)?$/.test(location.pathname) && root.lang === 'ar' && root.dataset.style === 'botanical') {
      root.dataset.first = '';
      var seed = '/objects/' + (rooms[root.dataset.theme] || 'sage-whiskers') + '/seed';
      // The same file that the app will choose for this screen.
      seed += (matchMedia('(min-width: 64rem)').matches || devicePixelRatio > 2.64 ? '' : '-s') + '.avif?v=__MARK__';
      root.style.setProperty('--first', 'url("' + seed + '")');
      ahead('preload', { as: 'image', type: 'image/avif', fetchPriority: 'low', href: seed });
    }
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
    if (here) {
      // Someone who was here before has the fonts on the device. Asked for now, they are there for the first word.
      '__FONTS__'.split(' ').forEach(function (file) { if (file[0] === '/') ahead('preload', { as: 'font', type: 'font/woff2', crossOrigin: '', href: file }); });
      if (location.pathname === '/') {
        ask('/home');
        // The home page's own code, by the name it got in this build. Nobody else needs it this early.
        var code = '__HOME__';
        if (code) ahead('modulepreload', { href: code });
      }
    } else {
      // Whoever was never here is shown the way in. Its file would else be asked for when all the others have come.
      var way = '__AUTH__';
      if (way) ahead('modulepreload', { href: way });
    }
  } catch { /* the app asks by itself */ }
})();
