var Settings = {
  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '10000'), 10);
    return v > 0 ? v : 10000;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;

    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    function input(name, placeholder, descr) {
      Lampa.SettingsApi.addParam({
        component: 'yopt',
        param: { name: name, type: 'input', values: '', placeholder: placeholder, default: '' },
        field: { name: Lang.t(name), description: descr ? Lang.t(descr) : '' }
      });
    }

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_lampa_parser', type: 'trigger', default: true },
      field: { name: Lang.t('yopt_lampa_parser'), description: Lang.t('yopt_lampa_parser_descr') }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_ts_search', type: 'trigger', default: true },
      field: { name: Lang.t('yopt_ts_search') }
    });
    input('yopt_server_url', 'http://192.168.1.10:9118', 'yopt_server_url_descr');
    input('yopt_server_key', '');
    input('yopt_jackett_url', 'http://192.168.1.10:9117');
    input('yopt_jackett_key', '');
    input('yopt_prowlarr_url', 'http://192.168.1.10:9696');
    input('yopt_prowlarr_key', '');
    input('yopt_ts_url', 'http://127.0.0.1:8090', 'yopt_ts_url_descr');

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 5000: '5 s', 10000: '10 s', 20000: '20 s' },
        default: '10000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
  }
};
