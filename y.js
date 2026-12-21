/* YOPT loader for Lampa, for devices that cannot open github.io:
     https://cdn.jsdelivr.net/gh/insigmo/yopt/y.js
   Loads the plugin from GitHub Pages (always the latest build); a device that
   rejects github.io fails at once and falls back to jsDelivr, whose copy can
   lag behind by up to 12 hours. */
(function () {
  var urls = ['https://insigmo.github.io/yopt/yopt.js', 'https://cdn.jsdelivr.net/gh/insigmo/yopt/dist/yopt.js'];
  function load(i) {
    if (i >= urls.length || window.YOPT) return;
    var s = document.createElement('script');
    s.src = urls[i];
    s.async = true;
    s.onerror = function () {
      load(i + 1);
    };
    (document.head || document.body || document.documentElement).appendChild(s);
  }
  load(0);
})();
