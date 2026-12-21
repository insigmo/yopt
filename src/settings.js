var Settings = {
  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '8000'), 10);
    return v > 0 ? v : 8000;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;

    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_jf_url', type: 'input', values: '', placeholder: 'https://', default: '' },
      field: { name: Lang.t('yopt_jf_url'), description: Lang.t('yopt_jf_url_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_jf_token', type: 'input', values: '', placeholder: '', default: '' },
      field: { name: Lang.t('yopt_jf_token'), description: Lang.t('yopt_jf_token_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 4000: '4 s', 8000: '8 s', 15000: '15 s' },
        default: '8000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
  }
};
