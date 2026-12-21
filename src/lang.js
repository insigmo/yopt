// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
  yopt_title: { ru: 'Онлайн', uk: 'Онлайн', en: 'Online' },
  yopt_source: { ru: 'Источник', uk: 'Джерело', en: 'Source' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_episode: { ru: 'Серия', uk: 'Серія', en: 'Episode' },
  yopt_play: { ru: 'Смотреть', uk: 'Дивитися', en: 'Play' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_searching: { ru: 'Ищу в источниках…', uk: 'Шукаю в джерелах…', en: 'Searching sources…' },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_no_sources: {
    ru: 'Нет включённых источников. Настройки → YOPT',
    uk: 'Немає увімкнених джерел. Налаштування → YOPT',
    en: 'No sources enabled. Settings → YOPT'
  },
  yopt_error: { ru: 'Ошибка источника', uk: 'Помилка джерела', en: 'Source error' },
  yopt_loading: { ru: 'Загрузка…', uk: 'Завантаження…', en: 'Loading…' },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_jf_url: { ru: 'Jellyfin: адрес сервера', uk: 'Jellyfin: адреса сервера', en: 'Jellyfin: server URL' },
  yopt_jf_url_descr: {
    ru: 'Например https://jf.example.com. Нужен открытый CORS для браузера, Tizen и webOS',
    uk: 'Наприклад https://jf.example.com. Потрібен відкритий CORS для браузера, Tizen і webOS',
    en: 'E.g. https://jf.example.com. Browser, Tizen and webOS need CORS enabled'
  },
  yopt_jf_token: { ru: 'Jellyfin: токен', uk: 'Jellyfin: токен', en: 'Jellyfin: token' },
  yopt_jf_token_descr: {
    ru: 'Токен отдельного пользователя без прав администратора',
    uk: 'Токен окремого користувача без прав адміністратора',
    en: 'Token of a dedicated non-admin user'
  }
};

var Lang = {
  init: function () {
    Lampa.Lang.add(STRINGS);
  },
  t: function (key) {
    return Lampa.Lang.translate(key);
  }
};
