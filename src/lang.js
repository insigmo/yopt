// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Торренты · YOPT', uk: 'Торренти · YOPT', en: 'Torrents · YOPT' },
  yopt_title: { ru: 'Торренты', uk: 'Торренти', en: 'Torrents' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_quality: { ru: 'Качество', uk: 'Якість', en: 'Quality' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_all: { ru: 'Все', uk: 'Усі', en: 'All' },
  yopt_releases: { ru: 'Раздачи', uk: 'Роздачі', en: 'Releases' },
  yopt_release: { ru: 'Раздача', uk: 'Роздача', en: 'Release' },
  yopt_back: { ru: '← к раздачам', uk: '← до роздач', en: '← back to releases' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_files: { ru: 'Файлы', uk: 'Файли', en: 'Files' },
  yopt_searching: { ru: 'Ищу раздачи…', uk: 'Шукаю роздачі…', en: 'Searching…' },
  yopt_connecting: {
    ru: 'Подключаюсь к раздаче…',
    uk: 'Підключаюся до роздачі…',
    en: 'Connecting to the torrent…'
  },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_no_video: { ru: 'В раздаче нет видео', uk: 'У роздачі немає відео', en: 'No video in this torrent' },
  yopt_no_parsers: {
    ru: 'Нет источника раздач. Подключите TorrServer, включите парсер в настройках Lampa или укажите Jackett/Prowlarr в Настройки → YOPT',
    uk: 'Немає джерела роздач. Підключіть TorrServer, увімкніть парсер у налаштуваннях Lampa або вкажіть Jackett/Prowlarr у Налаштування → YOPT',
    en: 'No torrent source. Connect TorrServer, enable the parser in Lampa settings or set Jackett/Prowlarr in Settings → YOPT'
  },
  yopt_no_ts: {
    ru: 'Не указан TorrServer. Настройки Lampa → TorrServer',
    uk: 'Не вказано TorrServer. Налаштування Lampa → TorrServer',
    en: 'TorrServer is not set. Lampa settings → TorrServer'
  },
  yopt_external: {
    ru: 'Открываю в торрент-приложении…',
    uk: 'Відкриваю в торрент-застосунку…',
    en: 'Opening in the torrent app…'
  },
  yopt_no_engine: {
    ru: 'Чтобы смотреть, нужен торрент-движок: приложение TorrServe или Ace Stream на этом Android, либо TorrServer в Настройки Lampa → TorrServer',
    uk: 'Щоб дивитися, потрібен торрент-рушій: застосунок TorrServe або Ace Stream на цьому Android, або TorrServer у Налаштування Lampa → TorrServer',
    en: 'Playback needs a torrent engine: the TorrServe or Ace Stream app on this Android, or TorrServer in Lampa settings → TorrServer'
  },
  yopt_ts_search_off: {
    ru: 'в TorrServer выключен поиск RuTor',
    uk: 'у TorrServer вимкнено пошук RuTor',
    en: 'RuTor search is off in TorrServer'
  },
  yopt_rutor_offer: {
    ru: 'Можно искать прямо через TorrServer: включите в нём поиск RuTor кнопкой ниже. TorrServer скачает базу раздач, она займёт около 500 МБ оперативной памяти на устройстве, где он стоит. Если памяти жалко, укажите Jackett: Настройки Lampa → Парсер.',
    uk: 'Можна шукати просто через TorrServer: увімкніть у ньому пошук RuTor кнопкою нижче. TorrServer завантажить базу роздач, вона займе близько 500 МБ оперативної пам’яті на пристрої, де він стоїть. Якщо пам’яті шкода, вкажіть Jackett: Налаштування Lampa → Парсер.',
    en: 'You can search right through TorrServer: turn on its RuTor search with the button below. TorrServer then downloads the release base, which takes about 500 MB of RAM on the device it runs on. To save memory, set Jackett instead: Lampa settings → Parser.'
  },
  yopt_rutor_enable: { ru: 'Включить поиск RuTor', uk: 'Увімкнути пошук RuTor', en: 'Turn on RuTor search' },
  yopt_rutor_enabled: {
    ru: 'Поиск RuTor включён. TorrServer загружает базу, ищу снова через 30 секунд…',
    uk: 'Пошук RuTor увімкнено. TorrServer завантажує базу, шукаю знову через 30 секунд…',
    en: 'RuTor search is on. TorrServer is loading the base; searching again in 30 seconds…'
  },
  yopt_retry: { ru: 'Искать снова', uk: 'Шукати знову', en: 'Search again' },
  yopt_ts_search: {
    ru: 'Искать через TorrServer (RuTor)',
    uk: 'Шукати через TorrServer (RuTor)',
    en: 'Search through TorrServer (RuTor)'
  },
  yopt_searched: { ru: 'Искал', uk: 'Шукав', en: 'Searched' },
  yopt_error: { ru: 'Ошибка', uk: 'Помилка', en: 'Error' },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_lampa_parser: {
    ru: 'Искать парсером Lampa',
    uk: 'Шукати парсером Lampa',
    en: 'Search with the Lampa parser'
  },
  yopt_lampa_parser_descr: {
    ru: 'Тот, что настроен в Настройки → Парсер',
    uk: 'Той, що налаштований у Налаштування → Парсер',
    en: 'The one set in Settings → Parser'
  },
  yopt_server_url: { ru: 'YOPT-сервер: адрес', uk: 'YOPT-сервер: адреса', en: 'YOPT server: URL' },
  yopt_server_url_descr: {
    ru: 'Свой сервер поиска (папка server в репозитории). Держит базу RuTor вместо приставки и опрашивает ваш Jackett. Видео через него не идёт.',
    uk: 'Власний сервер пошуку (тека server у репозиторії). Тримає базу RuTor замість приставки й опитує ваш Jackett. Відео через нього не йде.',
    en: 'Your own search server (server folder in the repo). Holds the RuTor base instead of the TV box and asks your Jackett. Video does not pass through it.'
  },
  yopt_server_key: { ru: 'YOPT-сервер: ключ', uk: 'YOPT-сервер: ключ', en: 'YOPT server: key' },
  yopt_jackett_url: { ru: 'Jackett: адрес', uk: 'Jackett: адреса', en: 'Jackett: URL' },
  yopt_jackett_key: { ru: 'Jackett: API-ключ', uk: 'Jackett: API-ключ', en: 'Jackett: API key' },
  yopt_prowlarr_url: { ru: 'Prowlarr: адрес', uk: 'Prowlarr: адреса', en: 'Prowlarr: URL' },
  yopt_prowlarr_key: { ru: 'Prowlarr: API-ключ', uk: 'Prowlarr: API-ключ', en: 'Prowlarr: API key' },
  yopt_ts_url: { ru: 'TorrServer: свой адрес', uk: 'TorrServer: своя адреса', en: 'TorrServer: own URL' },
  yopt_ts_url_descr: {
    ru: 'Пусто — берётся из настроек Lampa',
    uk: 'Порожньо — береться з налаштувань Lampa',
    en: 'Empty: taken from Lampa settings'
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
