// Settings → YOPT: common options, the list of source scripts, then one
// block per provider (an on/off switch plus the fields the provider asks for).
var Settings = {
  ready: false,
  added: {},

  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '15000'), 10);
    return v > 0 ? v : 15000;
  },

  quality: function () {
    return String(Lampa.Storage.get('video_quality_default', '1080') || '1080');
  },

  key: function (p, field) {
    return 'yopt_' + p.id + '_' + field;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_scripts', type: 'input', values: '', placeholder: 'https://…/source.js', default: '' },
      field: { name: Lang.t('yopt_scripts'), description: Lang.t('yopt_scripts_descr') },
      onChange: function () {
        Providers.loadScripts();
      }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 8000: '8 s', 15000: '15 s', 30000: '30 s' },
        default: '15000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
    Settings.ready = true;
  },

  // Called for each provider as it registers, built in or loaded later.
  provider: function (p) {
    if (!Settings.ready || Settings.added[p.id]) return;
    Settings.added[p.id] = true;
    var text = function (s) {
      return s && STRINGS[s] ? Lang.t(s) : s || '';
    };

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: Settings.key(p, 'title'), type: 'title' },
      field: { name: p.name }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: Settings.key(p, 'on'), type: 'trigger', default: true },
      field: { name: Lang.t('yopt_source_on'), description: text(p.description) }
    });
    (p.settings || []).forEach(function (f) {
      Lampa.SettingsApi.addParam({
        component: 'yopt',
        param: {
          name: Settings.key(p, f.key),
          type: f.values ? 'select' : 'input',
          values: f.values || '',
          placeholder: f.placeholder || '',
          default: f['default'] === undefined ? '' : f['default']
        },
        field: { name: text(f.name || f.key), description: text(f.descr) }
      });
    });
  }
};
