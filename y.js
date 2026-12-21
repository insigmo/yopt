/* YOPT loader for Lampa, for devices that cannot open github.io:
     https://cdn.jsdelivr.net/gh/insigmo/yopt/y.js
   Loads the plugin from jsDelivr, then from GitHub Pages if that fails. */
(function () {
  var urls = ['https://cdn.jsdelivr.net/gh/insigmo/yopt/dist/yopt.js', 'https://insigmo.github.io/yopt/yopt.js'];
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
