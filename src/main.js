var VERSION = '0.5.0';

var ICON =
  '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="24" height="24">' +
  '<rect x="2" y="4" width="20" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/>' +
  '<path d="M10 8.5v5l4.5-2.5z" fill="currentColor"/>' +
  '<path d="M8 21h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function addButton(e) {
  var movie = e.data && e.data.movie;
  if (!movie || !e.object || !e.object.activity) return;
  var render = e.object.activity.render();
  if (render.find('.yopt--button').length) return;

  var btn = $('<div class="full-start__button selector yopt--button">' + ICON + '<span></span></div>');
  btn.find('span').text(Lang.t('yopt_watch'));
  btn.on('hover:enter', function () {
    Lampa.Activity.push({
      url: '',
      title: Lang.t('yopt_title') + ' · ' + (movie.title || movie.name || ''),
      component: 'yopt',
      movie: movie,
      page: 1
    });
  });

  var anchor = render.find('.view--torrent');
  if (anchor.length) anchor.first().before(btn);
  else render.find('.full-start-new__buttons, .full-start__buttons').first().prepend(btn);
}

function start() {
  if (window.yopt_started) return;
  window.yopt_started = true;

  Lang.init();
  Settings.init();
  Sources.register(new YoptServer());
  Sources.register(new TorrServerSearch());
  Sources.register(new LampaParser());
  Sources.register(new Jackett());
  Sources.register(new Prowlarr());
  Lampa.Component.add('yopt', Component);
  Lampa.Manifest.plugins = {
    type: 'video',
    version: VERSION,
    name: 'YOPT',
    description: 'Torrents as tiles: voice, quality, season, episode. Plays through TorrServer',
    component: 'yopt'
  };
  Lampa.Listener.follow('full', function (e) {
    if (e.type === 'complite') addButton(e);
  });
}

window.YOPT = {
  version: VERSION,
  start: start,
  Sources: Sources,
  Util: Util,
  Prefs: Prefs,
  Release: Release,
  Files: Files,
  Torrents: Torrents,
  TS: TS,
  Component: Component
};

if (window.Lampa) {
  if (window.appready) start();
  else
    Lampa.Listener.follow('app', function (e) {
      if (e.type === 'ready') start();
    });
}
