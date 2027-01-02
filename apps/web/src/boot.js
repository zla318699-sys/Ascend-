/* Applies the saved room before the first paint, so the page never flashes another theme. */
(function () {
  var root = document.documentElement;
  var ahead = function (rel, more) { document.head.append(Object.assign(document.createElement('link'), { rel: rel }, more)); };
  var each = function (files, then) { files.split(' ').forEach(function (href) { if (href[0] === '/') then(href); }); };
  var code = function (files) { each(files, function (href) { if (/css$/.test(href)) ahead('preload', { as: 'style', crossOrigin: '', href: href }); else ahead('modulepreload', { href: href }); }); };
  var letters = function (files) { each(files, function (href) { ahead('preload', { as: 'font', type: 'font/woff2', crossOrigin: '', href: href }); }); };
  var here = null;
  // The letters of the great word behind a page are not here yet. The app says when they are.
  root.dataset.bare = '';
  try {
    here = localStorage.getItem('ascend.here');
    var look = JSON.parse(localStorage.getItem('ascend.look.v1') || '{}');
    var dark = look.mode === 'dark' || (look.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    if (/^[a-z-]{3,20}$/.test(look.theme || '')) root.dataset.theme = look.theme;
    if (/^[a-z]{3,12}$/.test(look.style || '')) root.dataset.style = look.style;
    root.dataset.mode = dark ? 'dark' : 'light';
    if (look.motion === 'none') root.dataset.motion = 'none';
    if (look.locale === 'en') { root.lang = 'en'; root.dir = 'ltr'; }
    // The shadow on the wall lies over the whole window. Four kilobytes now, before the code, and it is there with the first word.
    // Today has a photograph instead.
    if (root.dataset.style === 'botanical' && look.quiet !== true && !(here && location.pathname === '/')) ahead('preload', { as: 'image', type: 'image/avif', fetchPriority: 'high', href: '/objects/leaves.avif' });
    // A visitor reads the welcome while the app's code is on its way: it is in the page itself. Only in the language and
    // the style that the page is written in.
    if (!here && /^\/(signin)?$/.test(location.pathname) && root.lang === 'ar' && root.dataset.style === 'botanical') {
      root.dataset.first = '';
      var seed = '/objects/' + root.dataset.theme + '/seed';
      // The same file that the app will choose for this screen.
      seed += (matchMedia('(min-width: 64rem)').matches || devicePixelRatio > 2.64 ? '' : '-s') + '.avif?v=__MARK__';
      root.style.setProperty('--first', 'url("' + seed + '")');
      ahead('preload', { as: 'image', type: 'image/avif', fetchPriority: 'low', href: seed });
    }
  } catch { /* storage can be blocked; defaults are fine */ }

  // Who is here, what is on today, and the lesson that is open, are asked for while the app's code is still on its way.
  try {
    var early = window.__early = {};
    var ask = function (path) {
      var url = '/api/v1' + path;
      early[url] = fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      early[url].catch(function () { /* the app asks again and explains */ });
    };
    ask('/auth/me');
    if (here) {
      var lesson = /^\/study\/session\/([\w-]{36})$/.exec(location.pathname);
      // A lesson is read in letters of its own. Coming after its words, they would set every line again.
      if (lesson) letters('__READING__');
      // The world of a subject, on a device that has opened the lock (app/lock.ts). It has a heading font of its own.
      var road = location.pathname === '/' && localStorage.getItem('ascend.road') === 'open';
      // Someone who was here before has the fonts on the device. Asked for now, they are there for the first word.
      letters(road ? '__WORLD__' : '__FONTS__');
      if (location.pathname === '/') {
        ask('/home');
        // The home page's own code and the navigation around it, by the names they got in this build.
        var book = !road && root.dataset.style === 'botanical';
        code(road ? '__ROAD__' : book ? '__HOME__' : '__TILES__');
        if (road) {
          // What the road is made of, for the subject that it showed last. The page asks for the same: features/road/data.ts, review/turn.ts, last.ts and world.ts.
          ask('/reviews/queue?horizon_days=2&limit=200');
          var of = localStorage.getItem('ascend.road.of') || '', place = localStorage.getItem('ascend.road.in') || '', drawn;
          if (/^[\w-]{36}$/.test(of)) ask('/subjects/' + of + '/lessons');
          if (!/^[a-z]{3,12}$/.test(place)) place = 'switching';
          drawn = place === 'switching' ? 'webp' : 'avif';
          ahead('preload', { as: 'image', type: 'image/' + drawn, fetchPriority: 'low', href: '/worlds/' + place + '/' + (matchMedia('(min-width: 600px)').matches ? 'computer' : 'phone') + '.' + drawn + '?v=__MARK__' });
        }
        // The window at which the day begins, after the code that says the words. The page itself asks for the same file: features/today/sunlit.tsx.
        if (book) ahead('preload', { as: 'image', type: 'image/avif', fetchPriority: 'low', href: '/objects/today/' + root.dataset.theme + (matchMedia('(min-width: 43.25rem)').matches ? '-wide' : '-tall') + (root.dataset.mode === 'dark' ? '-night' : '') + '.avif?v=__MARK__' });
      }
      if (lesson) { ask('/study-sessions/' + lesson[1]); code('__LESSON__'); }
    } else {
      // Whoever was never here is shown the way in. Its files would else be asked for when all the others have come.
      code('__AUTH__');
    }
  } catch { /* the app asks by itself */ }
})();
