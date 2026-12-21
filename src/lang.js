// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Смотреть · YOPT', uk: 'Дивитися · YOPT', en: 'Watch · YOPT' },
  yopt_title: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_original: { ru: 'Оригинал', uk: 'Оригінал', en: 'Original' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_eps: { ru: 'сер.', uk: 'сер.', en: 'ep.' },
  yopt_searching: { ru: 'Ищу в источниках…', uk: 'Шукаю в джерелах…', en: 'Searching the sources…' },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_retry: { ru: 'Искать снова', uk: 'Шукати знову', en: 'Search again' },
  yopt_searched: { ru: 'Искал', uk: 'Шукав', en: 'Searched' },
  yopt_error: { ru: 'Ошибка', uk: 'Помилка', en: 'Error' },
  yopt_no_link: { ru: 'Источник не дал ссылку', uk: 'Джерело не дало посилання', en: 'The source gave no link' },
  yopt_no_sources: {
    ru: 'Нет включённых источников. Настройки → YOPT: укажите Jellyfin/Emby, свой резолвер или скрипт источника.',
    uk: 'Немає увімкнених джерел. Налаштування → YOPT: вкажіть Jellyfin/Emby, свій резолвер або скрипт джерела.',
    en: 'No source is on. Settings → YOPT: set Jellyfin/Emby, your resolver or a source script.'
  },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_scripts: { ru: 'Скрипты источников', uk: 'Скрипти джерел', en: 'Source scripts' },
  yopt_scripts_descr: {
    ru: 'Адреса .js-файлов с источниками, через запятую. Подключаются после перезапуска Lampa.',
    uk: 'Адреси .js-файлів із джерелами, через кому. Підключаються після перезапуску Lampa.',
    en: 'Addresses of .js source files, comma-separated. Loaded after Lampa restarts.'
  },
  yopt_source_on: { ru: 'Включён', uk: 'Увімкнено', en: 'On' },
  yopt_jf_descr: {
    ru: 'Ваша медиатека. Звуковые дорожки файла становятся озвучками.',
    uk: 'Ваша медіатека. Звукові доріжки файлу стають озвученнями.',
    en: 'Your media library. Audio tracks of a file become voices.'
  },
  yopt_jf_url: { ru: 'Адрес сервера', uk: 'Адреса сервера', en: 'Server URL' },
  yopt_jf_key: { ru: 'API-ключ', uk: 'API-ключ', en: 'API key' },
  yopt_jf_key_descr: {
    ru: 'Панель управления → API-ключи → +',
    uk: 'Панель керування → API-ключі → +',
    en: 'Dashboard → API Keys → +'
  },
  yopt_res_descr: {
    ru: 'Свой сервис, который отвечает списком озвучек и ссылок в JSON (например, server/ из репозитория).',
    uk: 'Власний сервіс, що відповідає списком озвучень і посилань у JSON (наприклад, server/ з репозиторію).',
    en: 'Your own service that answers with voices and links as JSON (for example server/ in the repo).'
  },
  yopt_res_url: { ru: 'Адрес', uk: 'Адреса', en: 'URL' },
  yopt_res_key: { ru: 'Ключ', uk: 'Ключ', en: 'Key' },
  yopt_res_key_descr: {
    ru: 'Если на сервере задан YOPT_KEY',
    uk: 'Якщо на сервері задано YOPT_KEY',
    en: 'When the server has YOPT_KEY set'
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
