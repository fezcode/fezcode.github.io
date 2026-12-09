/**
 * storiesApp.js: "From Serfs and Frauds", the story section, as one
 * framework-free module. No React, no dependencies, no globals.
 *
 *   import { mountStories } from './storiesApp';
 *   import './stories.css';
 *   const app = mountStories(container, options);   // -> controller
 *   app.destroy();
 *
 * The module builds its own DOM inside `container` (one root, class "snf2"),
 * scopes every query to it, registers every listener/timer/frame through one
 * registry and removes them all in destroy(). mount -> destroy -> mount is
 * safe (React StrictMode). The container must be positioned and sized by the
 * host; it is designed for a fixed, full-viewport box.
 *
 * ── options ────────────────────────────────────────────────────────────
 *   data        required. Normalised stories data, see "data shape" below
 *               (storiesData.js -> normaliseStories builds it from PIML).
 *   loadText    required. (bookId, episodeId, language) => Promise<string>
 *               resolving to the episode's markdown. Called lazily, cached
 *               per language; a rejection shows the error page with a retry.
 *   route       initial location (default { name: 'wall' }), see "routes".
 *   onRoute     (route, { replace, back, title }) => void. Called whenever
 *               the USER navigates. Never called for setRoute().
 *   assetBase   URL prefix for painted plates, e.g. '/stories/meta-items/'.
 *   language    'en' | 'tr'. Omit to use the remembered choice (default en).
 *   onLanguage  (language) => void. The language switch is shown only when
 *               this is provided; the host is expected to answer with
 *               controller.setData(dataInThatLanguage).
 *   theme       'swiss' | 'eink'. Omit to use the remembered choice.
 *   onTheme     (theme) => void.
 *   onExit      () => void. Shows a control that leaves the section (and
 *               makes Back on the home screen leave). Omit to hide it.
 *   exitLabel   text for that control (default "Exit" / "Çıkış").
 *
 * ── controller ─────────────────────────────────────────────────────────
 *   setRoute(route)        go to a location (browser back/forward, links)
 *   setData(data)          swap the data, keeping location and position
 *   setTheme(theme)        'swiss' | 'eink', live
 *   setLanguage(language)  'en' | 'tr', live (chrome text; pair with setData)
 *   destroy()              remove DOM, listeners, timers, frames
 *   __test                 internals for smoke tests, not a public API
 *
 * ── routes ─────────────────────────────────────────────────────────────
 *   { name: 'wall' }                                   home (wall / Library)
 *   { name: 'volume', bookId }
 *   { name: 'story', bookId, episodeId }
 *   { name: 'characters' | 'places' | 'items', filter?: { bookId?, category?, q? } }
 *   { name: 'timeline', filter?: { bookId? } }
 *   { name: 'authors' }
 *   { name: 'entry', kind: 'character' | 'place' | 'item', id }
 *
 * ── data shape (options.data) ──────────────────────────────────────────
 *   {
 *     books: [{
 *       id,                 // bookId, number or string
 *       title,              // "Volume I: The Streets of Thornus"
 *       name,               // "The Streets of Thornus" (derived if missing)
 *       bg, fg,             // poster colours (optional; built-in palette)
 *       episodes: [{
 *         id,               // episode id, unique within the book
 *         title, author,    // strings
 *         date,             // "YYYY-MM-DD"
 *         words?,           // word count. Optional: see below
 *         firstLine?        // opening sentence, plain text, for the intro
 *       }]
 *     }],
 *     characters: [{ id, name, role, bookId, description, status }],
 *     places:     [{ id, name, type, category, bookId, description, status }],
 *     items:      [{ id, name, type, bookId, description, owner, plate? }],
 *                 // plate = image filename, resolved as assetBase + plate
 *     timeline:   [{ title, span, description,
 *                    events: [{ year, title, description, bookId }] }],
 *     authors:    [{ name, alias }]
 *   }
 *   `id` of an entry is a stable slug used in { name: 'entry' } routes.
 *   `bookId` may be null (entry not tied to a volume).
 *
 *   Word counts are optional. With them the app shows words/minutes and
 *   draws story bars by length. Without them it hides those figures, draws
 *   the bars at one length (progress only), and learns each count when a
 *   story's text is loaded (remembered in localStorage).
 *   The intro trailer uses episodes[0].firstLine of each volume; volumes
 *   without one are skipped, and with none the intro does not play.
 *
 * ── storage ────────────────────────────────────────────────────────────
 *   localStorage (guarded), keys: snf2.prefs, snf2.pos, snf2.seen,
 *   snf2.theme, snf2.lang, snf2.words, snf2.hints
 */

const ROM = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];
const TINT = [
  ['#1B3CF2', '#F4EEDD'],
  ['#E8281F', '#FFD6DC'],
  ['#F1FF3A', '#4A1FE0'],
  ['#FFC21A', '#121212'],
  ['#FF5B1F', '#0C2A2C'],
  ['#FF4A93', '#3A0417'],
  ['#A8DCFF', '#0B1E6E'],
];
const WPM = 230;
const FULL_REFRESH_EVERY = 6; /* e-ink: a full flash on every Nth page turn */
const BRAND = 'From Serfs and Frauds';

/* ───────────────────────── words ───────────────────────── */
const STR = {
  en: {
    mon: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
    volume: 'Volume',
    vol: 'Vol.',
    volumes: 'volumes',
    stories: 'stories',
    words: 'words',
    minutes: 'minutes',
    min: 'min',
    read: 'read',
    readDone: 'Read',
    pctRead: '{0}% read',
    isNew: 'New',
    index: 'Index',
    characters: 'Characters',
    places: 'Places',
    items: 'Items',
    timeline: 'Timeline',
    authors: 'Authors',
    character: 'Character',
    place: 'Place',
    item: 'Item',
    'a.home': 'Home',
    'a.back': 'Back',
    'a.exit': 'Leave the stories',
    exit: 'Exit',
    'a.open': 'Open {0}',
    'a.wall': 'The poster wall',
    'a.scrub': 'Scrub through the posters',
    'a.contents': 'Volume contents',
    'a.reader': 'Reader',
    'a.page': 'Page',
    'a.pageOf': 'Page {0} of {1}',
    'a.settings': 'Reading settings',
    'a.smaller': 'Smaller text',
    'a.larger': 'Larger text',
    'a.prevStory': 'Previous story',
    'a.prevPage': 'Previous page',
    'a.nextPage': 'Next page',
    'a.nextStory': 'Next story',
    'a.plate': 'Painted plate',
    'a.closePlate': 'Close plate',
    'a.theme': 'Theme',
    'a.language': 'Language',
    'a.intro': 'Intro: first lines',
    'a.menu': 'Reading menu',
    contents: 'Contents',
    replay: 'Replay intro',
    'a.replay': 'Replay the intro',
    skip: 'Skip',
    play: 'Play',
    pause: 'Pause',
    'in.kicker': 'A trailer made of text',
    'in.t1': 'First',
    'in.t2': 'Lines',
    'in.strap':
      '{0} stories from the city of Thornus. Every one begins with a single sentence. Here are {1}, a word at a time.',
    'in.cue': 'Scroll slowly, or press play',
    'in.first': 'The first line of',
    'in.keep': 'Keep reading',
    'in.end': 'End of trailer',
    'in.wall': 'Wall',
    'in.close': '{0} volumes. {1} stories. One city. Pick a poster.',
    'in.or': 'Keep scrolling, or',
    'in.open': 'Open the wall',
    'in.sub': 'Twelve posters. Their type follows your finger.',
    'in.enter': 'Enter',
    'w.hint': 'Drag across the type · tap to peel',
    'w.anth': 'An anthology',
    'w.city': '{0} volumes · the city of Thornus',
    'w.t1': 'From Serfs',
    'w.t2': 'and Frauds',
    'w.lead':
      '<b>{0} short stories in {1} volumes</b>, all set in the invented city of Thornus. Pick a poster, drag across its type, tap to peel it open.',
    'w.cont': 'Continue reading',
    'w.next': 'Up next',
    'w.read': 'Read: {0} volumes',
    'w.explore': 'Explore: the world',
    'w.display': 'Display',
    'w.below': 'The wall is below',
    'w.welcome': 'Welcome',
    'w.start': 'Start here',
    'w.poster': 'Poster: {0}. Activate to open.',
    'w.tap': 'Tap to<br>peel',
    'w.who': 'Who',
    'w.where': 'Where',
    'w.what': 'What',
    'w.when': 'When',
    'w.bywhom': 'By whom',
    'w.dossiers': '{0} dossiers<br>by volume',
    'w.placesN': '{0} places<br>by volume',
    'w.objects': '{0} objects<br>{1} plates',
    'w.eras': '{0} eras<br>{1} events',
    'w.auth': '{0} authors<br>{1} stories',
    'w.nStories': '{0} stories',
    'w.nWords': '{0} words',
    'p.streets': 'The Streets|of Thornus',
    'p.pre2': 'The cost of',
    'p.sin': 'Sin Sin Sin',
    'p.arc': 'Arc',
    'p.note3': 'A plague, a protocol and a mountain that thinks',
    'p.res': 'RESISTANCE',
    'p.info4': 'The<br>Resistance<br>Vol. IV',
    'p.rag': 'The Black|Ragnarok',
    'p.deaths': 'First death|Second death|Third death|Fourth death',
    'p.fifth': 'Fifth|Death',
    'p.elegy': 'ELEGY',
    'p.note7': 'The last words. {0} stories.',
    'p.note8': 'Detectives, doctors, sultans and one cat',
    'p.note9': '{0} places.<br>Red ones are gone.',
    'p.note10': '{0} objects<br>{1} painted plates',
    'p.note11': 'Years after the war',
    'p.pre12': 'Written by',
    'p.note12': '{0} hands,<br>one city',
    'v.of': 'Volume {0} of {1}',
    'v.note':
      'Bar length is word count; the longest story in the anthology spans the full column. <b>Red</b> is how far you have read.',
    'v.note0':
      'Each bar fills as you read: <b>red</b> is how far you have got.',
    'v.noteE':
      'Bar length is word count. The solid part is how far you have read.',
    'v.noteE0': 'Each bar fills as you read.',
    'v.in': 'In this volume',
    'v.events': 'Timeline events',
    'v.next': 'Next volume · {0} stories',
    'v.prev': 'Previous volume',
    'v.unread': 'Unread',
    'r.storyOf': 'Story {0} of {1} in this volume',
    'r.author': 'Author',
    'r.published': 'Published',
    'r.length': 'Length',
    'r.time': 'Reading time',
    'r.turn': 'Turn the page',
    'r.end': 'End',
    'r.by': '“{0}” by {1}. Story {2} of {3}.',
    'r.next': 'Next',
    'r.prev': 'Previous',
    'r.done': 'done',
    'r.lt1': '< 1 min',
    'r.left': '{0} min left',
    'r.loc': 'Loc {0} of {1}',
    'r.loadH': 'One|moment',
    'r.loadP': 'Fetching “{0}”. The page will fill in by itself.',
    'r.loading': 'Loading',
    'r.failH': 'No|signal',
    'r.failP':
      '“{0}” could not be loaded. Check your connection and try again.',
    'r.retry': 'Try again',
    'r.retrySub': 'Reload this story',
    's.size': 'Size',
    's.body': 'Body',
    's.grot': 'Grotesque',
    's.serif': 'Serif',
    's.sans': 'Sans',
    's.font': 'Font',
    's.space': 'Spacing',
    's.tight': 'Tight',
    's.normal': 'Normal',
    's.wide': 'Wide',
    's.mode': 'Mode',
    's.light': 'Light',
    's.dark': 'Dark',
    's.theme': 'Theme',
    's.story': 'Story',
    's.prev': 'Prev',
    's.next': 'Next',
    's.lang': 'Language',
    'z.menu': 'Menu',
    'z.menuS': 'Tap the top for settings',
    'z.prev': 'Back',
    'z.prevS': 'Previous page',
    'z.next': 'Forward',
    'z.nextS': 'Tap or swipe for the next page',
    'l.entries': '{0} entries · tap one for its dossier',
    'l.search': 'Search {0}',
    'l.hint.ch': 'name, role or word',
    'l.hint.pl': 'name, type or word',
    'l.hint.it': 'name, owner or word',
    'l.all': 'All',
    'l.count': '{0} of {1} {2}',
    'l.none': 'Nothing matches that.',
    'l.clear': 'Clear filters',
    'l.byVol': 'Filter by volume',
    'l.byCat': 'Filter by category',
    'l.plate': 'Painted plate: {0}',
    'd.dossier': '{0} dossier',
    'd.of': '{0} of {1}',
    'd.view': 'View the painted plate full screen',
    'd.enlarge': 'Enlarge',
    'd.role': 'Role',
    'd.status': 'Status',
    'd.type': 'Type',
    'd.category': 'Category',
    'd.plate': 'Plate',
    'd.painted': 'Painted',
    'd.noplate': 'None yet',
    'd.owner': 'Owner',
    'd.in.ch': 'Appears in',
    'd.in.pl': 'Found in',
    'd.in.it': 'From',
    'd.conn': 'Connected',
    'd.next': 'Next {0}',
    't.sub': '{0} eras · {1} events<br>A.W. = After the War',
    't.big': 'Sixty|years',
    't.jump': 'Jump to an era',
    't.era': 'Era {0} of {1}',
    't.events': '{0} events',
    'au.sub': '{0} hands · {1} stories',
    'au.big': 'Written|by',
    'au.n': 'Author {0} of {1}',
    'au.as': 'writes as {0}',
    'au.none': 'No stories under this name in the current volumes.',
    'lib.title': 'Library',
    'lib.sum': '{0} volumes · {1} stories',
    'lib.pct': '{0}% read',
    'lib.vols': 'Volumes',
    'lib.world': 'The world',
    'lib.device': 'Device',
    'lib.dossiers': 'Dossiers by volume',
    'lib.atlas': 'The atlas of Thornus',
    'lib.objects': 'Objects and painted plates',
    'lib.years': 'Sixty years in five eras',
    'lib.hands': 'Who wrote what',
    'lib.colo': 'From Serfs and Frauds · an anthology from the city of Thornus',
    'lib.start': 'Start reading',
    'lib.page': 'Page {0} of {1}',
    'th.swiss': 'Swiss',
    'th.eink': 'E-ink',
    'fb.title': 'Something went wrong. The stories are listed below.',
  },
  tr: {
    mon: 'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara',
    volume: 'Cilt',
    vol: 'Cilt',
    volumes: 'cilt',
    stories: 'öykü',
    words: 'kelime',
    minutes: 'dakika',
    min: 'dk',
    read: 'okundu',
    readDone: 'Okundu',
    pctRead: '%{0} okundu',
    isNew: 'Yeni',
    index: 'Dizin',
    characters: 'Karakterler',
    places: 'Mekânlar',
    items: 'Eşyalar',
    timeline: 'Zaman Çizgisi',
    authors: 'Yazarlar',
    character: 'Karakter',
    place: 'Mekân',
    item: 'Eşya',
    'a.home': 'Ana sayfa',
    'a.back': 'Geri',
    'a.exit': 'Öykülerden çık',
    exit: 'Çıkış',
    'a.open': '{0} sayfasını aç',
    'a.wall': 'Afiş duvarı',
    'a.scrub': 'Afişler arasında gez',
    'a.contents': 'Cilt içeriği',
    'a.reader': 'Okuyucu',
    'a.page': 'Sayfa',
    'a.pageOf': 'Sayfa {0} / {1}',
    'a.settings': 'Okuma ayarları',
    'a.smaller': 'Yazıyı küçült',
    'a.larger': 'Yazıyı büyüt',
    'a.prevStory': 'Önceki öykü',
    'a.prevPage': 'Önceki sayfa',
    'a.nextPage': 'Sonraki sayfa',
    'a.nextStory': 'Sonraki öykü',
    'a.plate': 'Boyalı levha',
    'a.closePlate': 'Levhayı kapat',
    'a.theme': 'Tema',
    'a.language': 'Dil',
    'a.intro': 'Giriş: ilk cümleler',
    'a.menu': 'Okuma menüsü',
    contents: 'İçindekiler',
    replay: 'Girişi oynat',
    'a.replay': 'Girişi yeniden oynat',
    skip: 'Geç',
    play: 'Oynat',
    pause: 'Durdur',
    'in.kicker': 'Metinden yapılmış bir fragman',
    'in.t1': 'İlk',
    'in.t2': 'Cümleler',
    'in.strap':
      'Thornus şehrinden {0} öykü. Her biri tek bir cümleyle başlar. İşte {1} tanesi, kelime kelime.',
    'in.cue': 'Yavaşça kaydır ya da oynat',
    'in.first': 'Şu öykünün ilk cümlesi',
    'in.keep': 'Okumaya devam et',
    'in.end': 'Fragmanın sonu',
    'in.wall': 'Duvar',
    'in.close': '{0} cilt. {1} öykü. Tek şehir. Bir afiş seç.',
    'in.or': 'Kaydırmaya devam et ya da',
    'in.open': 'Duvarı aç',
    'in.sub': 'On iki afiş. Yazıları parmağını izler.',
    'in.enter': 'Gir',
    'w.hint': 'Yazının üstünde sürükle · açmak için dokun',
    'w.anth': 'Bir antoloji',
    'w.city': '{0} cilt · Thornus şehri',
    'w.t1': 'From Serfs',
    'w.t2': 'and Frauds',
    'w.lead':
      '<b>{1} ciltte {0} kısa öykü</b>, hepsi hayalî Thornus şehrinde geçiyor. Bir afiş seç, yazısının üstünde parmağını sürükle, açmak için dokun.',
    'w.cont': 'Okumaya devam et',
    'w.next': 'Sıradaki',
    'w.read': 'Oku: {0} cilt',
    'w.explore': 'Keşfet: dünya',
    'w.display': 'Görünüm',
    'w.below': 'Duvar aşağıda',
    'w.welcome': 'Hoş geldin',
    'w.start': 'Buradan başla',
    'w.poster': 'Afiş: {0}. Açmak için etkinleştir.',
    'w.tap': 'Açmak için<br>dokun',
    'w.who': 'Kim',
    'w.where': 'Nerede',
    'w.what': 'Ne',
    'w.when': 'Ne zaman',
    'w.bywhom': 'Kimden',
    'w.dossiers': '{0} dosya<br>cilde göre',
    'w.placesN': '{0} mekân<br>cilde göre',
    'w.objects': '{0} nesne<br>{1} levha',
    'w.eras': '{0} çağ<br>{1} olay',
    'w.auth': '{0} yazar<br>{1} öykü',
    'w.nStories': '{0} öykü',
    'w.nWords': '{0} kelime',
    'p.streets': 'Thornus|Sokakları',
    'p.pre2': 'Bedeli ağır',
    'p.sin': 'Günah Günah',
    'p.arc': 'Arkı',
    'p.note3': 'Bir salgın, bir protokol ve düşünen bir dağ',
    'p.res': 'DİRENİŞ',
    'p.info4': 'Direniş<br>Cilt IV',
    'p.rag': 'Kara|Ragnarok',
    'p.deaths': 'Birinci ölüm|İkinci ölüm|Üçüncü ölüm|Dördüncü ölüm',
    'p.fifth': 'Beşinci|Ölüm',
    'p.elegy': 'AĞIT',
    'p.note7': 'Son sözler. {0} öykü.',
    'p.note8': 'Dedektifler, doktorlar, sultanlar ve bir kedi',
    'p.note9': '{0} mekân.<br>Kırmızılar artık yok.',
    'p.note10': '{0} nesne<br>{1} boyalı levha',
    'p.note11': 'Savaştan sonraki yıllar',
    'p.pre12': 'Yazanlar',
    'p.note12': '{0} el,<br>tek şehir',
    'v.of': 'Cilt {0} / {1}',
    'v.note':
      'Çubuğun uzunluğu kelime sayısıdır; antolojinin en uzun öyküsü tüm sütunu kaplar. <b>Kırmızı</b>, ne kadar okuduğunu gösterir.',
    'v.note0':
      'Her çubuk okudukça dolar: <b>kırmızı</b>, ne kadar ilerlediğini gösterir.',
    'v.noteE':
      'Çubuğun uzunluğu kelime sayısıdır. Dolu kısım, ne kadar okuduğunu gösterir.',
    'v.noteE0': 'Her çubuk okudukça dolar.',
    'v.in': 'Bu ciltte',
    'v.events': 'Zaman çizgisi olayı',
    'v.next': 'Sonraki cilt · {0} öykü',
    'v.prev': 'Önceki cilt',
    'v.unread': 'Okunmadı',
    'r.storyOf': 'Bu ciltteki {1} öyküden {0}.',
    'r.author': 'Yazar',
    'r.published': 'Yayın',
    'r.length': 'Uzunluk',
    'r.time': 'Okuma süresi',
    'r.turn': 'Sayfayı çevir',
    'r.end': 'Son',
    'r.by': '“{0}”, {1}. Öykü {2} / {3}.',
    'r.next': 'Sonraki',
    'r.prev': 'Önceki',
    'r.done': 'bitti',
    'r.lt1': '< 1 dk',
    'r.left': '{0} dk kaldı',
    'r.loc': 'Konum {0} / {1}',
    'r.loadH': 'Bir|saniye',
    'r.loadP': '“{0}” getiriliyor. Sayfa kendiliğinden dolacak.',
    'r.loading': 'Yükleniyor',
    'r.failH': 'Sinyal|yok',
    'r.failP': '“{0}” yüklenemedi. Bağlantını kontrol edip yeniden dene.',
    'r.retry': 'Yeniden dene',
    'r.retrySub': 'Bu öyküyü yeniden yükle',
    's.size': 'Boyut',
    's.body': 'Metin',
    's.grot': 'Grotesk',
    's.serif': 'Serif',
    's.sans': 'Sans',
    's.font': 'Yazı tipi',
    's.space': 'Aralık',
    's.tight': 'Dar',
    's.normal': 'Normal',
    's.wide': 'Geniş',
    's.mode': 'Mod',
    's.light': 'Açık',
    's.dark': 'Koyu',
    's.theme': 'Tema',
    's.story': 'Öykü',
    's.prev': 'Önceki',
    's.next': 'Sonraki',
    's.lang': 'Dil',
    'z.menu': 'Menü',
    'z.menuS': 'Ayarlar için üste dokun',
    'z.prev': 'Geri',
    'z.prevS': 'Önceki sayfa',
    'z.next': 'İleri',
    'z.nextS': 'Sonraki sayfa için dokun ya da kaydır',
    'l.entries': '{0} kayıt · dosyası için birine dokun',
    'l.search': 'Ara: {0}',
    'l.hint.ch': 'ad, rol ya da kelime',
    'l.hint.pl': 'ad, tür ya da kelime',
    'l.hint.it': 'ad, sahip ya da kelime',
    'l.all': 'Tümü',
    'l.count': '{1} {2} içinden {0}',
    'l.none': 'Buna uyan bir şey yok.',
    'l.clear': 'Filtreleri temizle',
    'l.byVol': 'Cilde göre süz',
    'l.byCat': 'Kategoriye göre süz',
    'l.plate': 'Boyalı levha: {0}',
    'd.dossier': '{0} dosyası',
    'd.of': '{0} / {1}',
    'd.view': 'Boyalı levhayı tam ekran gör',
    'd.enlarge': 'Büyüt',
    'd.role': 'Rol',
    'd.status': 'Durum',
    'd.type': 'Tür',
    'd.category': 'Kategori',
    'd.plate': 'Levha',
    'd.painted': 'Boyalı',
    'd.noplate': 'Henüz yok',
    'd.owner': 'Sahibi',
    'd.in.ch': 'Göründüğü cilt',
    'd.in.pl': 'Bulunduğu cilt',
    'd.in.it': 'Geldiği cilt',
    'd.conn': 'Bağlantılı',
    'd.next': 'Sonraki {0}',
    't.sub': '{0} çağ · {1} olay<br>A.W. = Savaştan Sonra',
    't.big': 'Altmış|yıl',
    't.jump': 'Bir çağa atla',
    't.era': 'Çağ {0} / {1}',
    't.events': '{0} olay',
    'au.sub': '{0} el · {1} öykü',
    'au.big': 'Yazanlar|',
    'au.n': 'Yazar {0} / {1}',
    'au.as': '{0} adıyla yazıyor',
    'au.none': 'Mevcut ciltlerde bu adla öykü yok.',
    'lib.title': 'Kitaplık',
    'lib.sum': '{0} cilt · {1} öykü',
    'lib.pct': '%{0} okundu',
    'lib.vols': 'Ciltler',
    'lib.world': 'Dünya',
    'lib.device': 'Cihaz',
    'lib.dossiers': 'Cilde göre dosyalar',
    'lib.atlas': 'Thornus atlası',
    'lib.objects': 'Nesneler ve boyalı levhalar',
    'lib.years': 'Beş çağda altmış yıl',
    'lib.hands': 'Kim ne yazdı',
    'lib.colo': 'From Serfs and Frauds · Thornus şehrinden bir antoloji',
    'lib.start': 'Okumaya başla',
    'lib.page': 'Sayfa {0} / {1}',
    'th.swiss': 'İsviçre',
    'th.eink': 'E-mürekkep',
    'fb.title': 'Bir şeyler ters gitti. Öyküler aşağıda listelendi.',
  },
};

/* ───────────────────────── icons (inline SVG, never a font glyph) ───────────────────────── */
const ICONS = {
  play: ['f', '<path d="M6 3.5l14 8.5-14 8.5z"/>'],
  pause: ['f', '<path d="M5 4h5v16H5zM14 4h5v16h-5z"/>'],
  close: ['', '<path d="M5 5l14 14M19 5L5 19"/>'],
  expand: ['', '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'],
  se: ['', '<path d="M5 5l13 13M19 8v11H8"/>'],
  down: ['', '<path d="M12 4v15M5 13l7 7 7-7"/>'],
  right: ['', '<path d="M4 12h15M13 5l7 7-7 7"/>'],
  left: ['', '<path d="M20 12H5M11 5l-7 7 7 7"/>'],
  chev: ['', '<path d="M9 5l7 7-7 7"/>'],
  up: ['', '<path d="M12 20V5M5 11l7-7 7 7"/>'],
};
const ic = (name) => {
  const d = ICONS[name] || ICONS.right;
  return (
    '<svg class="ic' +
    (d[0] ? ' ' + d[0] : '') +
    '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    d[1] +
    '</svg>'
  );
};

/* ───────────────────────── pure helpers ───────────────────────── */
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
const pad = (n) => (n < 10 ? '0' : '') + n;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const once = (fn) => {
  let d = false;
  return () => {
    if (!d) {
      d = true;
      fn();
    }
  };
};
const reflow = (el) => (el ? el.offsetWidth : 0);
const str = (v) => (v == null ? '' : String(v));

function plainText(md) {
  return str(md)
    .replace(/\r/g, '')
    .replace(/^\s{0,3}#{1,6}\s+.*$/gm, ' ')
    .replace(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/gm, ' ')
    .replace(/[*_`>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function countWords(md) {
  const p = plainText(md);
  return p ? p.split(' ').length : 0;
}

/* markdown -> HTML for the reader. Supports what the stories use: paragraphs,
   # headings, --- rules, > quotes, lists, **bold**, *italic* / _italic_. */
const smart = (s) =>
  s
    .replace(/(^|[\s([{*_—–-])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s([{*_—–-])'/g, '$1‘')
    .replace(/'/g, '’')
    .replace(/ ?--- ?| -- /g, '—')
    .replace(/\.\.\./g, '…');
const inline = (s) =>
  esc(
    smart(
      str(s)
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/`/g, ''),
    ),
  )
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(
      /(^|[^A-Za-z0-9*])\*(?=\S)(.+?)\*(?![A-Za-z0-9*])/g,
      '$1<em>$2</em>',
    )
    .replace(/(^|[^A-Za-z0-9])_(?=\S)(.+?)_(?![A-Za-z0-9])/g, '$1<em>$2</em>');
const RE_HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const RE_H = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RE_LI = /^\s*([-*+]|\d+[.)])\s+(.*)$/;
function markdownHTML(text) {
  const blocks = str(text)
    .replace(/\r/g, '')
    .split(/\n[ \t]*\n/)
    .map((b) => b.replace(/^\n+|\s+$/g, ''))
    .filter((b) => b.trim());
  let out = '';
  let prose = 0;
  const para = (lines) => {
    const body = lines
      .map((l, i) => {
        const hard =
          i > 0 &&
          (/( {2}|\\)$/.test(lines[i - 1]) || /^\s*\*\*[^*]+\*\*/.test(l));
        return (
          (i ? (hard ? '<br>' : ' ') : '') + inline(l.trim().replace(/\\$/, ''))
        );
      })
      .join('');
    const raw = lines.join(' ').trim();
    const cls =
      prose === 0
        ? 'first'
        : raw.length < 44 && /^\*\*.*\*\*[.!?]?$/.test(raw)
          ? 'solo'
          : '';
    prose++;
    return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + body + '</p>';
  };
  blocks.forEach((block, bi) => {
    let lines = block.split('\n');
    const h = RE_H.exec(lines[0]);
    if (h) {
      /* a leading "# Title" repeats the title page: drop it */
      if (!(bi === 0 && h[1].length === 1)) {
        const lvl = h[1].length <= 2 ? 2 : h[1].length === 3 ? 3 : 4;
        out += '<h' + lvl + '>' + inline(h[2]) + '</h' + lvl + '>';
      }
      lines = lines.slice(1);
      if (!lines.length) return;
    }
    if (lines.every((l) => RE_HR.test(l))) {
      out += '<div class="hr" role="separator"></div>';
      return;
    }
    if (lines.every((l) => /^\s{0,3}>/.test(l))) {
      out +=
        '<blockquote><div>' +
        lines
          .map((l) => inline(l.replace(/^\s{0,3}>\s?/, '').trim()))
          .join(' ') +
        '</div></blockquote>';
      return;
    }
    const li = RE_LI.exec(lines[0]);
    if (li) {
      const items = [];
      lines.forEach((l) => {
        const m = RE_LI.exec(l);
        if (m) items.push(m[2]);
        else if (items.length) items[items.length - 1] += ' ' + l.trim();
      });
      const tag = /\d/.test(li[1]) ? 'ol' : 'ul';
      out +=
        '<' +
        tag +
        '>' +
        items.map((x) => '<li>' + inline(x) + '</li>').join('') +
        '</' +
        tag +
        '>';
      return;
    }
    out += para(lines);
  });
  return out;
}

/* E-ink plates: greyscale, stretched for contrast, then error-diffused
   (Floyd–Steinberg) down to four panel greys. Works in place on RGBA data. */
export function ditherPixels(data, W, H, levels) {
  const n = W * H;
  const g = new Float32Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const v =
      0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    g[i] = v;
    hist[Math.round(v)]++;
  }
  let lo = 0;
  let hi = 255;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= n * 0.02) {
      lo = v;
      break;
    }
  }
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= n * 0.06) {
      hi = v;
      break;
    }
  }
  const span = Math.max(24, hi - lo);
  const L = Math.max(2, levels || 4);
  const q = 255 / (L - 1);
  for (let i = 0; i < n; i++)
    g[i] = 255 * Math.pow(clamp((g[i] - lo) / span, 0, 1), 1.15);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const old = g[i];
      const nu = clamp(Math.round(old / q) * q, 0, 255);
      const err = old - nu;
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = nu;
      data[i * 4 + 3] = 255;
      if (x + 1 < W) g[i + 1] += (err * 7) / 16;
      if (y + 1 < H) {
        if (x > 0) g[i + W - 1] += (err * 3) / 16;
        g[i + W] += (err * 5) / 16;
        if (x + 1 < W) g[i + W + 1] += err / 16;
      }
    }
  }
  return data;
}

/* ───────────────────────── Data: read-only view of options.data ───────────────────────── */
const KIND_ROUTE = { ch: 'characters', pl: 'places', it: 'items' };
const ROUTE_KIND = { characters: 'ch', places: 'pl', items: 'it' };
const KIND_ENTRY = { ch: 'character', pl: 'place', it: 'item' };
const ENTRY_KIND = {
  character: 'ch',
  place: 'pl',
  item: 'it',
  characters: 'ch',
  places: 'pl',
  items: 'it',
  ch: 'ch',
  pl: 'pl',
  it: 'it',
};
const BAD =
  /^(deceased|extinct|burned|abandoned|missing|critically|insane|inactive)/i;
const UNK = /^(unknown|restricted)/i;
const tone = (st) =>
  BAD.test(st || '') ? 'bad' : UNK.test(st || '') ? 'unk' : '';
const slug = (s) =>
  str(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'x';

function buildData(raw, learned, lang) {
  const S = raw || {};
  const known = learned || {};
  const books = (S.books || []).map((b, bi) => {
    const title = str(b.title);
    const tint = TINT[bi % TINT.length];
    return {
      bi,
      id: b.id,
      title,
      name:
        str(b.name) ||
        title.replace(/^[^\s:]+\s+[IVXLC]+\s*:\s*/i, '') ||
        title,
      bg: b.bg || tint[0],
      fg: b.fg || tint[1],
      stories: [],
      words: 0,
    };
  });
  const stories = [];
  const byKey = {};
  (S.books || []).forEach((b, bi) =>
    (b.episodes || []).forEach((e, ei) => {
      const key = b.id + '.' + e.id;
      const s = {
        i: stories.length,
        bi,
        ei,
        key,
        id: e.id,
        book: books[bi],
        title: str(e.title),
        author: str(e.author),
        date: e.date,
        words: +e.words || +known[lang + ':' + key] || 0,
        firstLine: str(e.firstLine).replace(/\s+/g, ' ').trim(),
      };
      stories.push(s);
      byKey[key] = s;
      books[bi].stories.push(s);
    }),
  );
  const D = { books, stories, byKey, MAXW: 1, SUMW: 0, hasWords: false };
  D.tally = () => {
    books.forEach((b) => {
      b.words = b.stories.reduce((n, s) => n + s.words, 0);
    });
    D.MAXW = stories.reduce((m, s) => Math.max(m, s.words), 1);
    D.SUMW = stories.reduce((n, s) => n + s.words, 0);
    D.hasWords = stories.length > 0 && stories.every((s) => s.words > 0);
  };
  D.tally();
  D.bookIndex = (id) =>
    id == null ? -1 : books.findIndex((b) => String(b.id) === String(id));
  const vol = (id) => D.bookIndex(id);
  const uniq = {};
  const eid = (k, e) => {
    let id = str(e.id) || slug(e.name);
    const base = id;
    let n = 2;
    while (uniq[k + id]) id = base + '-' + n++;
    uniq[k + id] = 1;
    return id;
  };

  /* the three indexes share one entry shape so one browser can show them all */
  const kinds = {
    ch: {
      id: 'ch',
      poster: 7,
      rows: (S.characters || []).map((c, i) => ({
        kind: 'ch',
        i,
        id: eid('c', c),
        name: str(c.name),
        sub: str(c.role),
        vol: vol(c.bookId),
        status: str(c.status),
        desc: str(c.description),
        facts: [
          ['d.role', c.role],
          ['d.status', c.status, tone(c.status)],
        ],
      })),
    },
    pl: {
      id: 'pl',
      poster: 8,
      rows: (S.places || []).map((c, i) => ({
        kind: 'pl',
        i,
        id: eid('p', c),
        name: str(c.name),
        sub: str(c.type),
        cat: str(c.category),
        vol: vol(c.bookId),
        status: str(c.status),
        desc: str(c.description),
        facts: [
          ['d.type', c.type],
          ['d.category', c.category],
          ['d.status', c.status, tone(c.status), 'w'],
        ],
      })),
    },
    it: {
      id: 'it',
      poster: 9,
      rows: (S.items || []).map((c, i) => ({
        kind: 'it',
        i,
        id: eid('i', c),
        name: str(c.name),
        sub: str(c.type),
        vol: vol(c.bookId),
        status: '',
        owner: str(c.owner),
        desc: str(c.description),
        plate: str(c.plate),
        facts: [
          ['d.type', c.type],
          ['d.plate', c.plate ? '\u0001d.painted' : '\u0001d.noplate'],
          ['d.owner', c.owner, '', 'w'],
        ],
      })),
    },
  };
  Object.keys(kinds).forEach((k) =>
    kinds[k].rows.forEach((r) => {
      r.tone = tone(r.status);
      r.hay = (
        r.name +
        ' ' +
        r.sub +
        ' ' +
        (r.cat || '') +
        ' ' +
        (r.owner || '') +
        ' ' +
        r.status +
        ' ' +
        r.desc
      ).toLowerCase();
    }),
  );
  /* cross-references: other entries named in this one, and entries that name it */
  const reName = (n) => {
    const q = str(n)
      .replace(/^the\s+/i, '')
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return q.length < 4
      ? null
      : new RegExp('(^|[^a-z])' + q.toLowerCase() + '([^a-z]|$)');
  };
  const allRows = () => kinds.ch.rows.concat(kinds.pl.rows, kinds.it.rows);
  D.refs = (e) => {
    const out = [];
    const seen = {};
    const mine = reName(e.name);
    const txt = (e.desc + ' ' + (e.owner || '')).toLowerCase();
    allRows().forEach((o) => {
      if (o === e) return;
      const r = reName(o.name);
      const hit =
        (r && r.test(txt)) ||
        (mine &&
          mine.test(
            o.desc.toLowerCase() + ' ' + (o.owner || '').toLowerCase(),
          ));
      if (hit && !seen[o.kind + o.i]) {
        seen[o.kind + o.i] = 1;
        out.push(o);
      }
    });
    return out.slice(0, 10);
  };
  D.kinds = kinds;
  D.plates = kinds.it.rows.filter((r) => r.plate);
  D.eras = (S.timeline || []).map((e, k) => ({
    k,
    title: str(e.title),
    span: str(e.span),
    desc: str(e.description),
    events: (e.events || []).map((v) => ({
      year: str(v.year),
      title: str(v.title),
      desc: str(v.description),
      vol: vol(v.bookId),
    })),
  }));
  D.authors = (S.authors || []).map((a) => {
    const ids = [
      str(a.name).toLowerCase(),
      str(a.alias || a.name).toLowerCase(),
    ];
    return {
      name: str(a.name),
      alias: str(a.alias || a.name),
      stories: stories.filter((s) => ids.indexOf(s.author.toLowerCase()) > -1),
    };
  });
  D.count = (kind, bi) => kinds[kind].rows.filter((r) => r.vol === bi).length;
  D.eventsIn = (bi) =>
    D.eras.reduce((n, e) => n + e.events.filter((v) => v.vol === bi).length, 0);
  return D;
}

/* ═════════════════════════════ mountStories ═════════════════════════════ */
export function mountStories(container, options) {
  if (!container || !container.appendChild)
    throw new Error('mountStories: a container element is required');
  const opts = options || {};
  const doc = container.ownerDocument || document;
  const win = doc.defaultView || window;
  let dead = false;

  /* ───────── registry: every listener, timer and frame goes through here ───────── */
  const listeners = [];
  const timers = new Set();
  const intervals = new Set();
  const frames = new Set();
  const observers = [];
  const report = (e) => {
    try {
      if (win.console) win.console.error('[stories]', e);
    } catch (_) {
      /* nothing to do */
    }
  };
  const safe = (fn) =>
    function guarded() {
      if (dead) return undefined;
      try {
        return fn.apply(this, arguments);
      } catch (e) {
        report(e);
      }
      return undefined;
    };
  const on = (el, ev, fn, opt) => {
    if (!el || !el.addEventListener) return;
    const h = safe(fn);
    el.addEventListener(ev, h, opt);
    listeners.push([el, ev, h, opt]);
  };
  const later = (fn, ms) => {
    const id = win.setTimeout(() => {
      timers.delete(id);
      if (!dead) {
        try {
          fn();
        } catch (e) {
          report(e);
        }
      }
    }, ms);
    timers.add(id);
    return id;
  };
  const cancel = (id) => {
    if (id) {
      win.clearTimeout(id);
      timers.delete(id);
    }
  };
  const every = (fn, ms) => {
    const id = win.setInterval(safe(fn), ms);
    intervals.add(id);
    return id;
  };
  const hasRaf = typeof win.requestAnimationFrame === 'function';
  const now = () =>
    win.performance && win.performance.now ? win.performance.now() : Date.now();
  const raf = (fn) => {
    let id = 0;
    const run = (ts) => {
      frames.delete(id);
      if (!dead) {
        try {
          fn(ts == null ? now() : ts);
        } catch (e) {
          report(e);
        }
      }
    };
    id = hasRaf
      ? win.requestAnimationFrame(run)
      : win.setTimeout(() => run(now()), 16);
    frames.add(id);
    return id;
  };
  const reduce = () => {
    try {
      return win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  };
  const fontsReady = (fn) => {
    try {
      if (doc.fonts && doc.fonts.ready)
        doc.fonts.ready.then(safe(fn), () => {});
    } catch (e) {
      /* no font loading API */
    }
  };

  /* ───────── Store: persisted state, keys prefixed snf2. ───────── */
  const Store = (() => {
    const get = (k) => {
      try {
        return JSON.parse(win.localStorage.getItem('snf2.' + k) || 'null');
      } catch (e) {
        return null;
      }
    };
    const put = (k, v) => {
      try {
        win.localStorage.setItem('snf2.' + k, JSON.stringify(v));
      } catch (e) {
        /* storage may be blocked */
      }
    };
    const obj = (v) =>
      v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    const prefs = Object.assign(
      { fs: 18, body: 'grot', mode: 'light', ebody: 'serif', lh: 1 },
      obj(get('prefs')),
    );
    prefs.fs = clamp(+prefs.fs || 18, 16, 24);
    if (prefs.body !== 'serif') prefs.body = 'grot';
    if (prefs.mode !== 'dark') prefs.mode = 'light';
    if (prefs.ebody !== 'grot') prefs.ebody = 'serif';
    prefs.lh = clamp(prefs.lh | 0, 0, 2);
    const pos = obj(get('pos'));
    const words = obj(get('words'));
    const hints = obj(get('hints'));
    let seen = !!get('seen');
    return {
      prefs,
      words,
      savePrefs: () => put('prefs', prefs),
      theme: () => {
        const v = get('theme');
        return v === 'eink' || v === 'swiss' ? v : null;
      },
      setTheme: (v) => put('theme', v),
      lang: () => {
        const v = get('lang');
        return v === 'tr' || v === 'en' ? v : null;
      },
      setLang: (v) => put('lang', v),
      seen: () => seen,
      setSeen() {
        if (!seen) {
          seen = true;
          put('seen', 1);
        }
      },
      hint: (k) => !!hints[k],
      setHint(k) {
        if (!hints[k]) {
          hints[k] = 1;
          put('hints', hints);
        }
      },
      learn(key, n) {
        if (words[key] !== n) {
          words[key] = n;
          put('words', words);
        }
      },
      rec: (key) => pos[key] || null,
      /* a = character offset in the story flow, f = 0..1 through its pages, l = language of that offset */
      setPos(key, a, f, l) {
        const o = pos[key] || {};
        pos[key] = {
          a: a | 0,
          f: +clamp(f, 0, 1).toFixed(3),
          d: o.d || f >= 1 ? 1 : 0,
          t: Date.now(),
          l,
        };
        put('pos', pos);
      },
      progress(key) {
        const r = pos[key];
        return r
          ? { f: r.d ? 1 : +r.f || 0, at: +r.f || 0, done: !!r.d }
          : { f: 0, at: 0, done: false };
      },
      /* what to offer on the home screen: the most recent unfinished story, else the one after the last finished */
      resume() {
        let best = null;
        let lastDone = null;
        Data.stories.forEach((s) => {
          const r = pos[s.key];
          if (!r) return;
          if (!r.d && r.f > 0 && (!best || r.t > best.t))
            best = { s, t: r.t || 0, f: +r.f };
          if (r.d && (!lastDone || (r.t || 0) > lastDone.t))
            lastDone = { s, t: r.t || 0 };
        });
        if (best) return { story: best.s, f: best.f, next: false };
        if (lastDone) {
          const nx = Data.stories[lastDone.s.i + 1];
          if (nx && !(pos[nx.key] && pos[nx.key].d))
            return { story: nx, f: 0, next: true };
        }
        return null;
      },
    };
  })();

  /* ───────── state: theme, language, data ───────── */
  let theme =
    opts.theme === 'eink' || opts.theme === 'swiss'
      ? opts.theme
      : Store.theme() || 'swiss';
  let lang =
    opts.language === 'tr' || opts.language === 'en'
      ? opts.language
      : Store.lang() || 'en';
  const eink = () => theme === 'eink';
  let Data = buildData(opts.data, Store.words, lang);
  const built = { wall: false, intro: false, time: false };

  const tr = (key, a, b, c, d) => {
    const s = (STR[lang] && STR[lang][key]) || STR.en[key] || key;
    return s.indexOf('{') < 0
      ? s
      : s.replace(/\{(\d)\}/g, (m, i) => [a, b, c, d][+i]);
  };
  const num = (n) => {
    try {
      return (+n || 0).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en');
    } catch (e) {
      return String(+n || 0);
    }
  };
  const mins = (w) => Math.max(1, Math.round((+w || 0) / WPM));
  const minsLabel = (w) => (w > 0 ? mins(w) + ' ' + tr('min') : '');
  const fmtDate = (d) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str(d));
    return m
      ? +m[3] + ' ' + (tr('mon').split(' ')[+m[2] - 1] || m[2]) + ' ' + m[1]
      : str(d) || '—';
  };
  const asset = (file) => {
    const f = str(file);
    return /^(https?:|data:|blob:|\/)/.test(f) ? f : str(opts.assetBase) + f;
  };
  const two = (key) => tr(key).split('|');
  const kindTitle = (k) => tr(KIND_ROUTE[k]);
  const kindOne = (k) => tr(KIND_ENTRY[k]);
  const fact = (v) =>
    str(v).charAt(0) === '\u0001' ? tr(str(v).slice(1)) : str(v);

  /* ───────── DOM: one root, everything else is found inside it ───────── */
  const root = doc.createElement('div');
  root.className = 'snf2';
  root.innerHTML =
    '<header class="r-bar">' +
    '<button type="button" class="r-bHome" data-ta="a.home">S&amp;F</button>' +
    '<button type="button" class="r-bBack" data-ta="a.back">' +
    ic('left') +
    '</button>' +
    '<button type="button" class="r-bLoc"><b class="r-locN"></b><span class="r-locT"></span><em class="r-locA"></em></button>' +
    '<button type="button" class="r-bAct" hidden></button>' +
    '</header>' +
    '<div class="r-view">' +
    '<section class="scr r-sWall" data-ta="a.wall"><div class="r-wall"></div>' +
    '<nav class="r-wrail" role="slider" tabindex="0" data-ta="a.scrub" aria-valuemin="1" aria-valuemax="13" aria-valuenow="1"></nav>' +
    '<div class="r-wbub"></div><div class="r-whint off" data-t="w.hint"></div></section>' +
    '<section class="scr scroll r-sLib" data-ta="lib.title"></section>' +
    '<section class="scr scroll r-sVol" data-ta="a.contents"></section>' +
    '<section class="scr r-sRead" data-ta="a.reader">' +
    '<div class="r-stage"><div class="r-sheet">' +
    '<div class="r-rail" aria-hidden="true"><div class="r-railT"></div></div>' +
    '<div class="r-clipw"><div class="r-head" aria-hidden="true"><span class="r-headT"></span><span class="r-headC"></span></div>' +
    '<div class="r-clip"><div class="gh r-gh2" aria-hidden="true" inert></div><div class="gh r-gh1" aria-hidden="true" inert></div><div class="r-flow noanim"></div></div></div>' +
    '</div></div>' +
    '<div class="r-pgs">' +
    '<button type="button" class="r-pg" data-d="-1" data-ta="a.prevPage">' +
    ic('left') +
    '</button>' +
    '<button type="button" class="r-pg" data-d="1" data-ta="a.nextPage">' +
    ic('right') +
    '</button>' +
    '</div>' +
    '<footer class="r-foot">' +
    '<button type="button" class="r-pg" data-d="-1" data-ta="a.prevPage">' +
    ic('left') +
    '</button>' +
    '<div class="r-ruler" role="slider" tabindex="0" data-ta="a.page" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1"><div class="r-cur"></div><svg class="r-ticks" aria-hidden="true"></svg><div class="r-labs" aria-hidden="true"></div></div>' +
    '<button type="button" class="r-pg" data-d="1" data-ta="a.nextPage">' +
    ic('right') +
    '</button>' +
    '<div class="r-left"><b class="r-lp">1/1</b><span class="r-lm"></span></div>' +
    '</footer>' +
    '<div class="r-zones" role="button" tabindex="-1">' +
    '<div>' +
    ic('up') +
    '<span data-t="z.menu"></span><small data-t="z.menuS"></small></div>' +
    '<div>' +
    ic('left') +
    '<span data-t="z.prev"></span><small data-t="z.prevS"></small></div>' +
    '<div>' +
    ic('right') +
    '<span data-t="z.next"></span><small data-t="z.nextS"></small></div>' +
    '</div>' +
    '<div class="r-scrim"></div>' +
    '<aside class="r-set" data-ta="a.settings">' +
    '<div class="srow"><span data-t="s.size"></span><div class="seg"><button type="button" data-p="fs" data-d="-1" data-ta="a.smaller">−</button><output class="r-oFs">18</output><button type="button" data-p="fs" data-d="1" data-ta="a.larger">+</button></div></div>' +
    '<div class="srow so"><span data-t="s.body"></span><div class="seg"><button type="button" data-p="body" data-v="grot" data-t="s.grot"></button><button type="button" data-p="body" data-v="serif" data-t="s.serif"></button></div></div>' +
    '<div class="srow eo"><span data-t="s.font"></span><div class="seg"><button type="button" data-p="ebody" data-v="serif" data-t="s.serif"></button><button type="button" data-p="ebody" data-v="grot" data-t="s.sans"></button></div></div>' +
    '<div class="srow eo"><span data-t="s.space"></span><div class="seg"><button type="button" data-p="lh" data-v="0" data-t="s.tight"></button><button type="button" data-p="lh" data-v="1" data-t="s.normal"></button><button type="button" data-p="lh" data-v="2" data-t="s.wide"></button></div></div>' +
    '<div class="srow"><span data-t="s.mode"></span><div class="seg"><button type="button" data-p="mode" data-v="light" data-t="s.light"></button><button type="button" data-p="mode" data-v="dark" data-t="s.dark"></button></div></div>' +
    '<div class="srow"><span data-t="s.theme"></span><div class="seg"><button type="button" data-theme-set="swiss" data-t="th.swiss"></button><button type="button" data-theme-set="eink" data-t="th.eink"></button></div></div>' +
    '<div class="srow"><span data-t="s.story"></span><div class="seg"><button type="button" class="r-sPv" data-ta="a.prevStory">' +
    ic('left') +
    '<span data-t="s.prev"></span></button><button type="button" class="r-sNx" data-ta="a.nextStory"><span data-t="s.next"></span>' +
    ic('right') +
    '</button></div></div>' +
    '</aside>' +
    '</section>' +
    '<section class="scr scroll r-sList" data-ta="index"></section>' +
    '<section class="scr scroll r-sDos"></section>' +
    '<section class="scr r-sTime" data-ta="timeline"><div class="r-trail" aria-hidden="true"><div class="r-tcur"></div></div><div class="r-tscroll scroll"></div></section>' +
    '<section class="scr scroll r-sAuth" data-ta="authors"></section>' +
    '</div>' +
    '<footer class="r-stat"><span class="r-stL"></span><span class="r-stM"></span><span class="r-stR"></span></footer>' +
    '<div class="r-intro" data-ta="a.intro"><div class="r-inScroll"></div><div class="r-inBar"></div>' +
    '<button type="button" class="r-inSkip"><span data-t="skip"></span>' +
    ic('right') +
    '</button>' +
    '<button type="button" class="r-inPlay"></button></div>' +
    '<div class="r-zoom" role="dialog" data-ta="a.plate"><img class="r-zImg" alt=""><p class="r-zCap"></p><button type="button" class="r-zX" data-ta="a.closePlate">' +
    ic('close') +
    '</button></div>' +
    '<div class="r-grain" aria-hidden="true"></div><div class="r-flash" aria-hidden="true"></div>';
  const $ = (name) => root.querySelector('.r-' + name);
  const $$ = (sel, scope) =>
    [].slice.call((scope || root).querySelectorAll(sel));

  /* static labels follow the language */
  function relabel() {
    root.lang = lang;
    $$('[data-t]').forEach((n) => {
      n.textContent = tr(n.getAttribute('data-t'));
    });
    $$('[data-ta]').forEach((n) => {
      n.setAttribute('aria-label', tr(n.getAttribute('data-ta')));
    });
  }
  function paintTheme() {
    root.setAttribute('data-theme', theme);
    root.classList.toggle('ek', eink());
  }
  /* theme / language buttons anywhere in the root reflect the current choice */
  function syncControls() {
    $$('[data-theme-set]').forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        b.getAttribute('data-theme-set') === theme ? 'true' : 'false',
      ),
    );
    $$('[data-lang-set]').forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        b.getAttribute('data-lang-set') === lang ? 'true' : 'false',
      ),
    );
  }
  /* the display controls shown on both home screens */
  const themeSeg = () =>
    '<div class="dseg" role="group" aria-label="' +
    esc(tr('a.theme')) +
    '"><button type="button" data-theme-set="swiss">' +
    esc(tr('th.swiss')) +
    '</button><button type="button" data-theme-set="eink">' +
    esc(tr('th.eink')) +
    '</button></div>';
  const langSeg = () =>
    typeof opts.onLanguage === 'function'
      ? '<div class="dseg" role="group" aria-label="' +
        esc(tr('a.language')) +
        '"><button type="button" data-lang-set="en" lang="en">English</button><button type="button" data-lang-set="tr" lang="tr">Türkçe</button></div>'
      : '';
  const exitBtn = () =>
    typeof opts.onExit === 'function'
      ? '<button type="button" class="dx" data-exit="1">' +
        ic('left') +
        '<span>' +
        esc(opts.exitLabel || tr('exit')) +
        '</span></button>'
      : '';
  const exit = () => {
    if (typeof opts.onExit === 'function') {
      try {
        opts.onExit();
      } catch (e) {
        report(e);
      }
    }
  };

  /* ───────── E-ink panel: the refresh flash ─────────
     full(): invert, black, [swap the content], invert, clear: four hard frames. */
  const Eink = (() => {
    const fl = $('flash');
    let busy = false;
    const set = (c) => {
      fl.className = 'r-flash' + (c ? ' ' + c : '');
    };
    return {
      isBusy: () => busy,
      full(mid, done, force) {
        const run = (f) => {
          if (f) {
            try {
              f();
            } catch (e) {
              report(e);
            }
          }
        };
        if ((!eink() && !force) || reduce() || busy) {
          run(mid);
          run(done);
          return;
        }
        busy = true;
        set('inv');
        later(() => {
          set('blk');
          run(mid);
          later(() => {
            set('inv');
            later(() => {
              set('');
              busy = false;
              run(done);
            }, 70);
          }, 90);
        }, 70);
      },
    };
  })();

  /* ───────── status line (e-ink): where you are, how far, the time ───────── */
  const Stat = (() => {
    const L = $('stL');
    const M = $('stM');
    const R = $('stR');
    let queued = false;
    const clock = () => {
      const d = new Date();
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    };
    const set = (l, m, r) => {
      L.textContent = l || '';
      M.textContent = m || '';
      R.textContent = r == null ? clock() : r;
    };
    function paint() {
      queued = false;
      if (!eink()) return;
      const top = Nav.top();
      if (!top) return;
      const S = scr(top.name);
      if (S.stat) {
        S.stat(top.params);
        return;
      }
      const sc = S.scroller ? S.scroller() : null;
      const h = sc ? sc.clientHeight || 1 : 1;
      const n = sc ? Math.max(1, Math.ceil((sc.scrollHeight - 2) / h)) : 1;
      const p = sc ? clamp(Math.round(sc.scrollTop / h) + 1, 1, n) : 1;
      set(titleOf(top), tr('lib.page', p, n));
    }
    return {
      set,
      clock,
      paint,
      tick() {
        if (!queued && eink()) {
          queued = true;
          raf(paint);
        }
      },
    };
  })();

  /* ───────── Bar ───────── */
  const Bar = (() => {
    let loc = null;
    let act = null;
    let atRoot = false;
    on($('bHome'), 'click', () => Nav.home());
    on($('bBack'), 'click', () => {
      if (atRoot) exit();
      else Nav.back();
    });
    on($('bLoc'), 'click', () => {
      if (loc) loc();
    });
    on($('bAct'), 'click', () => {
      if (act) act();
    });
    return {
      set(o) {
        o = o || {};
        $('locN').textContent = o.n || '';
        $('locT').textContent = o.t || '';
        $('locA').textContent = o.a || '';
        loc = o.loc || null;
        $('bLoc').setAttribute('aria-disabled', loc ? 'false' : 'true');
        $('bLoc').setAttribute(
          'aria-label',
          (o.n ? o.n + ' ' : '') +
            (o.t || '') +
            (o.a ? '. ' + tr('a.open', o.a) : ''),
        );
        act = o.act ? o.act.fn : null;
        const b = $('bAct');
        b.hidden = !o.act;
        if (o.act) {
          b.textContent = o.act.label;
          b.setAttribute('aria-label', o.act.aria || o.act.label);
        }
        atRoot = !!o.root;
        const canExit = typeof opts.onExit === 'function';
        $('bBack').disabled = atRoot && !canExit;
        $('bBack').setAttribute(
          'aria-label',
          atRoot && canExit ? tr('a.exit') : tr('a.back'),
        );
      },
    };
  })();

  /* ───────── routes <-> screens ───────── */
  const Screens = {};
  /* "home" is the poster wall in Swiss and the Library in e-ink */
  const scr = (name) =>
    name === 'home' ? (eink() ? Screens.lib : Screens.wall) : Screens[name];
  function toRoute(e) {
    const p = (e && e.params) || {};
    const n = e && e.name;
    if (n === 'vol' && Data.books[p.bi])
      return { name: 'volume', bookId: Data.books[p.bi].id };
    if (n === 'read') {
      const s = Data.byKey[p.key];
      if (s) return { name: 'story', bookId: s.book.id, episodeId: s.id };
    }
    if (n === 'list' && KIND_ROUTE[p.kind]) {
      const r = { name: KIND_ROUTE[p.kind] };
      const f = {};
      if (p.vol > -1 && Data.books[p.vol]) f.bookId = Data.books[p.vol].id;
      if (p.cat) f.category = p.cat;
      if (p.q) f.q = p.q;
      if (Object.keys(f).length) r.filter = f;
      return r;
    }
    if (n === 'dos' && Data.kinds[p.kind] && Data.kinds[p.kind].rows[p.i])
      return {
        name: 'entry',
        kind: KIND_ENTRY[p.kind],
        id: Data.kinds[p.kind].rows[p.i].id,
      };
    if (n === 'time') {
      const r = { name: 'timeline' };
      if (p.vol > -1 && Data.books[p.vol])
        r.filter = { bookId: Data.books[p.vol].id };
      return r;
    }
    if (n === 'auth') return { name: 'authors' };
    return { name: 'wall' };
  }
  function fromRoute(r) {
    if (!r || typeof r !== 'object') return null;
    const n = str(r.name);
    const f = r.filter && typeof r.filter === 'object' ? r.filter : {};
    if (n === 'wall' || n === 'home' || n === 'library')
      return { name: 'home', params: {} };
    if (n === 'volume') {
      const bi = Data.bookIndex(r.bookId);
      return bi > -1 ? { name: 'vol', params: { bi } } : null;
    }
    if (n === 'story') {
      const s = Data.byKey[r.bookId + '.' + r.episodeId];
      return s ? { name: 'read', params: { key: s.key } } : null;
    }
    if (ROUTE_KIND[n])
      return {
        name: 'list',
        params: {
          kind: ROUTE_KIND[n],
          vol: Data.bookIndex(f.bookId),
          cat: str(f.category),
          q: str(f.q),
        },
      };
    if (n === 'entry') {
      const k = ENTRY_KIND[str(r.kind)];
      if (!k) return null;
      const i = Data.kinds[k].rows.findIndex((x) => x.id === str(r.id));
      return i > -1
        ? { name: 'dos', params: { kind: k, i, ids: null } }
        : { name: 'list', params: { kind: k, vol: -1, cat: '', q: '' } };
    }
    if (n === 'timeline')
      return { name: 'time', params: { vol: Data.bookIndex(f.bookId) } };
    if (n === 'authors') return { name: 'auth', params: {} };
    return null;
  }
  const routeKey = (e) => JSON.stringify(toRoute(e));
  function titleOf(e) {
    const p = (e && e.params) || {};
    const n = e && e.name;
    if (n === 'vol' && Data.books[p.bi]) return Data.books[p.bi].name;
    if (n === 'read' && Data.byKey[p.key]) return Data.byKey[p.key].title;
    if (n === 'list') return kindTitle(p.kind);
    if (n === 'dos' && Data.kinds[p.kind] && Data.kinds[p.kind].rows[p.i])
      return Data.kinds[p.kind].rows[p.i].name;
    if (n === 'time') return tr('timeline');
    if (n === 'auth') return tr('authors');
    return eink() ? tr('lib.title') : BRAND;
  }
  let lastEmit = '';
  function emit(replace, back, silent) {
    const top = Nav.top();
    if (!top) return;
    const k = routeKey(top);
    if (k === lastEmit) return;
    lastEmit = k;
    if (silent || typeof opts.onRoute !== 'function') return;
    try {
      opts.onRoute(JSON.parse(k), {
        replace: !!replace,
        back: !!back,
        title: titleOf(top),
      });
    } catch (e) {
      report(e);
    }
  }
  const setReading = (v) => {
    root.classList.toggle('reading', !!v);
    if (!v) root.classList.remove('menu', 'set');
  };

  /* ───────── Nav: the screen stack and its transitions ───────── */
  const Nav = {
    stack: [],
    busy: false,
    pending: null,
    top() {
      return this.stack[this.stack.length - 1];
    },
    /* open a screen. opt.poster = wall poster to peel away; opt.replace = swap the top entry;
       opt.silent = do not report to the host (the host asked for it) */
    go(name, params, opt) {
      opt = opt || {};
      params = params || {};
      if (!scr(name)) return;
      if (this.busy) {
        if (opt.silent) this.pending = { name, params };
        return;
      }
      const from = this.top();
      const below = this.stack[this.stack.length - 2];
      const entry = { name, params, scroll: 0 };
      if (!opt.replace && below && routeKey(below) === routeKey(entry)) {
        this.back(opt);
        return;
      }
      if (opt.replace && this.stack.length > 1) this.stack.pop();
      this.stack.push(entry);
      this.swap(from, entry, 1, opt);
      emit(opt.replace, false, opt.silent);
    },
    back(opt) {
      if (this.busy) return;
      if (this.stack.length <= 1) {
        this.home(opt);
        return;
      }
      const from = this.stack.pop();
      this.swap(from, this.top(), -1, {});
      emit(false, true, opt && opt.silent);
    },
    home(opt) {
      if (this.busy) return;
      const from = this.top();
      if (!from || from.name === 'home') {
        const H = scr('home');
        if (H.toTop) H.toTop();
        return;
      }
      this.stack = [this.stack[0]];
      this.swap(from, this.stack[0], -1, {});
      emit(false, true, opt && opt.silent);
    },
    refreshBar() {
      const top = this.top();
      if (top) {
        try {
          Bar.set(scr(top.name).bar(top.params));
        } catch (e) {
          report(e);
        }
      }
    },
    /* a broken screen must never strand the reader: go back home */
    recover() {
      try {
        Object.keys(Screens).forEach((k) => {
          const el = Screens[k].el;
          if (k !== 'intro' && el) {
            el.classList.remove('on', 'top');
            el.style.transform = el.style.transition = '';
          }
        });
        this.stack = [{ name: 'home', params: {}, scroll: 0 }];
        $('view').classList.remove('moving');
        setReading(false);
        const H = scr('home');
        H.el.classList.add('on');
        H.enter({}, { dir: -1, back: true });
        Bar.set(H.bar({}));
      } catch (e2) {
        report(e2);
      }
      this.busy = false;
      emit(true, false, false);
    },
    swap(from, to, dir, opt) {
      const A = from ? scr(from.name) : null;
      const B = scr(to.name);
      const view = $('view');
      const wallHome = (e) => e.name === 'home' && !eink();
      this.busy = true;
      const done = once(() => {
        if (A && A !== B) {
          A.el.classList.remove('on', 'top');
          A.el.style.transform = A.el.style.transition = '';
        }
        B.el.classList.remove('top');
        B.el.style.transform = B.el.style.transition = '';
        view.classList.remove('moving');
        this.busy = false;
        if (B.shown) {
          try {
            B.shown(to.params);
          } catch (e) {
            report(e);
          }
        }
        syncControls();
        Stat.paint();
        if (this.pending) {
          const p = this.pending;
          this.pending = null;
          applyRoute(p);
        }
      });
      const mount = () => {
        B.el.classList.add('on');
        setReading(to.name === 'read');
        B.enter(to.params, { dir, back: dir < 0 });
        if (B.scroller && !wallHome(to))
          B.scroller().scrollTop = dir < 0 ? to.scroll || 0 : 0;
        Bar.set(B.bar(to.params));
      };
      try {
        if (A) {
          if (A.scroller) from.scroll = A.scroller().scrollTop;
          if (A.leave) A.leave(from.params);
        }
        if (eink()) {
          /* a full panel refresh: the old screen inverts, goes black, and the new one is there */
          Eink.full(() => {
            try {
              if (A && A !== B) A.el.classList.remove('on', 'top');
              mount();
            } catch (e) {
              report(e);
              this.recover();
            }
          }, done);
          return;
        }
        mount();
        const W = Screens.wall;
        const toWall =
          wallHome(to) && A && A !== B
            ? A.poster
              ? A.poster(from.params)
              : -1
            : -1;
        if (!A || reduce()) {
          if (toWall > -1) W.jumpTo(toWall);
          done();
          return;
        }
        if (A === B) {
          B.el.classList.remove('kick');
          reflow(B.el);
          B.el.classList.add('kick');
          later(() => B.el.classList.remove('kick'), 340);
          done();
          return;
        }
        if (wallHome(from) && opt.poster != null) {
          W.peelOpen(opt.poster, done);
          later(done, 1100);
          return;
        }
        if (toWall > -1) {
          W.peelClose(toWall, done);
          later(done, 1100);
          return;
        }
        /* hard slide: both sheets move together, a red rule between them */
        const a = A.el;
        const b = B.el;
        const g = dir * 10;
        view.classList.add('moving');
        b.classList.add('top');
        b.style.transition = 'none';
        b.style.transform =
          'translate3d(calc(' + dir * 100 + '% + ' + g + 'px),0,0)';
        reflow(b);
        a.style.transition = b.style.transition =
          'transform .38s cubic-bezier(.77,0,.18,1)';
        b.style.transform = 'translate3d(0,0,0)';
        a.style.transform =
          'translate3d(calc(' + -dir * 100 + '% - ' + g + 'px),0,0)';
        later(done, 400);
      } catch (e) {
        report(e);
        this.recover();
      }
    },
  };
  /* the host asked for a location (browser back/forward, a link): go there quietly */
  function applyRoute(e) {
    if (!e) e = { name: 'home', params: {} };
    if (Nav.busy) {
      Nav.pending = e;
      return;
    }
    const top = Nav.top();
    if (top && routeKey(top) === routeKey(e)) {
      lastEmit = routeKey(top);
      return;
    }
    if (Screens.intro.isActive()) Screens.intro.finish(null, true);
    Zoom.close();
    if (e.name === 'home') {
      Nav.home({ silent: true });
      return;
    }
    Nav.go(e.name, e.params, { silent: true });
  }

  /* shared HTML fragments */
  const tint = (b) => '--bg:' + b.bg + ';--fg:' + b.fg;
  const volChip = (bi) =>
    bi > -1 && Data.books[bi]
      ? '<span class="vc tv" style="' +
        tint(Data.books[bi]) +
        '" aria-label="' +
        esc(tr('volume') + ' ' + (bi + 1)) +
        '">' +
        ROM[bi] +
        '</span>'
      : '';
  const volLink = (bi, label) => {
    const b = Data.books[bi];
    return b
      ? '<button type="button" class="vlink tv" data-vol="' +
          bi +
          '" style="' +
          tint(b) +
          '"><span><small>' +
          esc(label) +
          ' · ' +
          esc(tr('volume')) +
          ' ' +
          ROM[bi] +
          '</small><b>' +
          esc(b.name) +
          '</b></span><u aria-hidden="true">' +
          ic('right') +
          '</u></button>'
      : '';
  };
  const smooth = (el, y, want) => {
    if (want && !reduce() && !eink() && el.scrollTo) {
      try {
        el.scrollTo({ top: y, behavior: 'smooth' });
        return;
      } catch (e) {
        /* fall through */
      }
    }
    el.scrollTop = y;
  };
  /* a story row: number, title, minutes, a line of facts, and its bar */
  const storyRow = (s, k, facts) => {
    const p = Store.progress(s.key);
    const tag = p.done
      ? tr('readDone')
      : p.at > 0
        ? tr('pctRead', Math.round(p.at * 100))
        : '';
    const meta = facts
      .filter(Boolean)
      .map(esc)
      .concat(tag ? ['<b>' + esc(tag) + '</b>'] : [])
      .join(' · ');
    return (
      '<li><button type="button" class="st" data-key="' +
      esc(s.key) +
      '" aria-label="' +
      esc(
        [s.title, s.words ? mins(s.words) + ' ' + tr('minutes') : '', tag]
          .filter(Boolean)
          .join(', '),
      ) +
      '"><u>' +
      pad(s.i + 1) +
      '</u><span>' +
      esc(s.title) +
      '</span><em>' +
      esc(minsLabel(s.words)) +
      '</em>' +
      '<small>' +
      meta +
      '</small>' +
      '<i style="--w:' +
      (Data.hasWords
        ? Math.max(4, (s.words / Data.MAXW) * 100).toFixed(1)
        : 100) +
      ';--i:' +
      Math.min(k, 8) +
      '"><i style="--f:' +
      p.f +
      '"></i></i></button></li>'
    );
  };

  /* numbers as words for the trailer ("Thirty-four stories") */
  const spell = (n) => {
    n |= 0;
    if (n < 1 || n > 99) return String(n);
    const en = lang !== 'tr';
    const ones = (
      en
        ? 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
        : 'bir iki üç dört beş altı yedi sekiz dokuz'
    ).split(' ');
    const tens = (
      en
        ? 'ten twenty thirty forty fifty sixty seventy eighty ninety'
        : 'on yirmi otuz kırk elli altmış yetmiş seksen doksan'
    ).split(' ');
    if (n <= ones.length) return ones[n - 1];
    const o = n % 10;
    return tens[((n / 10) | 0) - 1] + (o ? (en ? '-' : ' ') + ones[o - 1] : '');
  };
  const cap = (s) => {
    try {
      return (
        s.charAt(0).toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en') +
        s.slice(1)
      );
    } catch (e) {
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
  };

  /* ═════════════════════ Screen: intro (First Lines) ═════════════════════ */
  Screens.intro = (() => {
    const el = $('intro');
    const sc = $('inScroll');
    const bar = $('inBar');
    const playB = $('inPlay');
    let L = [];
    let CLOSE = '';
    let shots = [];
    let tops = [];
    let spans = [];
    let vh = 600;
    let active = false;
    let playing = false;
    let pos = 0;
    let lt = 0;
    let ticking = false;
    let after = null;
    const words = (text) =>
      text
        .split(' ')
        .map((w, i) => '<span style="--i:' + i + '">' + esc(w) + '</span>')
        .join(' ');
    const lines = () =>
      Data.books.map((b) => b.stories[0]).filter((s) => s && s.firstLine);
    function build() {
      built.intro = true;
      L = lines().map((s) => ({
        s,
        line: s.firstLine,
        n: s.firstLine.split(' ').length,
      }));
      CLOSE = tr(
        'in.close',
        cap(spell(Data.books.length)),
        cap(spell(Data.stories.length)),
      );
      let h =
        '<header class="in0"><p class="pl"><span>' +
        BRAND +
        '</span><span>' +
        esc(tr('in.kicker')) +
        '</span></p>' +
        '<h1>' +
        esc(tr('in.t1')) +
        '<br>' +
        esc(tr('in.t2')) +
        '<i>.</i></h1>' +
        '<div><p class="strap">' +
        words(
          tr('in.strap', cap(spell(Data.stories.length)), spell(L.length)),
        ) +
        '</p>' +
        '<div class="cue lab"><b aria-hidden="true">' +
        ic('down') +
        '</b><span>' +
        esc(tr('in.cue')) +
        '</span></div></div></header>';
      L.forEach((o, i) => {
        const b = o.s.book;
        const who = [
          o.s.author,
          o.s.words ? num(o.s.words) + ' ' + tr('words') : '',
          minsLabel(o.s.words),
        ]
          .filter(Boolean)
          .join(' · ');
        h +=
          '<section class="shot" style="--bg:' +
          b.bg +
          ';--fg:' +
          b.fg +
          ';--h:' +
          (1.3 + o.n * 0.04).toFixed(2) +
          '"><div class="pin"><span class="ghost" aria-hidden="true">' +
          (i + 1) +
          '</span>' +
          '<p class="meta"><span>' +
          esc(tr('volume')) +
          ' ' +
          ROM[b.bi] +
          ' · ' +
          esc(b.name) +
          '</span><span>' +
          (i + 1) +
          ' / ' +
          L.length +
          '</span></p>' +
          '<div class="mid"><p class="line" aria-label="' +
          esc(o.line) +
          '"><span aria-hidden="true">' +
          words(o.line) +
          '</span></p></div>' +
          '<div class="end"><p class="lab">' +
          esc(tr('in.first')) +
          '</p><h2>' +
          esc(o.s.title) +
          '</h2><p class="who">' +
          esc(who) +
          '</p>' +
          '<button type="button" class="keep" data-key="' +
          esc(o.s.key) +
          '" tabindex="-1">' +
          esc(tr('in.keep')) +
          '</button></div></div></section>';
      });
      h +=
        '<section class="shot last" style="--h:1.9"><div class="pin"><p class="meta"><span>' +
        esc(tr('in.end')) +
        '</span><span>' +
        ic('right') +
        ' ' +
        esc(tr('in.wall')) +
        '</span></p>' +
        '<div class="mid"><p class="line" aria-label="' +
        esc(CLOSE) +
        '"><span aria-hidden="true">' +
        words(CLOSE) +
        '</span></p></div>' +
        '<div class="end"><p class="lab">' +
        esc(tr('in.or')) +
        '</p><h2>' +
        esc(tr('in.open')) +
        '</h2><p class="who">' +
        esc(tr('in.sub')) +
        '</p><button type="button" class="keep" data-enter="1" tabindex="-1">' +
        esc(tr('in.enter')) +
        '</button></div></div></section>';
      sc.innerHTML = h;
      shots = $$('.shot', sc);
    }
    /* each sentence is fitted to the space it has, by measuring */
    function fitAll() {
      shots.forEach((sh, i) => {
        const box = sh.querySelector('.mid');
        const ln = box.firstElementChild;
        const H = box.clientHeight;
        const W = box.clientWidth;
        const chars = (L[i] ? L[i].line : CLOSE).length;
        if (!H || !W) {
          ln.style.fontSize = clamp(Math.sqrt(110000 / chars), 28, 80) + 'px';
          return;
        }
        let lo = 22;
        let hi = Math.min(W * 0.3, H * 0.42, 170);
        for (let k = 0; k < 8; k++) {
          const m = (lo + hi) / 2;
          ln.style.fontSize = m + 'px';
          if (ln.offsetHeight <= H && ln.scrollWidth <= W + 1) lo = m;
          else hi = m;
        }
        ln.style.fontSize = lo.toFixed(1) + 'px';
      });
    }
    function measure() {
      vh = sc.clientHeight || root.clientHeight || 600;
      el.style.setProperty('--vh', vh + 'px');
      tops = shots.map((s) => s.offsetTop);
      spans = shots.map((s) =>
        Math.max(1, s.offsetHeight - s.firstElementChild.offsetHeight),
      );
    }
    function paint(i) {
      const sh = shots[i];
      if (!sh) return;
      const y = sc.scrollTop - tops[i];
      const sp = spans[i];
      const hold = Math.min(sp * 0.4, vh * 0.55);
      const lead = vh * 0.04;
      const rev = Math.max(1, sp - hold - lead);
      const n = L[i] ? L[i].n : CLOSE.split(' ').length;
      const still = reduce() && y > -vh * 0.5;
      const p = clamp(y / sp, 0, 1);
      const r = (Math.max(0, y - lead) / rev) * (n + 1);
      const e = clamp((y - (sp - hold) + vh * 0.02) / (vh * 0.16), 0, 1);
      const st = sh.style;
      st.setProperty('--r', (still ? 99 : r).toFixed(3));
      st.setProperty('--e', (still ? 1 : e).toFixed(3));
      st.setProperty('--p', p.toFixed(3));
      const d = e > 0.6 || still;
      if (sh.classList.contains('done') !== d) {
        sh.classList.toggle('done', d);
        const k = sh.querySelector('.keep');
        if (k) k.tabIndex = d ? 0 : -1;
      }
    }
    function update() {
      ticking = false;
      if (!active) return;
      const y = sc.scrollTop;
      let i = -1;
      for (let k = 0; k < shots.length; k++) {
        if (y >= tops[k] - vh * 0.5) i = k;
        else break;
      }
      paint(i - 1);
      paint(i);
      paint(i + 1);
      const m = sc.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (m > 0 ? clamp(y / m, 0, 1) : 0) + ')';
      /* scrolling off the end of the last card hands over to the wall */
      if (m > vh && y >= m - 4) finish();
    }
    const req = () => {
      if (!ticking) {
        ticking = true;
        raf(update);
      }
    };
    const relayout = () => {
      if (!active) return;
      measure();
      fitAll();
      measure();
      update();
    };
    function step(ts) {
      if (!playing || !active) return;
      const dt = Math.min(0.05, (ts - lt) / 1000) || 0;
      lt = ts;
      let v = vh * 0.7;
      let k = -1;
      for (let j = 0; j < shots.length; j++) {
        if (pos >= tops[j] - vh * 0.5) k = j;
        else break;
      }
      if (k >= 0) {
        const y = pos - tops[k];
        const sp = spans[k];
        const hold = Math.min(sp * 0.4, vh * 0.55);
        v =
          y < 0
            ? vh * 1.1
            : y < sp - hold
              ? vh * 0.26
              : y < sp
                ? vh * 0.24
                : vh * 1.4;
      }
      pos += v * dt;
      sc.scrollTop = pos;
      if (pos >= sc.scrollHeight - vh) {
        setPlay(false);
        update();
        return;
      }
      raf(step);
    }
    function setPlay(v) {
      playing = v;
      playB.innerHTML =
        (v ? ic('pause') : ic('play')) +
        '<span>' +
        esc(tr(v ? 'pause' : 'play')) +
        '</span>';
      if (v) {
        pos = sc.scrollTop;
        lt = now();
        raf(step);
      }
    }
    function show() {
      if (!lines().length) return;
      if (!built.intro) build();
      active = true;
      el.classList.remove('out');
      el.classList.add('on');
      sc.scrollTop = 0;
      setPlay(false);
      relayout();
      fontsReady(relayout);
    }
    /* leave the intro: slide it up off the wall, then run whatever was asked for */
    function finish(then, instant) {
      if (!active) return;
      active = false;
      setPlay(false);
      Store.setSeen();
      after = then || null;
      const end = once(() => {
        el.classList.remove('on', 'out');
        if (after) {
          const f = after;
          after = null;
          try {
            f();
          } catch (e) {
            report(e);
          }
        }
      });
      if (instant || reduce() || eink()) {
        end();
        return;
      }
      el.classList.add('out');
      later(end, 520);
    }
    on(sc, 'scroll', req, { passive: true });
    on(win, 'resize', () => {
      if (active) relayout();
    });
    on($('inSkip'), 'click', () => finish());
    on(playB, 'click', () => setPlay(!playing));
    ['wheel', 'touchstart', 'pointerdown'].forEach((ev) =>
      on(
        sc,
        ev,
        () => {
          if (playing) setPlay(false);
        },
        { passive: true },
      ),
    );
    on(sc, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.enter) {
        finish();
        return;
      }
      if (b.dataset.key) {
        const key = b.dataset.key;
        finish(() => Nav.go('read', { key }));
      }
    });
    on(doc, 'keydown', (ev) => {
      if (active && ev.key === 'Escape') finish();
    });
    return {
      el,
      show,
      finish,
      isActive: () => active,
      available: () => lines().length > 0,
    };
  })();

  /* ═════════════════════ Screen: wall (Poster Wall), the Swiss home ═════════════════════ */
  Screens.wall = (() => {
    const el = $('sWall');
    const wall = $('wall');
    const rail = $('wrail');
    const bub = $('wbub');
    const hint = $('whint');
    const REST = 0.94;
    const F = (txt, fit, capv, cls, sty, extra) =>
      '<span class="v fit ' +
      (cls || '') +
      '" data-fit="' +
      fit +
      '" data-cap="' +
      capv +
      '"' +
      (extra || '') +
      (sty ? ' style="' + sty + '"' : '') +
      '>' +
      txt +
      '</span>';
    const EN = ' lang="en"';
    const shortSpan = (s) =>
      esc(
        str(s)
          .replace(/\s*A\.W\.?/, '')
          .replace(/\s*-\s*/, '–'),
      );
    let DEFS = [];
    let posters = [];
    let panels = [];
    let tops = [];
    let cur = 0;
    let tx = 0.6;
    let ty = 0.4;
    let x = 0.6;
    let y = 0.4;
    let last = 0;
    let touched = false;
    let running = false;
    let loop = 0;

    /* twelve typographic systems: seven volumes in colour, five indexes in black, white and red */
    function art(i, nb) {
      const K = Data.kinds;
      const B = Data.books;
      if (i < nb) {
        const b = B[i];
        const v = i % 7;
        if (i > 6 || v === 0) {
          const t2 = i === 0 ? two('p.streets') : [b.name];
          return (
            '<div class="rain"></div>' +
            F(String(i + 1), 0.8, 66, 'n1') +
            '<h2 class="ttl">' +
            t2.map((w) => F(esc(w), 0.82, 9.5)).join('') +
            '</h2>'
          );
        }
        if (v === 1)
          return (
            '<p class="pre">' +
            esc(tr('p.pre2')) +
            '</p><h2 class="rows">' +
            [0, 1, 2, 3, 4]
              .map((k) =>
                F(
                  esc(tr('p.sin')),
                  2.3,
                  16.5,
                  'row',
                  '--k:' + (0.155 + (0.67 * (k + 0.5)) / 5).toFixed(3),
                ),
              )
              .join('') +
            '</h2>'
          );
        if (v === 2)
          return (
            '<div class="arc"></div><div class="arc in"></div><h2>' +
            [3, 2, 1]
              .map((n) =>
                F(
                  'RedLink',
                  0.78,
                  46,
                  'rot o',
                  '--n:' + n,
                  ' data-axis="h" aria-hidden="true"' + EN,
                ),
              )
              .join('') +
            F('RedLink', 0.78, 46, 'rot', '--n:0', ' data-axis="h"' + EN) +
            F(esc(tr('p.arc')), 0.62, 15, 'arcw') +
            '</h2><p class="wnote">' +
            esc(tr('p.note3')) +
            '</p>'
          );
        if (v === 3) {
          const letters = Array.from(tr('p.res'));
          const rows = Math.ceil((letters.length + 2) / 3);
          const cell = (k) =>
            ' style="--kx:' +
            (((k % 3) + 0.5) / 3).toFixed(3) +
            ';--ky:' +
            (0.085 + (0.8 * (Math.floor(k / 3) + 0.5)) / rows).toFixed(3) +
            '"';
          let h =
            '<h2 class="grid" style="--rows:' +
            rows +
            '" aria-label="' +
            esc(b.name) +
            '">' +
            letters
              .map(
                (c, k) =>
                  '<span class="cell"' +
                  cell(k) +
                  '><span class="v">' +
                  esc(c) +
                  '</span></span>',
              )
              .join('');
          for (let k = letters.length; k < rows * 3 - 2; k++)
            h += '<span class="cell"></span>';
          return (
            h +
            '<span class="cell info">' +
            tr('p.info4') +
            '</span><span class="cell info inv">' +
            ic('se') +
            '</span></h2>'
          );
        }
        if (v === 4)
          return (
            [4, 3, 2, 1]
              .map(
                (n) =>
                  '<span class="lay" style="--n:' +
                  n +
                  '" aria-hidden="true">V</span>',
              )
              .join('') +
            '<span class="lay solid" style="--n:0" aria-hidden="true">V</span><h2 class="rag">' +
            F(esc(two('p.rag')[0]), 0.7, 7) +
            F(esc(two('p.rag')[1] || ''), 0.92, 10) +
            '</h2>'
          );
        if (v === 5)
          return (
            '<h2 class="deaths">' +
            tr('p.deaths')
              .split('|')
              .map((w, k) =>
                F(
                  esc(w),
                  0.46 + k * 0.1,
                  5.6 + k * 0.5,
                  'dz',
                  '--k:' + (0.14 + k * 0.075).toFixed(3),
                ),
              )
              .join('') +
            two('p.fifth')
              .map((w) => F(esc(w), 0.93, 19, 'bg6'))
              .join('') +
            '</h2>'
          );
        const letters = Array.from(tr('p.elegy'));
        const n = letters.length;
        return (
          '<div class="rule"></div><h2 class="el" style="--rows:' +
          n +
          ';--stp:' +
          (70 / Math.max(1, n - 1)).toFixed(2) +
          '%" aria-label="' +
          esc(b.name) +
          '">' +
          letters
            .map(
              (c, k) =>
                '<span class="v" style="--i:' +
                k +
                ';--k:' +
                (0.1 + (0.77 * (k + 0.5)) / n).toFixed(3) +
                '">' +
                esc(c) +
                '</span>',
            )
            .join('') +
          '</h2><p class="wnote">' +
          esc(tr('p.note7', cap(spell(b.stories.length)))) +
          '</p>'
        );
      }
      const w = i - nb;
      if (w === 0)
        return (
          '<h2>' +
          F(esc(tr('characters')), 0.86, 9, 't8') +
          '</h2>' +
          F(
            String(K.ch.rows.length),
            0.4,
            22,
            'n8',
            '',
            ' aria-hidden="true"',
          ) +
          '<p class="wnote">' +
          esc(tr('p.note8')) +
          '</p>' +
          '<div class="cast" aria-hidden="true">' +
          K.ch.rows
            .slice(0, 7)
            .map((r, k) =>
              F(
                esc(r.name),
                0.84,
                6.6,
                'nm',
                '--k:' + (0.385 + (0.46 * (k + 0.5)) / 7).toFixed(3),
                EN,
              ),
            )
            .join('') +
          '</div>'
        );
      if (w === 1)
        return (
          '<div class="plan" aria-hidden="true">' +
          K.pl.rows
            .slice(0, 26)
            .map(
              (r, k) =>
                '<i' +
                (r.tone === 'bad' ? ' class="r"' : '') +
                ' style="--kx:' +
                (((k % 6) + 0.5) / 6).toFixed(3) +
                ';--ky:' +
                (0.09 + (0.5 * (Math.floor(k / 6) + 0.5)) / 5).toFixed(3) +
                '"></i>',
            )
            .join('') +
          '<span>' +
          tr('p.note9', K.pl.rows.length) +
          '</span></div><h2>' +
          F(esc(tr('places')), 0.9, 22, 't9') +
          '</h2>'
        );
      if (w === 2) {
        const pick =
          Data.plates.filter((r) => /chronometer/i.test(r.plate))[0] ||
          Data.plates[0];
        return (
          '<h2>' +
          F(esc(tr('items')), 0.9, 22, 't10') +
          '</h2>' +
          (pick
            ? '<figure class="plate"><img src="' +
              esc(asset(pick.plate)) +
              '" alt="" draggable="false"></figure>'
            : '') +
          '<p class="wnote">' +
          tr('p.note10', K.it.rows.length, cap(spell(Data.plates.length))) +
          '</p>' +
          F(
            String(K.it.rows.length),
            0.26,
            13,
            'n10',
            '',
            ' aria-hidden="true"',
          )
        );
      }
      if (w === 3)
        return (
          '<div class="rul"></div><div class="eras" aria-hidden="true">' +
          Data.eras
            .slice(0, 5)
            .map((e, k) =>
              F(
                shortSpan(e.span),
                0.74,
                11.5,
                'yr' + (k === 1 ? ' r' : ''),
                '--k:' + (0.085 + (0.5 * (k + 0.5)) / 5).toFixed(3),
              ),
            )
            .join('') +
          '</div><p class="wnote">' +
          esc(tr('p.note11')) +
          '</p><h2>' +
          F(esc(tr('timeline')), 0.78, 11, 't11') +
          '</h2>'
        );
      return (
        '<p class="pre">' +
        esc(tr('p.pre12')) +
        '</p><h2 class="rows">' +
        Data.authors
          .slice(0, 4)
          .map((a, k) =>
            F(
              esc(a.name),
              0.88,
              15,
              'au',
              '--k:' + (0.17 + (0.4 * (k + 0.5)) / 3).toFixed(3),
              EN,
            ),
          )
          .join('') +
        '</h2><div class="sq"></div><p class="wnote">' +
        tr('p.note12', Data.authors.length) +
        '</p>'
      );
    }
    function contHTML() {
      const r = Store.resume();
      if (!r) return '';
      const s = r.story;
      return (
        '<button type="button" class="cont" data-key="' +
        esc(s.key) +
        '" style="--f:' +
        r.f +
        '"><span><small>' +
        esc(tr(r.next ? 'w.next' : 'w.cont')) +
        ' · ' +
        esc(tr('vol')) +
        ' ' +
        ROM[s.bi] +
        (r.next ? '' : ' · ' + Math.round(r.f * 100) + '%') +
        '</small><b>' +
        esc(s.title) +
        '</b></span><u aria-hidden="true">' +
        ic('right') +
        '</u>' +
        (r.next ? '' : '<i><i></i></i>') +
        '</button>'
      );
    }
    function build() {
      built.wall = true;
      const K = Data.kinds;
      const B = Data.books;
      const nb = B.length;
      const evN = Data.eras.reduce((n, e) => n + e.events.length, 0);
      const lastRom = ROM[nb - 1] || String(nb);
      /* what each poster opens */
      DEFS = B.map((b, i) => ({
        go: ['vol', { bi: i }],
        name: b.name,
        over: tr('volume') + ' ' + ROM[i],
        capR: esc(tr('vol')) + ' ' + ROM[i] + ' / ' + lastRom + '<br>Thornus',
        capB:
          tr('w.nStories', b.stories.length) +
          (b.words ? '<br>' + tr('w.nWords', num(b.words)) : ''),
      })).concat([
        {
          go: ['list', { kind: 'ch' }],
          name: tr('characters'),
          over: tr('index'),
          capR: esc(tr('index')) + '<br>' + esc(tr('w.who')),
          capB: tr('w.dossiers', K.ch.rows.length),
        },
        {
          go: ['list', { kind: 'pl' }],
          name: tr('places'),
          over: tr('index'),
          capR: esc(tr('index')) + '<br>' + esc(tr('w.where')),
          capB: tr('w.placesN', K.pl.rows.length),
        },
        {
          go: ['list', { kind: 'it' }],
          name: tr('items'),
          over: tr('index'),
          capR: esc(tr('index')) + '<br>' + esc(tr('w.what')),
          capB: tr('w.objects', K.it.rows.length, Data.plates.length),
        },
        {
          go: ['time', {}],
          name: tr('timeline'),
          over: tr('index'),
          capR: esc(tr('index')) + '<br>' + esc(tr('w.when')),
          capB: tr('w.eras', Data.eras.length, evN),
        },
        {
          go: ['auth', {}],
          name: tr('authors'),
          over: tr('index'),
          capR: esc(tr('index')) + '<br>' + esc(tr('w.bywhom')),
          capB: tr('w.auth', Data.authors.length, Data.stories.length),
        },
      ]);
      const counts = [
        K.ch.rows.length,
        K.pl.rows.length,
        K.it.rows.length,
        Data.eras.length,
        Data.authors.length,
      ];
      const stats = Data.hasWords
        ? [
            [nb, tr('volumes')],
            [Data.stories.length, tr('stories')],
            [(Data.SUMW / 1000).toFixed(1) + 'k', tr('words')],
            [Math.round(Data.SUMW / WPM), tr('minutes')],
          ]
        : [
            [nb, tr('volumes')],
            [Data.stories.length, tr('stories')],
            [K.ch.rows.length, tr('characters').toLowerCase()],
            [K.pl.rows.length, tr('places').toLowerCase()],
          ];
      const display = themeSeg() + langSeg() + exitBtn();
      const welcome =
        '<section class="wel" aria-label="' +
        esc(tr('w.welcome')) +
        '"><p class="pl"><span>' +
        esc(tr('w.anth')) +
        '</span><span>' +
        esc(tr('w.city', nb)) +
        '</span></p>' +
        '<h1 class="big" lang="en">' +
        esc(tr('w.t1')) +
        '<br>' +
        esc(tr('w.t2')) +
        '<i>.</i></h1>' +
        '<p class="lead">' +
        tr('w.lead', Data.stories.length, nb) +
        '</p>' +
        '<div class="is">' +
        stats
          .map((s) => '<div><b>' + s[0] + '</b>' + esc(s[1]) + '</div>')
          .join('') +
        '</div>' +
        '<div class="r-wcont">' +
        contHTML() +
        '</div>' +
        '<div class="jump"><h3>' +
        esc(tr('w.read', cap(spell(nb)).toLowerCase())) +
        '</h3><div class="jv" style="grid-template-columns:repeat(' +
        Math.max(1, nb) +
        ',minmax(0,1fr))">' +
        B.map(
          (b, i) =>
            '<button type="button" class="tv" data-jump="' +
            i +
            '" style="' +
            tint(b) +
            '" aria-label="' +
            esc(tr('volume') + ' ' + ROM[i] + ': ' + b.name) +
            '">' +
            ROM[i] +
            '</button>',
        ).join('') +
        '</div>' +
        '<h3>' +
        esc(tr('w.explore')) +
        '</h3><div class="jw">' +
        DEFS.slice(nb)
          .map(
            (d, k) =>
              '<button type="button" data-jump="' +
              (nb + k) +
              '">' +
              esc(d.name) +
              '<b>' +
              counts[k] +
              '</b></button>',
          )
          .join('') +
        '</div>' +
        '<h3>' +
        esc(tr('w.display')) +
        '</h3><div class="dv">' +
        display +
        '</div>' +
        '<p class="down">' +
        esc(tr('w.below')) +
        '</p></div></section>';
      wall.innerHTML =
        welcome +
        DEFS.map((d, i) => {
          const cls = i < nb ? (i > 6 ? 1 : i + 1) : 8 + (i - nb);
          const col =
            i < nb ? ' style="--bg:' + B[i].bg + ';--ink:' + B[i].fg + '"' : '';
          return (
            '<section class="wp p' +
            cls +
            '" data-i="' +
            i +
            '"' +
            col +
            '><div class="front" data-peel="' +
            i +
            '" role="button" tabindex="0" aria-label="' +
            esc(tr('w.poster', d.over + ', ' + d.name)) +
            '">' +
            '<p class="cap ct"><span>From Serfs<br>and Frauds</span><span>' +
            d.capR +
            '</span></p>' +
            art(i, nb) +
            '<p class="cap cb"><span>' +
            d.capB +
            '</span><span>' +
            tr('w.tap') +
            ' <i>' +
            ic('se') +
            '</i></span></p><div class="curl"></div></div></section>'
          );
        }).join('');
      posters = $$('.wp', wall);
      panels = [].slice.call(wall.children);
      posters.forEach((p) => applyPeel(p, REST));
      rail.innerHTML = panels
        .map(
          (p, i) =>
            '<i class="' + (i === 1 || i === nb + 1 ? 'g' : '') + '"></i>',
        )
        .join('');
      rail.setAttribute('aria-valuemax', panels.length);
      cur = 0;
      syncControls();
    }
    /* fit every headline at its widest and heaviest setting, so nothing depends on pixel luck */
    function fit() {
      const W = wall.clientWidth;
      const H = wall.clientHeight;
      if (!W || !H) return;
      wall.style.setProperty('--wh', H + 'px');
      $$('[data-fit]', wall).forEach((f) => {
        const cs = win.getComputedStyle(f);
        const sm = parseFloat(cs.getPropertyValue('--smax')) || 150;
        const wm = parseFloat(cs.getPropertyValue('--wmax')) || 900;
        const ax = f.dataset.axis === 'h';
        f.style.fontSize = '100px';
        f.style.fontStretch = sm + '%';
        f.style.fontWeight = wm;
        const w = f.offsetWidth || 60;
        let fs = (100 * (ax ? H : W) * parseFloat(f.dataset.fit)) / w;
        fs = Math.min(fs, (parseFloat(f.dataset.cap) / 100) * (ax ? W : H));
        f.style.fontSize = fs.toFixed(1) + 'px';
        f.style.fontStretch = '';
        f.style.fontWeight = '';
      });
      tops = panels.map((p) => p.offsetTop);
      mark(true);
    }
    function applyPeel(p, v) {
      p.style.setProperty('--p', v.toFixed(4));
      p.style.setProperty(
        '--b',
        Math.max(0, (1 - v) * (v + 0.08) * 80).toFixed(2) + '%',
      );
    }
    function animPeel(i, a, b, cb) {
      const p = posters[i];
      const t0 = now();
      const dur = 620;
      const end = once(() => {
        applyPeel(p, b);
        cb();
      });
      const tick = () => {
        const k = clamp((now() - t0) / dur, 0, 1);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        applyPeel(p, a + (b - a) * e);
        if (k < 1) raf(tick);
        else end();
      };
      raf(tick);
      later(end, dur + 120);
    }
    /* poster i lifts away to show the screen underneath */
    function peelOpen(i, cb) {
      const p = posters[i];
      if (!p) {
        cb();
        return;
      }
      el.classList.add('top', 'peeling');
      p.classList.add('going');
      animPeel(i, REST, 0, () => {
        el.classList.remove('on', 'top', 'peeling');
        p.classList.remove('going');
        applyPeel(p, REST);
        running = false;
        cb();
      });
    }
    /* and is laid back down when the reader returns */
    function peelClose(i, cb) {
      const p = posters[i];
      if (!p) {
        cb();
        return;
      }
      el.classList.add('top', 'peeling');
      fit();
      setScroll(tops[i + 1] || 0);
      p.classList.add('going');
      applyPeel(p, 0);
      animPeel(i, 0, REST, () => {
        el.classList.remove('top', 'peeling');
        p.classList.remove('going');
        cb();
      });
    }
    function setScroll(v, want) {
      smooth(wall, v, want);
    }
    function mark(force) {
      const H = wall.clientHeight || 1;
      const mid = wall.scrollTop + H / 2;
      let i = 0;
      for (let k = 0; k < tops.length; k++) {
        if (tops[k] <= mid) i = k;
      }
      if (i !== cur || force) {
        cur = i;
        [].forEach.call(rail.children, (n, k) =>
          n.classList.toggle('on', k === i),
        );
        rail.setAttribute('aria-valuenow', i + 1);
        rail.setAttribute(
          'aria-valuetext',
          i ? DEFS[i - 1].name : tr('w.welcome'),
        );
        hint.classList.toggle('off', touched || i === 0);
        const top = Nav.top();
        if (top && top.name === 'home' && !eink()) Nav.refreshBar();
      }
    }
    /* the pointer drives the type; left alone, the type drifts by itself */
    const setT = (cx, cy) => {
      const r = wall.getBoundingClientRect();
      tx = clamp((cx - r.left) / (r.width || 1), 0, 1);
      ty = clamp((cy - r.top) / (r.height || 1), 0, 1);
      last = now();
      if (!touched && cur > 0) {
        touched = true;
        later(() => hint.classList.add('off'), 1800);
      }
    };
    function frame(id, ts) {
      if (!running || id !== loop) return;
      if (!el.classList.contains('on')) {
        running = false;
        return;
      }
      const still = reduce();
      if (!still && ts - last > 2200) {
        const s = ts / 1000;
        tx = 0.5 + 0.44 * Math.sin(s * 0.7);
        ty = 0.5 + 0.44 * Math.cos(s * 0.47);
      }
      const k = still ? 1 : 0.1;
      x += (tx - x) * k;
      y += (ty - y) * k;
      for (
        let i = Math.max(0, cur - 2);
        i <= Math.min(posters.length - 1, cur);
        i++
      ) {
        const ps = posters[i].style;
        ps.setProperty('--x', x.toFixed(4));
        ps.setProperty('--y', y.toFixed(4));
        ps.setProperty('--ax', (x * 2 - 1).toFixed(4));
        ps.setProperty('--ay', (y * 2 - 1).toFixed(4));
      }
      raf((u) => frame(id, u));
    }
    function start() {
      if (running) return;
      running = true;
      const id = ++loop;
      raf((u) => frame(id, u));
    }

    on(wall, 'pointermove', (e) => setT(e.clientX, e.clientY), {
      passive: true,
    });
    on(wall, 'pointerdown', (e) => setT(e.clientX, e.clientY), {
      passive: true,
    });
    on(
      wall,
      'touchmove',
      (e) => {
        const p = e.touches[0];
        if (p) setT(p.clientX, p.clientY);
      },
      { passive: true },
    );
    on(wall, 'scroll', () => mark(false), { passive: true });
    const openPoster = (i) => {
      const d = DEFS[i];
      if (d) Nav.go(d.go[0], Object.assign({}, d.go[1]), { poster: i });
    };
    on(wall, 'click', (e) => {
      const c = e.target.closest('[data-key]');
      if (c) {
        Nav.go('read', { key: c.dataset.key });
        return;
      }
      const j = e.target.closest('[data-jump]');
      if (j) {
        setScroll(tops[+j.dataset.jump + 1] || 0, true);
        return;
      }
      const p = e.target.closest('[data-peel]');
      if (p) {
        hint.classList.add('off');
        openPoster(+p.dataset.peel);
      }
    });
    on(wall, 'keydown', (e) => {
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        e.target.matches &&
        e.target.matches('[data-peel]')
      ) {
        e.preventDefault();
        openPoster(+e.target.dataset.peel);
      }
    });
    /* rail: drag to scrub through the posters */
    let drag = false;
    let pick = -1;
    const at = (cy) => {
      let best = 0;
      let bd = 1e9;
      [].forEach.call(rail.children, (n, k) => {
        const r = n.getBoundingClientRect();
        const d = Math.abs(cy - (r.top + r.height / 2));
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      return best;
    };
    const showBub = (cy) => {
      const k = at(cy);
      const r = el.getBoundingClientRect();
      if (k !== pick) {
        pick = k;
        setScroll(tops[k] || 0);
      }
      bub.innerHTML = k
        ? esc(DEFS[k - 1].name) + '<small>' + esc(DEFS[k - 1].over) + '</small>'
        : esc(tr('w.welcome')) + '<small>' + esc(tr('w.start')) + '</small>';
      bub.style.top = clamp(cy - r.top, 30, (r.height || 600) - 40) + 'px';
      bub.classList.add('on');
    };
    on(rail, 'pointerdown', (e) => {
      drag = true;
      pick = -1;
      try {
        rail.setPointerCapture(e.pointerId);
      } catch (_) {
        /* not capturable */
      }
      showBub(e.clientY);
      e.preventDefault();
    });
    on(rail, 'pointermove', (e) => {
      if (drag) showBub(e.clientY);
    });
    ['pointerup', 'pointercancel'].forEach((n) =>
      on(rail, n, () => {
        drag = false;
        bub.classList.remove('on');
      }),
    );
    on(rail, 'keydown', (e) => {
      const d =
        e.key === 'ArrowDown' || e.key === 'ArrowRight'
          ? 1
          : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
            ? -1
            : 0;
      if (d) {
        e.preventDefault();
        setScroll(tops[clamp(cur + d, 0, tops.length - 1)] || 0, true);
      }
    });
    on(win, 'resize', () => {
      if (el.classList.contains('on')) fit();
    });

    return {
      el,
      peelOpen,
      peelClose,
      jumpTo(i) {
        fit();
        setScroll(tops[i + 1] || 0);
      },
      enter(p, o) {
        const keep = o && o.keep ? wall.scrollTop : -1;
        if (!built.wall) build();
        const c = $('wcont');
        if (c) c.innerHTML = contHTML();
        fit();
        if (keep > -1) {
          wall.scrollTop = keep;
          mark(true);
        }
        start();
        fontsReady(() => {
          if (el.classList.contains('on')) fit();
        });
        later(() => {
          if (el.classList.contains('on')) fit();
        }, 1200);
      },
      shown() {
        start();
      },
      leave() {},
      toTop() {
        setScroll(0, true);
      },
      bar() {
        const o = {
          root: true,
          n: cur ? pad(cur) : '',
          t:
            cur && DEFS[cur - 1]
              ? '/ ' + posters.length + ' · ' + DEFS[cur - 1].name
              : BRAND,
        };
        if (Screens.intro.available())
          o.act = {
            label: tr('replay'),
            aria: tr('a.replay'),
            fn: () => Screens.intro.show(),
          };
        return o;
      },
    };
  })();

  /* ═════════════════════ Screen: Library, the e-ink home ═════════════════════ */
  Screens.lib = (() => {
    const el = $('sLib');
    const cover = (b) =>
      '<span class="cv cv' +
      ((b.bi % 7) + 1) +
      '" aria-hidden="true"><b>' +
      esc(tr('vol')) +
      ' ' +
      ROM[b.bi] +
      '</b><u>' +
      ROM[b.bi] +
      '</u><em>' +
      esc(b.name) +
      '</em></span>';
    function render() {
      const B = Data.books;
      const all = Data.stories;
      const K = Data.kinds;
      const readF =
        all.reduce((n, s) => n + Store.progress(s.key).f, 0) /
        Math.max(1, all.length);
      const evN = Data.eras.reduce((n, e) => n + e.events.length, 0);
      let h =
        '<div class="wrap lib"><header class="lhd"><h1>' +
        esc(tr('lib.title')) +
        '</h1><p>' +
        esc(tr('lib.sum', B.length, all.length)) +
        '<br>' +
        esc(tr('lib.pct', Math.round(readF * 100))) +
        '</p></header>';
      const r = Store.resume();
      const s = r ? r.story : all[0];
      if (s) {
        const f = r && !r.next ? r.f : 0;
        const left = s.words
          ? Math.max(1, Math.round((s.words * (1 - f)) / WPM))
          : 0;
        h +=
          '<button type="button" class="lnow" data-key="' +
          esc(s.key) +
          '">' +
          cover(s.book) +
          '<span><small>' +
          esc(tr(r ? (r.next ? 'w.next' : 'w.cont') : 'lib.start')) +
          '</small><b>' +
          esc(s.title) +
          '</b>' +
          '<em>' +
          esc(tr('vol') + ' ' + ROM[s.bi] + ' · ' + s.book.name) +
          '</em><span class="pb" style="--f:' +
          f +
          '"><i></i></span>' +
          '<span class="pc">' +
          Math.round(f * 100) +
          '%' +
          (left ? ' · ' + esc(tr('r.left', left)) : '') +
          '</span></span></button>';
      }
      h +=
        '<h2 class="lsec">' +
        esc(tr('lib.vols')) +
        '<span>' +
        B.length +
        '</span></h2><div class="shelf">' +
        B.map((b) => {
          const ps = b.stories.map((x) => Store.progress(x.key));
          const f = ps.reduce((n, p) => n + p.f, 0) / Math.max(1, ps.length);
          const state =
            f >= 1
              ? tr('readDone')
              : f > 0
                ? Math.round(f * 100) + '%'
                : tr('isNew');
          return (
            '<button type="button" class="cov" data-vol="' +
            b.bi +
            '" aria-label="' +
            esc(tr('volume') + ' ' + ROM[b.bi] + ': ' + b.name + ', ' + state) +
            '">' +
            cover(b) +
            '<span class="cdots" aria-hidden="true">' +
            ps
              .map(
                (p) =>
                  '<i class="' +
                  (p.done ? 'f' : p.at > 0 ? 'h' : '') +
                  '"></i>',
              )
              .join('') +
            '</span>' +
            '<span class="cmeta">' +
            esc(tr('w.nStories', b.stories.length)) +
            ' · <b>' +
            esc(state) +
            '</b></span></button>'
          );
        }).join('') +
        '</div>';
      const world = [
        ['list:ch', tr('characters'), tr('lib.dossiers'), K.ch.rows.length],
        ['list:pl', tr('places'), tr('lib.atlas'), K.pl.rows.length],
        ['list:it', tr('items'), tr('lib.objects'), K.it.rows.length],
        ['time', tr('timeline'), tr('t.events', evN), Data.eras.length],
        ['auth', tr('authors'), tr('lib.hands'), Data.authors.length],
      ];
      h +=
        '<h2 class="lsec">' +
        esc(tr('lib.world')) +
        '<span>' +
        world.length +
        '</span></h2><ul class="lw">' +
        world
          .map(
            (w) =>
              '<li><button type="button" data-open="' +
              w[0] +
              '"><span>' +
              esc(w[1]) +
              '<small>' +
              esc(w[2]) +
              '</small></span><u>' +
              w[3] +
              '</u>' +
              ic('chev') +
              '</button></li>',
          )
          .join('') +
        '</ul>';
      h +=
        '<h2 class="lsec">' +
        esc(tr('lib.device')) +
        '</h2><div class="dvr"><span>' +
        esc(tr('s.theme')) +
        '</span>' +
        themeSeg() +
        '</div>';
      if (langSeg())
        h +=
          '<div class="dvr"><span>' +
          esc(tr('s.lang')) +
          '</span>' +
          langSeg() +
          '</div>';
      if (exitBtn())
        h +=
          '<div class="dvr"><span>' +
          esc(tr('exit')) +
          '</span>' +
          exitBtn() +
          '</div>';
      el.innerHTML =
        h + '<p class="colo">' + esc(tr('lib.colo')) + '</p></div>';
      syncControls();
    }
    on(el, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.key) Nav.go('read', { key: b.dataset.key });
      else if (b.dataset.vol != null) Nav.go('vol', { bi: +b.dataset.vol });
      else if (b.dataset.open) {
        const o = b.dataset.open.split(':');
        Nav.go(o[0], o[1] ? { kind: o[1] } : {});
      }
    });
    return {
      el,
      scroller: () => el,
      enter() {
        render();
      },
      toTop() {
        el.scrollTop = 0;
        Stat.paint();
      },
      bar() {
        return { root: true, n: '', t: tr('lib.title') + ' · ' + BRAND };
      },
    };
  })();

  /* ═════════════════════ Screen: volume contents ═════════════════════ */
  Screens.vol = (() => {
    const el = $('sVol');
    function render(bi) {
      const b = Data.books[bi];
      const ss = b.stories;
      const nb = Data.books.length;
      const read =
        ss.reduce((n, s) => n + Store.progress(s.key).f, 0) /
        Math.max(1, ss.length);
      const stats =
        b.words && Data.hasWords
          ? [
              [ss.length, tr('stories')],
              [(b.words / 1000).toFixed(1) + 'k', tr('words')],
              [Math.round(b.words / WPM), tr('minutes')],
              [Math.round(read * 100) + '%', tr('read')],
            ]
          : [
              [ss.length, tr('stories')],
              [Math.round(read * 100) + '%', tr('read')],
            ];
      let h =
        '<div class="wrap"><header class="slab tv" style="' +
        tint(b) +
        '"><div class="pl"><span>' +
        BRAND +
        '</span><span>' +
        esc(tr('v.of', ROM[bi], ROM[nb - 1] || nb)) +
        '</span></div>' +
        '<div class="vn" aria-hidden="true">' +
        (bi + 1) +
        '</div><h1>' +
        esc(b.name) +
        '</h1>' +
        '<div class="is' +
        (stats.length === 2 ? ' c2' : '') +
        '">' +
        stats
          .map((s) => '<div><b>' + s[0] + '</b>' + esc(s[1]) + '</div>')
          .join('') +
        '</div></header>' +
        '<p class="vnote">' +
        tr((eink() ? 'v.noteE' : 'v.note') + (Data.hasWords ? '' : '0')) +
        '</p><ol class="stl">';
      ss.forEach((s, k) => {
        h += storyRow(s, k, [
          s.author,
          fmtDate(s.date),
          s.words ? num(s.words) + ' ' + tr('words') : '',
        ]);
      });
      h += '</ol>';
      const rel = ['ch', 'pl', 'it']
        .map((k) => [k, kindTitle(k), Data.count(k, bi)])
        .filter((r) => r[2]);
      const ev = Data.eventsIn(bi);
      if (rel.length || ev)
        h +=
          '<h2 class="sec">' +
          esc(tr('v.in')) +
          '</h2><div class="rel">' +
          rel
            .map(
              (r) =>
                '<button type="button" data-kind="' +
                r[0] +
                '"><b>' +
                r[2] +
                '</b>' +
                esc(r[1]) +
                '</button>',
            )
            .join('') +
          (ev
            ? '<button type="button" data-time="1"><b>' +
              ev +
              '</b>' +
              esc(tr('v.events')) +
              '</button>'
            : '') +
          '</div>';
      const nx = Data.books[bi + 1];
      const pv = Data.books[bi - 1];
      h +=
        '<nav class="pnav">' +
        (nx
          ? '<button type="button" class="pn2 nx" data-vol="' +
            (bi + 1) +
            '"><u>' +
            (bi + 2) +
            '</u><span><small>' +
            esc(tr('v.next', nx.stories.length)) +
            '</small><b>' +
            esc(nx.name) +
            '</b></span></button>'
          : '') +
        (pv
          ? '<button type="button" class="pn2" data-vol="' +
            (bi - 1) +
            '"><u>' +
            bi +
            '</u><span><small>' +
            esc(tr('v.prev')) +
            '</small><b>' +
            esc(pv.name) +
            '</b></span></button>'
          : '') +
        '</nav></div>';
      el.innerHTML = h;
    }
    on(el, 'click', (ev) => {
      const b = ev.target.closest('button');
      const top = Nav.top();
      if (!b || !top || top.name !== 'vol') return;
      const bi = top.params.bi;
      if (b.dataset.key) Nav.go('read', { key: b.dataset.key });
      else if (b.dataset.kind)
        Nav.go('list', { kind: b.dataset.kind, vol: bi });
      else if (b.dataset.time) Nav.go('time', { vol: bi });
      else if (b.dataset.vol)
        Nav.go('vol', { bi: +b.dataset.vol }, { replace: true });
    });
    return {
      el,
      scroller: () => el,
      poster: (p) => p.bi,
      enter(p) {
        p.bi = clamp(p.bi | 0, 0, Data.books.length - 1);
        render(p.bi);
      },
      bar(p) {
        return {
          n: ROM[p.bi],
          t: tr('volume') + ' · ' + Data.books[p.bi].name,
        };
      },
    };
  })();

  /* ───────── story text: loaded through options.loadText, cached per language ───────── */
  const Texts = (() => {
    const ok = new Map();
    const pending = new Map();
    const k = (s) => lang + ':' + s.key;
    return {
      peek: (s) => (ok.has(k(s)) ? ok.get(k(s)) : null),
      load(s) {
        const key = k(s);
        if (ok.has(key)) return Promise.resolve(ok.get(key));
        if (pending.has(key)) return pending.get(key);
        let p;
        try {
          if (typeof opts.loadText !== 'function')
            throw new Error('options.loadText is missing');
          p = Promise.resolve(opts.loadText(s.book.id, s.id, lang));
        } catch (e) {
          p = Promise.reject(e);
        }
        p = p.then(
          (text) => {
            pending.delete(key);
            if (typeof text !== 'string' || !text.trim())
              throw new Error('empty story text');
            ok.set(key, text);
            const n = countWords(text);
            if (n > 0 && !dead) {
              Store.learn(key, n);
              if (Data.byKey[s.key] && Data.byKey[s.key].words !== n) {
                Data.byKey[s.key].words = n;
                Data.tally();
              }
            }
            return text;
          },
          (e) => {
            pending.delete(key);
            throw e;
          },
        );
        pending.set(key, p);
        return p;
      },
      size: () => ok.size,
    };
  })();

  /* ───────── painted plates in e-ink: dithered to four greys on a canvas ───────── */
  const Plates = (() => {
    const cache = new Map();
    function dither(im, w) {
      const nw = im.naturalWidth;
      const nh = im.naturalHeight;
      if (!nw || !nh) return null;
      const W = Math.max(160, Math.min(nw, Math.round(w)));
      const H = Math.max(1, Math.round((W * nh) / nw));
      const c = doc.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext && c.getContext('2d');
      if (!g) return null;
      g.drawImage(im, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H);
      ditherPixels(d.data, W, H, 4);
      g.putImageData(d, 0, 0);
      return c.toDataURL('image/png');
    }
    return {
      /* swap every plate under `scope` for its dithered copy; falls back to a CSS grey filter */
      apply(scope, width) {
        if (!eink()) return;
        $$('img[data-plate]', scope).forEach((img) => {
          const src = img.getAttribute('data-plate');
          const w = width || img.clientWidth || root.clientWidth || 390;
          const key = src + '@' + Math.round(w / 40);
          if (cache.has(key)) {
            img.src = cache.get(key);
            return;
          }
          try {
            const im = new win.Image();
            im.onload = safe(() => {
              let url = null;
              try {
                url = dither(im, w);
              } catch (e) {
                url = null;
              }
              if (!url) return;
              cache.set(key, url);
              if (eink() && img.getAttribute('data-plate') === src)
                img.src = url;
            });
            im.src = src;
          } catch (e) {
            /* keep the filtered original */
          }
        });
      },
    };
  })();

  /* ═════════════════════ Screen: reader ═════════════════════ */
  Screens.read = (() => {
    const el = $('sRead');
    const stage = $('stage');
    const sheet = $('sheet');
    const clip = $('clip');
    const flow = $('flow');
    const ruler = $('ruler');
    const zones = $('zones');
    const g1 = $('gh1');
    const g2 = $('gh2');
    const P = Store.prefs;
    const LH = [1.42, 1.58, 1.8];
    const isOn = () => {
      const top = Nav.top();
      return !!top && top.name === 'read' && !Nav.busy;
    };

    function storyHTML(s, state, quiet) {
      const all = Data.stories;
      const b = s.book;
      const nx = all[s.i + 1];
      const pv = all[s.i - 1];
      const sib = b.stories;
      const facts = [
        [tr('r.author'), s.author],
        [tr('r.published'), fmtDate(s.date)],
      ];
      if (s.words)
        facts.push(
          [tr('r.length'), num(s.words) + ' ' + tr('words')],
          [tr('r.time'), minsLabel(s.words)],
        );
      let h =
        '<section class="poster' +
        (quiet ? '' : ' go') +
        '"><div class="pl"><span>' +
        BRAND +
        '</span><span>' +
        esc(tr('volume')) +
        ' ' +
        (s.bi + 1) +
        '<br>' +
        esc(b.name) +
        '</span></div>' +
        '<div class="pn" aria-hidden="true">' +
        pad(s.i + 1) +
        '</div>' +
        '<div class="bars" aria-hidden="true">' +
        sib
          .map(
            (a, k) =>
              '<i' +
              (a === s ? ' class="c"' : '') +
              ' style="--i:' +
              k +
              ';width:' +
              (Data.hasWords
                ? Math.max(3, (a.words / Data.MAXW) * 100).toFixed(1)
                : a === s
                  ? 100
                  : 62) +
              '%"></i>',
          )
          .join('') +
        '</div>' +
        '<div class="bcap">' +
        esc(tr('r.storyOf', s.ei + 1, sib.length)) +
        (s.words ? ' · <b>' + num(s.words) + '</b> ' + esc(tr('words')) : '') +
        '</div>' +
        '<h1>' +
        esc(s.title) +
        '</h1>' +
        '<div class="pm">' +
        facts
          .map(
            (f) =>
              '<div><small>' + esc(f[0]) + '</small>' + esc(f[1]) + '</div>',
          )
          .join('') +
        '</div>' +
        '<div class="pt">' +
        esc(tr('r.turn')) +
        '</div></section>';
      if (state.text == null) {
        if (state.error) {
          const hh = two('r.failH');
          return (
            h +
            '<section class="fail" role="alert"><h3>' +
            esc(hh[0]) +
            '<br>' +
            esc(hh[1] || '') +
            '<i>.</i></h3><p>' +
            esc(tr('r.failP', s.title)) +
            '</p>' +
            '<button type="button" class="pn2 nx" data-retry="1"><u aria-hidden="true">' +
            ic('right') +
            '</u><span><small>' +
            esc(tr('r.retrySub')) +
            '</small><b>' +
            esc(tr('r.retry')) +
            '</b></span></button></section>'
          );
        }
        const hh = two('r.loadH');
        return (
          h +
          '<section class="wait" role="status" aria-label="' +
          esc(tr('r.loading')) +
          '"><h3>' +
          esc(hh[0]) +
          '<br>' +
          esc(hh[1] || '') +
          '<i>.</i></h3><p>' +
          esc(tr('r.loadP', s.title)) +
          '</p>' +
          '<div class="ld" aria-hidden="true">' +
          [0, 1, 2, 3, 4].map((k) => '<i style="--i:' + k + '"></i>').join('') +
          '</div></section>'
        );
      }
      h += '<div class="body">' + markdownHTML(state.text) + '</div>';
      h +=
        '<section class="fin"><h3>' +
        esc(tr('r.end')) +
        '<i>.</i></h3><p>' +
        esc(tr('r.by', s.title, s.author, s.i + 1, all.length)) +
        '</p>';
      if (nx)
        h +=
          '<button type="button" class="pn2 nx" data-go="' +
          esc(nx.key) +
          '" data-dir="1"><u>' +
          pad(nx.i + 1) +
          '</u><span><small>' +
          esc(
            [
              tr('r.next'),
              nx.bi !== s.bi ? tr('volume') + ' ' + (nx.bi + 1) : '',
              minsLabel(nx.words),
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          '</small><b>' +
          esc(nx.title) +
          '</b></span></button>';
      if (pv)
        h +=
          '<button type="button" class="pn2" data-go="' +
          esc(pv.key) +
          '" data-dir="-1"><u>' +
          pad(pv.i + 1) +
          '</u><span><small>' +
          esc(tr('r.prev')) +
          '</small><b>' +
          esc(pv.title) +
          '</b></span></button>';
      return h + '</section>';
    }

    /* pagination (CSS columns; place is kept as a character offset) */
    let cur = null;
    let ready = false;
    let failed = false;
    let seq = 0;
    let page = 0;
    let pages = 1;
    let step = 0;
    let anchor = 0;
    let total = 1;
    let nodes = [];
    let starts = [];
    let rng = null;
    let bodyStart = 0;
    let turns = 0;
    let flashing = false;
    let ghostOf = '';
    function indexText() {
      nodes = [];
      starts = [];
      total = 0;
      bodyStart = 0;
      const body = flow.querySelector('.body');
      const tw = doc.createTreeWalker(flow, 4, null);
      let n = tw.nextNode();
      while (n) {
        const len = n.nodeValue.length;
        if (len) {
          if (body && !bodyStart && body.contains(n)) bodyStart = total;
          nodes.push(n);
          starts.push(total);
          total += len;
        }
        n = tw.nextNode();
      }
      total = Math.max(1, total);
      try {
        rng = doc.createRange();
      } catch (e) {
        rng = null;
      }
    }
    function rectOf(o) {
      if (!rng || !nodes.length || typeof rng.getClientRects !== 'function')
        return null;
      o = Math.min(total - 1, Math.max(0, o | 0));
      const probe = (at) => {
        let lo = 0;
        let hi = nodes.length - 1;
        while (lo < hi) {
          const m = (lo + hi + 1) >> 1;
          if (starts[m] <= at) lo = m;
          else hi = m - 1;
        }
        rng.setStart(nodes[lo], at - starts[lo]);
        rng.setEnd(nodes[lo], at - starts[lo] + 1);
        const rs = rng.getClientRects();
        for (let i = 0; i < rs.length; i++)
          if (rs[i].width > 0 || rs[i].height > 0) return rs[i];
        return null;
      };
      try {
        for (let k = 0; k < 24 && o + k < total; k++) {
          const r = probe(o + k);
          if (r) return r;
        }
        for (let k = 1; k < 24 && o - k >= 0; k++) {
          const r = probe(o - k);
          if (r) return r;
        }
      } catch (e) {
        /* detached node: fall back to arithmetic */
      }
      return null;
    }
    const colOf = (o) => {
      const r = rectOf(o);
      if (!r || !(step > 0)) return null;
      return Math.max(
        0,
        Math.floor((r.left - flow.getBoundingClientRect().left + 2) / step),
      );
    };
    function search(pred, fb) {
      let lo = 0;
      let hi = total - 1;
      if (pred(0) == null) return fb;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        const v = pred(m);
        if (v == null) return fb;
        if (v) hi = m;
        else lo = m + 1;
      }
      return lo;
    }
    const firstCharOfPage = (k) =>
      k <= 0
        ? 0
        : k >= pages
          ? total
          : search(
              (o) => {
                const c = colOf(o);
                return c == null ? null : c >= k;
              },
              Math.round((total * k) / pages),
            );
    const pageOfChar = (o) => {
      if (o <= 0) return 0;
      const c = colOf(o);
      return Math.min(
        pages - 1,
        Math.max(
          0,
          c == null ? Math.floor(Math.min(0.9999, o / total) * pages) : c,
        ),
      );
    };
    function setX(anim) {
      flow.classList.toggle('noanim', !anim || reduce() || eink());
      flow.style.transform = 'translate3d(' + -page * step + 'px,0,0)';
      if (!anim) reflow(flow);
    }
    /* e-ink ghosting: a partial refresh leaves the last page (and a trace of the one before) behind */
    function clearGhosts() {
      g1.classList.remove('g1');
      g2.classList.remove('g2');
    }
    function ghostTurn(prev) {
      const id = (cur ? cur.key : '') + ':' + ready + ':' + failed;
      if (ghostOf !== id) {
        g1.innerHTML = g2.innerHTML = flow.innerHTML;
        ghostOf = id;
        clearGhosts();
      }
      if (g1.classList.contains('g1')) {
        g2.style.transform = g1.style.transform;
        g2.classList.add('g2');
      }
      g1.style.transform = 'translate3d(' + -prev * step + 'px,0,0)';
      g1.classList.add('g1');
    }
    function layout() {
      if (!cur) return;
      const pw = Math.floor(
        $('clipw').clientWidth || (root.clientWidth || 390) - 34,
      );
      const ch = Math.floor(
        clip.clientHeight || (root.clientHeight || 700) - 130,
      );
      root.style.setProperty('--pw', pw + 'px');
      root.style.setProperty('--fh', Math.max(120, ch) + 'px');
      /* a wide screen takes several columns to the page (a page is still one
         screen), so the text sits across it and not in a strip down the left */
      let em = P.fs;
      try {
        const bodyEl = flow.querySelector('.body');
        em = parseFloat(getComputedStyle(bodyEl || flow).fontSize) || P.fs;
      } catch (e) {
        /* keep the setting */
      }
      const perPage = Math.max(1, Math.min(3, Math.floor(pw / (em * 38))));
      root.style.setProperty('--cols', String(perPage));
      root.style.setProperty('--cw', Math.floor(pw / perPage) + 'px');
      if (perPage > 1) root.setAttribute('data-cols', String(perPage));
      else root.removeAttribute('data-cols');
      step = pw;
      flow.classList.add('noanim');
      flow.style.transform = 'translate3d(0,0,0)';
      clearGhosts();
      let cols = Math.max(1, Math.round(flow.scrollWidth / step));
      const lc = colOf(total - 1);
      if (lc != null) cols = lc + 1;
      const was = pages;
      pages = Math.max(2, cols);
      page = pageOfChar(anchor);
      setX(false);
      buildRuler(was !== pages);
      ui();
    }
    /* ruler: one unit per page, five ticks to the unit */
    let ruledFor = 0;
    function buildRuler(force) {
      if (!force && ruledFor === pages) return;
      ruledFor = pages;
      const n = pages;
      const sub = n > 24 ? 2 : 5;
      let ticks = '';
      for (let k = 0; k <= n * sub; k++) {
        const px = ((k / (n * sub)) * 100).toFixed(3) + '%';
        ticks +=
          '<line x1="' +
          px +
          '" x2="' +
          px +
          '" y1="' +
          (k % sub === 0 ? 0 : 10) +
          '" y2="18"/>';
      }
      $('ticks').innerHTML = ticks;
      const each = n <= 9 ? 1 : n <= 18 ? 2 : n <= 45 ? 5 : 10;
      let labs = '';
      for (let i = 0; i < n; i++)
        if (i % each === 0 || (i === n - 1 && i % each > each / 2))
          labs +=
            '<i data-i="' +
            i +
            '" style="left:' +
            ((i / n) * 100).toFixed(3) +
            '%">' +
            (i + 1) +
            '</i>';
      $('labs').innerHTML = labs;
      $('cur').style.width = 100 / n + '%';
    }
    function ui() {
      if (!cur) return;
      const n = pages;
      const all = Data.stories;
      $('cur').style.left = (page / n) * 100 + '%';
      $$('i', $('labs')).forEach((i) =>
        i.classList.toggle('c', +i.dataset.i === page),
      );
      $('lp').textContent = page + 1 + '/' + n;
      const at = firstCharOfPage(page);
      const f = ready
        ? clamp((at - bodyStart) / Math.max(1, total - bodyStart), 0, 1)
        : 0;
      const ml = ((cur.words || 0) * (1 - f)) / WPM;
      const leftTxt = !ready
        ? failed
          ? ''
          : '…'
        : page >= n - 1
          ? tr('r.done')
          : !cur.words
            ? ''
            : ml < 0.75
              ? tr('r.lt1')
              : tr('r.left', Math.round(ml));
      $('lm').textContent = leftTxt;
      ruler.setAttribute('aria-valuemax', n);
      ruler.setAttribute('aria-valuenow', page + 1);
      ruler.setAttribute('aria-valuetext', tr('a.pageOf', page + 1, n));
      $('sPv').disabled = !all[cur.i - 1];
      $('sNx').disabled = !all[cur.i + 1];
      /* device status line: location, percent, time left */
      $('headT').textContent = cur.title;
      $('headC').textContent = Stat.clock();
      if (eink()) {
        const LOC = 128;
        const locs = Math.max(1, Math.ceil((total - bodyStart) / LOC));
        const loc = clamp(
          Math.floor(Math.max(0, at - bodyStart) / LOC) + 1,
          1,
          locs,
        );
        Stat.set(
          ready
            ? tr('r.loc', num(loc), num(locs))
            : tr('a.pageOf', page + 1, n),
          ready ? Math.round((n > 1 ? page / (n - 1) : 0) * 100) + '%' : '',
          leftTxt,
        );
      }
      /* have the next story ready before the last page is turned */
      if (ready && page >= n - 2 && all[cur.i + 1])
        Texts.load(all[cur.i + 1]).catch(() => {});
    }
    /* the place is written through to the Store on every turn, so it survives a reload */
    const persist = () => {
      if (cur && ready)
        Store.setPos(cur.key, anchor, pages > 1 ? page / (pages - 1) : 0, lang);
    };
    function go(n, anim) {
      n = Math.min(pages - 1, Math.max(0, n));
      if (n === page || flashing) return;
      const commit = () => {
        page = n;
        setX(anim !== false);
        anchor = firstCharOfPage(page);
        persist();
        ui();
      };
      if (eink()) {
        turns++;
        if (turns % FULL_REFRESH_EVERY === 0) {
          /* every Nth turn the whole panel refreshes and the ghosts are gone */
          if (reduce()) {
            clearGhosts();
            commit();
            return;
          }
          flashing = true;
          Eink.full(
            () => {
              clearGhosts();
              commit();
            },
            () => {
              flashing = false;
            },
          );
          return;
        }
        ghostTurn(page);
      }
      commit();
    }
    /* chapters slide like posters on a rail (Swiss) or arrive with a full refresh (e-ink) */
    let sliding = false;
    function slide(dir, mid) {
      if (eink()) {
        if (!dir) {
          mid();
          return;
        }
        flashing = true;
        turns = 0;
        Eink.full(mid, () => {
          flashing = false;
        });
        return;
      }
      if (!dir || reduce() || sliding) {
        mid();
        return;
      }
      sliding = true;
      sheet.style.transition = 'transform .22s cubic-bezier(.6,0,.9,.3)';
      sheet.style.transform = 'translate3d(' + -dir * 104 + '%,0,0)';
      later(() => {
        try {
          mid();
        } catch (e) {
          report(e);
        }
        sheet.style.transition = 'none';
        sheet.style.transform = 'translate3d(' + dir * 104 + '%,0,0)';
        reflow(sheet);
        sheet.style.transition = 'transform .34s cubic-bezier(.16,1,.3,1)';
        sheet.style.transform = 'translate3d(0,0,0)';
        later(() => {
          sliding = false;
          sheet.style.transition = '';
          sheet.style.transform = '';
        }, 350);
      }, 230);
    }
    function turn(d) {
      if (!cur || sliding || flashing) return;
      const all = Data.stories;
      if (d > 0 && page >= pages - 1) {
        const s = all[cur.i + 1];
        if (s) openStory(s.key, { dir: 1, restart: true });
        return;
      }
      if (d < 0 && page <= 0) {
        const s = all[cur.i - 1];
        if (s) openStory(s.key, { dir: -1, end: true });
        return;
      }
      go(page + d);
    }
    /* put a story on the page: its text if we have it, else the loading page, else the error page */
    function render(s, state, opt, arrived) {
      const wasPage = page;
      ready = state.text != null;
      failed = !!state.error;
      flow.classList.add('noanim');
      flow.innerHTML = storyHTML(s, state, arrived);
      $('railT').innerHTML =
        '<b>' +
        esc(s.title) +
        '</b><i></i>' +
        esc(tr('vol')) +
        ' ' +
        (s.bi + 1) +
        ' ' +
        esc(s.book.name);
      indexText();
      ghostOf = '';
      /* a finished story reopens at its first page; an unfinished one where it was left */
      const r = Store.rec(s.key);
      const fresh = opt.restart || !r || (r.d && r.f >= 1);
      if (!ready) anchor = 0;
      else if (opt.end) anchor = total - 1;
      else if (fresh) anchor = arrived && wasPage > 0 ? bodyStart : 0;
      else
        anchor =
          r.l && r.l !== lang
            ? Math.round(r.f * (total - 1))
            : clamp(r.a | 0, 0, total - 1);
      pages = 1;
      page = 0;
      layout();
      if (ready) {
        if (opt.end) anchor = firstCharOfPage(page);
        persist();
      }
    }
    function show(s, opt) {
      const mine = ++seq;
      const have = Texts.peek(s);
      if (have != null) {
        render(s, { text: have }, opt, false);
        return;
      }
      render(s, {}, opt, false);
      Texts.load(s).then(
        (text) => {
          if (!dead && mine === seq && cur === s) {
            render(s, { text }, opt, true);
            Nav.refreshBar();
          }
        },
        (err) => {
          if (!dead && mine === seq && cur === s) {
            report(err);
            render(s, { error: err }, opt, true);
          }
        },
      );
    }
    function openStory(key, opt) {
      opt = opt || {};
      const all = Data.stories;
      const s = Data.byKey[key] || all[0];
      if (!s || sliding || flashing) return;
      slide(
        opt.still
          ? 0
          : cur && cur !== s
            ? opt.dir || (s.i > cur.i ? 1 : -1)
            : 0,
        () => {
          const changed = cur !== s;
          cur = s;
          show(s, opt);
          /* keep the stack, the bar and the host pointing at the story now on screen */
          const top = Nav.top();
          if (top && top.name === 'read') {
            top.params.key = s.key;
            const below = Nav.stack[Nav.stack.length - 2];
            if (below && below.name === 'vol' && below.params.bi !== s.bi) {
              below.params.bi = s.bi;
              below.scroll = 0;
            }
            Nav.refreshBar();
            if (changed && !opt.still) emit(true, false, false);
          }
        },
      );
    }

    /* settings */
    function apply() {
      root.setAttribute('data-mode', P.mode);
      root.setAttribute('data-body', P.body);
      root.setAttribute('data-ebody', P.ebody);
      root.style.setProperty('--fs', P.fs + 'px');
      root.style.setProperty('--lh', String(LH[P.lh] || LH[1]));
      $('oFs').textContent = P.fs;
      $$('button[data-v]', $('set')).forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          String(P[b.dataset.p]) === b.dataset.v ? 'true' : 'false',
        ),
      );
    }
    const closeSet = () => root.classList.remove('set');
    const closeMenu = () => root.classList.remove('menu', 'set');
    const openMenu = () => {
      if (eink()) root.classList.add('menu');
    };
    on($('set'), 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.classList.contains('r-sPv') || b.classList.contains('r-sNx')) {
        const d = b.classList.contains('r-sNx') ? 1 : -1;
        const s = cur && Data.stories[cur.i + d];
        closeMenu();
        if (s) openStory(s.key, { dir: d });
        return;
      }
      const k = b.dataset.p;
      if (!k) return;
      if (k === 'fs')
        P.fs = Math.min(24, Math.max(16, P.fs + (+b.dataset.d || 0)));
      else if (k === 'lh') P.lh = clamp(+b.dataset.v | 0, 0, 2);
      else P[k] = b.dataset.v;
      apply();
      Store.savePrefs();
      if (k !== 'mode') layout();
    });
    on($('scrim'), 'click', closeSet);
    on(zones, 'click', () => {
      zones.classList.remove('on');
      Store.setHint('zones');
    });
    const hintZones = () => {
      /* pages no longer turn on a tap, so there are no zones to explain */
      zones.classList.remove('on');
    };

    /* input: tap or swipe to turn, drag the ruler, wheel, keys */
    let g = null;
    on(stage, 'pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      g = {
        x: ev.clientX,
        y: ev.clientY,
        t: Date.now(),
        btn: !!(ev.target.closest && ev.target.closest('button')),
      };
    });
    const pend = (ev) => {
      if (!g) return;
      const dx = ev.clientX - g.x;
      const dy = ev.clientY - g.y;
      const dt = Date.now() - g.t;
      const o = g;
      g = null;
      if (ev.type === 'pointercancel' || o.btn || !isOn()) return;
      /* dragging with a mouse selects text; only touch and pen swipe pages */
      if (
        ev.pointerType === 'mouse' &&
        (Math.abs(dx) > 10 || Math.abs(dy) > 10)
      )
        return;
      /* a swipe turns the page: sideways like a book, or up and down like
         scrolling. A tap never does. */
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 900) {
        closeMenu();
        turn(dx < 0 ? 1 : -1);
        return;
      }
      if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx) * 1.4 && dt < 900) {
        closeMenu();
        turn(dy < 0 ? 1 : -1);
        return;
      }
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10 || dt > 650) return;
      let sel = '';
      try {
        sel = String(win.getSelection() || '');
      } catch (e) {
        sel = '';
      }
      if (sel.trim() && ev.pointerType === 'mouse') return;
      if (eink()) {
        /* on the device a tap only shows or hides the menu */
        if (root.classList.contains('menu') || root.classList.contains('set'))
          closeMenu();
        else openMenu();
      }
    };
    $$('.r-pg', root).forEach((b) =>
      on(b, 'click', () => {
        if (isOn()) turn(+b.dataset.d || 1);
      }),
    );
    on(stage, 'pointerup', pend);
    on(stage, 'pointercancel', pend);
    on(flow, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.go)
        openStory(b.dataset.go, { restart: true, dir: +b.dataset.dir || 1 });
      else if (b.dataset.retry && cur) show(cur, { restart: false });
    });
    let rd = false;
    const scrub = (ev) => {
      const r = ruler.getBoundingClientRect();
      if (!r.width) return;
      go(
        Math.floor(
          Math.min(0.9999, Math.max(0, (ev.clientX - r.left) / r.width)) *
            pages,
        ),
        false,
      );
      ui();
    };
    on(ruler, 'pointerdown', (ev) => {
      rd = true;
      try {
        ruler.setPointerCapture(ev.pointerId);
      } catch (e) {
        /* not capturable */
      }
      scrub(ev);
    });
    on(ruler, 'pointermove', (ev) => {
      if (rd) scrub(ev);
    });
    ['pointerup', 'pointercancel'].forEach((n) =>
      on(ruler, n, () => {
        rd = false;
      }),
    );
    on(ruler, 'keydown', (ev) => {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (d && isOn()) {
        ev.preventDefault();
        ev.stopPropagation();
        go(page + d);
      }
    });
    let wheelAt = 0;
    on(
      stage,
      'wheel',
      (ev) => {
        const d =
          Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
        if (Math.abs(d) < 8) return;
        const ts = Date.now();
        if (ts - wheelAt < 300) return;
        wheelAt = ts;
        turn(d > 0 ? 1 : -1);
      },
      { passive: true },
    );
    on(doc, 'keydown', (ev) => {
      if (
        !isOn() ||
        Screens.intro.isActive() ||
        ev.altKey ||
        ev.ctrlKey ||
        ev.metaKey
      )
        return;
      const k = ev.key;
      const tag = ev.target && ev.target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (ev.target && ev.target.isContentEditable)
      )
        return;
      if (k === 'Escape') {
        if (root.classList.contains('set') || root.classList.contains('menu'))
          closeMenu();
        else openMenu();
        return;
      }
      if (tag === 'BUTTON' && (k === ' ' || k === 'Enter')) return;
      let d = 0;
      if (
        k === 'ArrowRight' ||
        k === 'PageDown' ||
        k === 'ArrowDown' ||
        (k === ' ' && !ev.shiftKey)
      )
        d = 1;
      else if (
        k === 'ArrowLeft' ||
        k === 'PageUp' ||
        k === 'ArrowUp' ||
        (k === ' ' && ev.shiftKey)
      )
        d = -1;
      else if (k === 'Home') {
        go(0);
        ev.preventDefault();
        return;
      } else if (k === 'End') {
        go(pages - 1);
        ev.preventDefault();
        return;
      }
      if (d) {
        ev.preventDefault();
        turn(d);
      }
    });
    let rsT = 0;
    const relayout = () => {
      cancel(rsT);
      rsT = later(() => {
        if (!sliding && !flashing && el.classList.contains('on') && !Nav.busy)
          layout();
      }, 90);
    };
    on(win, 'resize', relayout);
    try {
      if (win.ResizeObserver) {
        const ro = new win.ResizeObserver(safe(relayout));
        ro.observe(stage);
        observers.push(ro);
      }
    } catch (e) {
      /* no ResizeObserver */
    }
    fontsReady(relayout);
    apply();

    return {
      el,
      poster: (p) => (Data.byKey[p.key] || Data.stories[0]).bi,
      enter(p, o) {
        closeMenu();
        sliding = false;
        flashing = false;
        turns = 0;
        sheet.style.transition = sheet.style.transform = '';
        hintZones();
        openStory(p.key, {
          still: true,
          restart: !!p.restart && !(o && o.keep),
        });
      },
      shown() {
        if (cur) layout();
      },
      leave() {
        closeMenu();
        persist();
        zones.classList.remove('on');
      },
      /* the theme changed under the page: same story, same place, new type */
      retheme() {
        closeMenu();
        hintZones();
        turns = 0;
        ghostOf = '';
        if (cur) layout();
      },
      stat() {
        ui();
      },
      bar(p) {
        const all = Data.stories;
        const s = Data.byKey[p.key] || all[0];
        return {
          n: pad(s.i + 1),
          t: '/ ' + all.length,
          a: tr('contents'),
          loc: () => Nav.go('vol', { bi: s.bi }),
          act: {
            label: 'Aa',
            aria: tr('a.settings'),
            fn: () => root.classList.toggle('set'),
          },
        };
      },
      state: () => ({
        key: cur && cur.key,
        page,
        pages,
        anchor,
        ready,
        failed,
        turns,
      }),
      turn,
      go,
      applyPrefs: apply,
    };
  })();

  /* ═════════════════════ Screen: index browser (characters, places, items) ═════════════════════ */
  Screens.list = (() => {
    const el = $('sList');
    let P = null;
    let shownIds = [];
    const filtered = () => {
      const K = Data.kinds[P.kind];
      const q = str(P.q).trim().toLowerCase();
      return K.rows.filter(
        (r) =>
          (P.vol == null || P.vol < 0 || r.vol === P.vol) &&
          (!P.cat || r.cat === P.cat) &&
          (!q || r.hay.indexOf(q) > -1),
      );
    };
    function rowsHTML() {
      const K = Data.kinds[P.kind];
      const rs = filtered();
      shownIds = rs.map((r) => r.i);
      let h =
        '<p class="lcount num" aria-live="polite">' +
        esc(
          tr(
            'l.count',
            rs.length,
            K.rows.length,
            kindTitle(P.kind).toLowerCase(),
          ),
        ) +
        (P.vol > -1 ? ' · ' + esc(tr('volume')) + ' ' + ROM[P.vol] : '') +
        (P.cat ? ' · ' + esc(P.cat) : '') +
        '</p>';
      if (!rs.length)
        return (
          h +
          '<div class="empty">' +
          esc(tr('l.none')) +
          '<button type="button" data-clear="1">' +
          esc(tr('l.clear')) +
          '</button></div>'
        );
      return (
        h +
        '<div class="lrows">' +
        rs
          .map(
            (r) =>
              '<button type="button" class="er" data-i="' +
              r.i +
              '"><u>' +
              pad(r.i + 1) +
              '</u><div><h3>' +
              esc(r.name) +
              '</h3><p>' +
              esc(r.sub) +
              (r.cat ? ' · ' + esc(r.cat) : '') +
              '</p>' +
              (r.status
                ? '<p class="sx ' + r.tone + '">' + esc(r.status) + '</p>'
                : r.owner
                  ? '<p class="sx unk">' + esc(r.owner) + '</p>'
                  : '') +
              '</div>' +
              volChip(r.vol) +
              (r.plate
                ? '<img src="' +
                  esc(asset(r.plate)) +
                  '" data-plate="' +
                  esc(asset(r.plate)) +
                  '" alt="' +
                  esc(tr('l.plate', r.name)) +
                  '" loading="lazy">'
                : '') +
              '</button>',
          )
          .join('') +
        '</div>'
      );
    }
    function chipsHTML() {
      const K = Data.kinds[P.kind];
      let h =
        '<div class="chips" role="group" aria-label="' +
        esc(tr('l.byVol')) +
        '"><button type="button" class="chip" data-vol="-1" aria-pressed="' +
        !(P.vol > -1) +
        '">' +
        esc(tr('l.all')) +
        '<b>' +
        K.rows.length +
        '</b></button>' +
        Data.books
          .map((b, bi) => {
            const n = Data.count(P.kind, bi);
            return n
              ? '<button type="button" class="chip" data-vol="' +
                  bi +
                  '" aria-pressed="' +
                  (P.vol === bi) +
                  '" aria-label="' +
                  esc(tr('volume') + ' ' + ROM[bi] + ', ' + b.name + ', ' + n) +
                  '"><i style="--bg:' +
                  b.bg +
                  '"></i>' +
                  ROM[bi] +
                  '<b>' +
                  n +
                  '</b></button>'
              : '';
          })
          .join('') +
        '</div>';
      const cats = [];
      K.rows.forEach((r) => {
        if (r.cat && cats.indexOf(r.cat) < 0) cats.push(r.cat);
      });
      if (cats.length)
        h +=
          '<div class="chips" role="group" aria-label="' +
          esc(tr('l.byCat')) +
          '">' +
          cats
            .map(
              (c) =>
                '<button type="button" class="chip" data-cat="' +
                esc(c) +
                '" aria-pressed="' +
                (P.cat === c) +
                '">' +
                esc(c) +
                '</button>',
            )
            .join('') +
          '</div>';
      return h;
    }
    function render() {
      const K = Data.kinds[P.kind];
      el.innerHTML =
        '<div class="wrap"><header class="lhead"><div class="pl t14"><span>' +
        esc(tr('index')) +
        '</span><span>' +
        esc(tr('l.entries', K.rows.length)) +
        '</span></div>' +
        '<h1 class="big">' +
        esc(kindTitle(P.kind)) +
        '<i>.</i></h1></header>' +
        '<div class="lsearch"><input class="r-lq" type="search" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
        esc(tr('l.search', tr('l.hint.' + P.kind))) +
        '" aria-label="' +
        esc(tr('l.search', kindTitle(P.kind))) +
        '" value="' +
        esc(P.q || '') +
        '"></div>' +
        '<div class="r-lchips">' +
        chipsHTML() +
        '</div><div class="r-lrows">' +
        rowsHTML() +
        '</div></div>';
      Plates.apply(el);
    }
    const refresh = (chips) => {
      if (chips) $('lchips').innerHTML = chipsHTML();
      $('lrows').innerHTML = rowsHTML();
      Plates.apply(el);
      Stat.tick();
    };
    on(el, 'input', (ev) => {
      if (ev.target.classList.contains('r-lq') && P) {
        P.q = ev.target.value;
        refresh(false);
      }
    });
    on(el, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b || !P) return;
      if (b.dataset.vol != null) {
        P.vol = +b.dataset.vol;
        refresh(true);
        emit(true, false, false);
      } else if (b.dataset.cat != null) {
        P.cat = P.cat === b.dataset.cat ? '' : b.dataset.cat;
        refresh(true);
        emit(true, false, false);
      } else if (b.dataset.clear) {
        P.vol = -1;
        P.cat = '';
        P.q = '';
        const q = $('lq');
        if (q) q.value = '';
        refresh(true);
        emit(true, false, false);
      } else if (b.dataset.i != null)
        Nav.go('dos', { kind: P.kind, i: +b.dataset.i, ids: shownIds.slice() });
    });
    return {
      el,
      scroller: () => el,
      poster: (p) => Data.books.length + ['ch', 'pl', 'it'].indexOf(p.kind),
      enter(p) {
        if (!Data.kinds[p.kind]) p.kind = 'ch';
        if (p.vol == null) p.vol = -1;
        if (!Data.kinds[p.kind].rows.some((r) => r.cat === p.cat)) p.cat = '';
        P = p;
        render();
      },
      bar(p) {
        const K = Data.kinds[p.kind];
        return {
          n: String(K.rows.length),
          t:
            kindTitle(p.kind) +
            (p.vol > -1
              ? ' · ' + tr('volume') + ' ' + ROM[p.vol]
              : ' · ' + tr('index')),
        };
      },
    };
  })();

  /* painted plates, full screen (turned on its side on a phone so it fills the glass) */
  const Zoom = (() => {
    const el = $('zoom');
    const img = $('zImg');
    const size = () => {
      const W = el.clientWidth || 390;
      const H = el.clientHeight || 700;
      const R = 1024 / 559;
      const rot = H > W;
      el.classList.toggle('rot', rot);
      img.style.width =
        Math.floor(rot ? Math.min(H, W * R) : Math.min(W, H * R)) + 'px';
    };
    const close = () => el.classList.remove('on');
    on(el, 'click', close);
    on(win, 'resize', () => {
      if (el.classList.contains('on')) size();
    });
    on(doc, 'keydown', (ev) => {
      if (ev.key === 'Escape' && el.classList.contains('on')) close();
    });
    return {
      open(src, name) {
        img.src = src;
        img.setAttribute('data-plate', src);
        img.alt = tr('l.plate', name);
        $('zCap').textContent = name;
        el.classList.add('on');
        size();
        Plates.apply(
          el,
          Math.min(
            900,
            Math.max(el.clientWidth || 390, el.clientHeight || 700),
          ),
        );
      },
      close,
    };
  })();

  /* ═════════════════════ Screen: dossier ═════════════════════ */
  Screens.dos = (() => {
    const el = $('sDos');
    let P = null;
    function render() {
      const K = Data.kinds[P.kind];
      const r = K.rows[P.i];
      const ids = P.ids && P.ids.length ? P.ids : K.rows.map((x) => x.i);
      const at = ids.indexOf(r.i);
      const pv = at > 0 ? K.rows[ids[at - 1]] : null;
      const nx = at > -1 && at < ids.length - 1 ? K.rows[ids[at + 1]] : null;
      const refs = Data.refs(r);
      const one = kindOne(P.kind);
      let h =
        '<article class="wrap dz"><div class="pl t14"><span>' +
        esc(tr('d.dossier', one)) +
        '</span><span>' +
        esc(tr('d.of', pad(r.i + 1), K.rows.length)) +
        (r.vol > -1 ? '<br>' + esc(tr('volume')) + ' ' + ROM[r.vol] : '') +
        '</span></div>';
      if (r.plate)
        h +=
          '<button type="button" class="plateb" data-zoom="' +
          esc(asset(r.plate)) +
          '" aria-label="' +
          esc(tr('d.view')) +
          '"><img src="' +
          esc(asset(r.plate)) +
          '" data-plate="' +
          esc(asset(r.plate)) +
          '" alt="' +
          esc(tr('l.plate', r.name)) +
          '"><span>' +
          esc(tr('d.enlarge')) +
          ' ' +
          ic('expand') +
          '</span></button>';
      else
        h += '<div class="pnum" aria-hidden="true">' + pad(r.i + 1) + '</div>';
      h +=
        '<h1>' +
        esc(r.name) +
        '</h1><p class="role">' +
        esc(r.sub) +
        '</p><div class="pm">' +
        r.facts
          .filter((f) => f[1])
          .map(
            (f) =>
              '<div class="' +
              (f[2] || '') +
              ' ' +
              (f[3] || '') +
              '"><small>' +
              esc(tr(f[0])) +
              '</small>' +
              esc(fact(f[1])) +
              '</div>',
          )
          .join('') +
        '</div>' +
        '<p class="desc">' +
        esc(r.desc) +
        '</p>';
      if (r.vol > -1) h += volLink(r.vol, tr('d.in.' + P.kind));
      if (refs.length)
        h +=
          '<h2 class="sec">' +
          esc(tr('d.conn')) +
          '</h2>' +
          refs
            .map(
              (o) =>
                '<button type="button" class="xr" data-kind="' +
                o.kind +
                '" data-i="' +
                o.i +
                '"><span>' +
                esc(o.name) +
                '</span><small>' +
                esc(kindOne(o.kind)) +
                ' ' +
                ic('right') +
                '</small></button>',
            )
            .join('');
      h +=
        '<nav class="pnav">' +
        (nx
          ? '<button type="button" class="pn2 nx" data-i="' +
            nx.i +
            '" data-step="1"><u>' +
            pad(nx.i + 1) +
            '</u><span><small>' +
            esc(tr('d.next', one.toLowerCase())) +
            '</small><b>' +
            esc(nx.name) +
            '</b></span></button>'
          : '') +
        (pv
          ? '<button type="button" class="pn2" data-i="' +
            pv.i +
            '" data-step="1"><u>' +
            pad(pv.i + 1) +
            '</u><span><small>' +
            esc(tr('r.prev')) +
            '</small><b>' +
            esc(pv.name) +
            '</b></span></button>'
          : '') +
        '</nav></article>';
      el.innerHTML = h;
      Plates.apply(el);
    }
    on(el, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b || !P) return;
      if (b.dataset.zoom) {
        Zoom.open(b.dataset.zoom, Data.kinds[P.kind].rows[P.i].name);
        return;
      }
      if (b.dataset.vol != null) {
        Nav.go('vol', { bi: +b.dataset.vol });
        return;
      }
      if (b.dataset.step) {
        Nav.go(
          'dos',
          { kind: P.kind, i: +b.dataset.i, ids: P.ids },
          { replace: true },
        );
        return;
      }
      if (b.dataset.kind)
        Nav.go('dos', { kind: b.dataset.kind, i: +b.dataset.i, ids: null });
    });
    return {
      el,
      scroller: () => el,
      poster: (p) => Data.books.length + ['ch', 'pl', 'it'].indexOf(p.kind),
      enter(p) {
        if (!Data.kinds[p.kind]) p.kind = 'ch';
        p.i = clamp(
          p.i | 0,
          0,
          Math.max(0, Data.kinds[p.kind].rows.length - 1),
        );
        P = p;
        render();
      },
      bar(p) {
        const K = Data.kinds[p.kind];
        return {
          n: pad(p.i + 1),
          t: '/ ' + K.rows.length + ' · ' + kindTitle(p.kind),
        };
      },
    };
  })();

  /* ═════════════════════ Screen: timeline ═════════════════════ */
  Screens.time = (() => {
    const el = $('sTime');
    const sc = $('tscroll');
    const cur = $('tcur');
    let secs = [];
    const shortSpan = (s) =>
      str(s)
        .replace(/\s*A\.W\.?/, '')
        .replace(/\s*-\s*/, '–');
    function render() {
      built.time = true;
      const E = Data.eras;
      const evN = E.reduce((n, e) => n + e.events.length, 0);
      const big = two('t.big');
      let h =
        '<div class="wrap"><div class="pl t14"><span>' +
        esc(tr('timeline')) +
        '</span><span>' +
        tr('t.sub', E.length, evN) +
        '</span></div><h1 class="big">' +
        esc(big[0]) +
        '<br>' +
        esc(big[1] || '') +
        '<i>.</i></h1>' +
        '<nav class="etabs" style="--n:' +
        Math.max(1, E.length) +
        '" aria-label="' +
        esc(tr('t.jump')) +
        '">' +
        E.map(
          (e) =>
            '<button type="button" data-era="' +
            e.k +
            '" aria-label="' +
            esc(e.title + ', ' + e.span) +
            '">' +
            esc(shortSpan(e.span)) +
            '</button>',
        ).join('') +
        '</nav>';
      E.forEach((e) => {
        h +=
          '<section class="era" data-k="' +
          e.k +
          '"><div class="pl"><span>' +
          esc(tr('t.era', e.k + 1, E.length)) +
          '</span><span>' +
          esc(tr('t.events', e.events.length)) +
          '</span></div>' +
          '<div class="span">' +
          esc(shortSpan(e.span)) +
          '<small>A.W.</small></div><h2>' +
          esc(e.title) +
          '</h2><p>' +
          esc(e.desc) +
          '</p><ol>' +
          e.events
            .map(
              (v) =>
                '<li class="ev" data-vol="' +
                v.vol +
                '"><time>' +
                esc(v.year) +
                '</time><h3>' +
                esc(v.title) +
                '</h3><p>' +
                esc(v.desc) +
                '</p>' +
                (v.vol > -1 && Data.books[v.vol]
                  ? '<button type="button" class="vchip" data-vol="' +
                    v.vol +
                    '">' +
                    volChip(v.vol) +
                    esc(Data.books[v.vol].name) +
                    '</button>'
                  : '') +
                '</li>',
            )
            .join('') +
          '</ol></section>';
      });
      sc.innerHTML = h + '</div>';
      secs = $$('.era', sc);
    }
    function sync() {
      const max = sc.scrollHeight - sc.clientHeight;
      const f = max > 0 ? clamp(sc.scrollTop / max, 0, 1) : 0;
      cur.style.top = f * Math.max(0, (el.clientHeight || 600) - 20) + 'px';
      let k = 0;
      secs.forEach((s, i) => {
        if (s.offsetTop - 80 <= sc.scrollTop) k = i;
      });
      $$('.etabs button', sc).forEach((b, i) =>
        b.setAttribute('aria-current', i === k ? 'true' : 'false'),
      );
    }
    on(sc, 'scroll', sync, { passive: true });
    on(sc, 'click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.era != null) {
        const s = secs[+b.dataset.era];
        if (s) smooth(sc, s.offsetTop - 56, true);
      } else if (b.dataset.vol != null) Nav.go('vol', { bi: +b.dataset.vol });
    });
    return {
      el,
      scroller: () => sc,
      poster: () => Data.books.length + 3,
      enter(p, o) {
        if (!built.time) render();
        later(() => {
          /* arriving from a volume: start at that volume's first event */
          if (!o.back && p.vol > -1) {
            const li = sc.querySelector('.ev[data-vol="' + p.vol + '"]');
            if (li) {
              let top = 0;
              let n = li;
              while (n && n !== sc) {
                top += n.offsetTop || 0;
                n = n.offsetParent;
              }
              sc.scrollTop = Math.max(0, top - 70);
            }
          }
          sync();
          Stat.tick();
        }, 0);
      },
      bar() {
        return { n: String(Data.eras.length), t: tr('timeline') };
      },
    };
  })();

  /* ═════════════════════ Screen: authors ═════════════════════ */
  Screens.auth = (() => {
    const el = $('sAuth');
    function render() {
      const A = Data.authors;
      const big = two('au.big');
      let h =
        '<div class="wrap"><div class="pl t14"><span>' +
        esc(tr('authors')) +
        '</span><span>' +
        esc(tr('au.sub', A.length, Data.stories.length)) +
        '</span></div><h1 class="big">' +
        esc(big[0]) +
        (big[1] ? '<br>' + esc(big[1]) : '') +
        '<i>.</i></h1>';
      A.forEach((a, k) => {
        const same = a.alias.toLowerCase() === a.name.toLowerCase();
        const w = a.stories.reduce((n, s) => n + s.words, 0);
        const vols = a.stories.reduce((m, s) => {
          m[s.bi] = 1;
          return m;
        }, {});
        const stats = Data.hasWords
          ? [
              [a.stories.length, tr('stories')],
              [(w / 1000).toFixed(1) + 'k', tr('words')],
              [Math.round(w / WPM), tr('minutes')],
            ]
          : [
              [a.stories.length, tr('stories')],
              [Object.keys(vols).length, tr('volumes')],
            ];
        h +=
          '<section class="auth"><p class="lab">' +
          esc(tr('au.n', k + 1, A.length)) +
          '</p><div class="mono" aria-hidden="true">' +
          esc(a.name.charAt(0).toUpperCase()) +
          '</div><h2>' +
          esc(a.name) +
          '</h2>' +
          (same
            ? ''
            : '<p class="alias">' + esc(tr('au.as', a.alias)) + '</p>') +
          '<div class="is c' +
          stats.length +
          '">' +
          stats
            .map((s) => '<div><b>' + s[0] + '</b>' + esc(s[1]) + '</div>')
            .join('') +
          '</div>';
        if (!a.stories.length)
          h += '<p class="none">' + esc(tr('au.none')) + '</p>';
        else
          h +=
            '<ol>' +
            a.stories
              .map((s, j) =>
                storyRow(s, j, [
                  tr('volume') + ' ' + ROM[s.bi],
                  s.book.name,
                  s.words ? num(s.words) + ' ' + tr('words') : '',
                ]),
              )
              .join('') +
            '</ol>';
        h += '</section>';
      });
      el.innerHTML = h + '</div>';
    }
    on(el, 'click', (ev) => {
      const b = ev.target.closest('button[data-key]');
      if (b) Nav.go('read', { key: b.dataset.key });
    });
    return {
      el,
      scroller: () => el,
      poster: () => Data.books.length + 4,
      enter() {
        render();
      },
      bar() {
        return { n: String(Data.authors.length), t: tr('authors') };
      },
    };
  })();

  /* ───────── live switches: theme, language, data ───────── */
  /* redraw the screen on top without moving the reader: same stack, same scroll, same page */
  function redraw(reloadStory) {
    const top = Nav.top();
    if (!top) return;
    const S = scr(top.name);
    $$('.scr', $('view')).forEach((n) => {
      if (n !== S.el) n.classList.remove('on', 'top');
    });
    S.el.classList.add('on');
    setReading(top.name === 'read');
    if (top.name === 'read' && !reloadStory) Screens.read.retheme();
    else {
      const keep = S.scroller ? S.scroller().scrollTop : 0;
      S.enter(top.params, { dir: 1, back: true, keep: true });
      if (S.scroller) S.scroller().scrollTop = keep;
      if (S.shown) S.shown(top.params);
    }
    Bar.set(S.bar(top.params));
    syncControls();
    Stat.paint();
  }
  function setTheme(next, user) {
    next = next === 'eink' ? 'eink' : 'swiss';
    if (next === theme) return;
    if (Nav.busy || Eink.isBusy()) {
      later(() => setTheme(next, user), 260);
      return;
    }
    const apply = () => {
      const top = Nav.top();
      const keep =
        top && top.name !== 'home' && scr(top.name).scroller
          ? scr(top.name).scroller().scrollTop
          : -1;
      if (Screens.intro.isActive()) Screens.intro.finish(null, true);
      theme = next;
      Store.setTheme(next);
      paintTheme();
      redraw(false);
      if (keep > -1) scr(top.name).scroller().scrollTop = keep;
      Stat.paint();
    };
    /* waking the panel: entering e-ink is itself a full refresh */
    if (next === 'eink') Eink.full(apply, null, true);
    else apply();
    if (user && typeof opts.onTheme === 'function') {
      try {
        opts.onTheme(next);
      } catch (e) {
        report(e);
      }
    }
  }
  function setLanguage(next, user) {
    next = next === 'tr' ? 'tr' : 'en';
    if (next === lang) return;
    if (Nav.busy || Eink.isBusy()) {
      later(() => setLanguage(next, user), 260);
      return;
    }
    const routes = Nav.stack.map(toRoute);
    lang = next;
    Store.setLang(next);
    Data = buildData(opts.data, Store.words, lang);
    restack(routes);
    relabel();
    built.wall = built.intro = built.time = false;
    redraw(true);
    if (user && typeof opts.onLanguage === 'function') {
      try {
        opts.onLanguage(next);
      } catch (e) {
        report(e);
      }
    }
  }
  /* rebuild the stack from routes after the data changed under it */
  function restack(routes) {
    const scrolls = Nav.stack.map((e) => e.scroll || 0);
    const next = routes
      .map((r, i) => {
        const e = fromRoute(r);
        return e
          ? { name: e.name, params: e.params, scroll: scrolls[i] }
          : null;
      })
      .filter(Boolean);
    if (!next.length || next[0].name !== 'home')
      next.unshift({ name: 'home', params: {}, scroll: 0 });
    Nav.stack = next;
  }
  function setData(data) {
    if (Nav.busy || Eink.isBusy()) {
      later(() => setData(data), 260);
      return;
    }
    const routes = Nav.stack.map(toRoute);
    opts.data = data;
    Data = buildData(data, Store.words, lang);
    restack(routes);
    built.wall = built.intro = built.time = false;
    redraw(true);
    lastEmit = routeKey(Nav.top());
  }

  /* display controls live in several screens: one delegated handler serves them all */
  on(root, 'click', (ev) => {
    const b = ev.target.closest && ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-theme-set'))
      setTheme(b.getAttribute('data-theme-set'), true);
    else if (b.hasAttribute('data-lang-set'))
      setLanguage(b.getAttribute('data-lang-set'), true);
    else if (b.hasAttribute('data-exit')) exit();
  });
  on(root, 'scroll', () => Stat.tick(), { capture: true, passive: true });
  every(() => {
    if (eink()) Stat.paint();
  }, 20000);

  /* ───────────────────────── boot ───────────────────────── */
  function boot() {
    container.appendChild(root);
    relabel();
    paintTheme();
    const first = fromRoute(opts.route) || { name: 'home', params: {} };
    Nav.stack = [{ name: 'home', params: {}, scroll: 0 }];
    if (first.name === 'read')
      Nav.stack.push({
        name: 'vol',
        params: { bi: Data.byKey[first.params.key].bi },
        scroll: 0,
      });
    if (first.name !== 'home')
      Nav.stack.push({ name: first.name, params: first.params, scroll: 0 });
    const top = Nav.top();
    const S = scr(top.name);
    S.el.classList.add('on');
    setReading(top.name === 'read');
    S.enter(top.params, { dir: 1 });
    Bar.set(S.bar(top.params));
    if (S.shown) S.shown(top.params);
    syncControls();
    Stat.paint();
    /* a route we could not honour is corrected for the host */
    if (opts.route && !fromRoute(opts.route)) emit(true, false, false);
    else lastEmit = routeKey(top);
    /* first visit that lands on the wall: the trailer plays over it. Never on a deep link, never in e-ink. */
    if (top.name === 'home' && !eink() && !Store.seen()) Screens.intro.show();
  }
  function destroy() {
    if (dead) return;
    dead = true;
    listeners.forEach((l) => {
      try {
        l[0].removeEventListener(l[1], l[2], l[3]);
      } catch (e) {
        /* already gone */
      }
    });
    listeners.length = 0;
    timers.forEach((id) => win.clearTimeout(id));
    timers.clear();
    intervals.forEach((id) => win.clearInterval(id));
    intervals.clear();
    frames.forEach((id) => {
      if (hasRaf) win.cancelAnimationFrame(id);
      else win.clearTimeout(id);
    });
    frames.clear();
    observers.forEach((o) => {
      try {
        o.disconnect();
      } catch (e) {
        /* already gone */
      }
    });
    observers.length = 0;
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  try {
    boot();
  } catch (err) {
    /* never leave a blank page: fall back to a plain list of the stories */
    report(err);
    try {
      const d = doc.createElement('div');
      d.className = 'snf2-fallback';
      d.innerHTML =
        '<h1 style="font:700 28px/1.1 Helvetica,Arial,sans-serif;margin:0 0 8px">' +
        BRAND +
        '</h1><p>' +
        esc(tr('fb.title')) +
        '</p>' +
        ((opts.data && opts.data.books) || [])
          .map(
            (b) =>
              '<h2 style="font:700 20px/1.2 Helvetica,Arial,sans-serif;margin:24px 0 8px">' +
              esc(b.title) +
              '</h2><ul style="margin:0;padding-left:20px">' +
              (b.episodes || [])
                .map((e) => '<li>' + esc(e.title) + '</li>')
                .join('') +
              '</ul>',
          )
          .join('');
      root.innerHTML = '';
      root.appendChild(d);
      if (!root.parentNode) container.appendChild(root);
    } catch (e) {
      report(e);
    }
  }

  return {
    setRoute(route) {
      if (!dead) safe(() => applyRoute(fromRoute(route)))();
    },
    setData(data) {
      if (!dead) safe(() => setData(data))();
    },
    setTheme(next) {
      if (!dead) safe(() => setTheme(next, false))();
    },
    setLanguage(next) {
      if (!dead) safe(() => setLanguage(next, false))();
    },
    destroy,
    /* internals for smoke tests; not part of the public API */
    __test: {
      root,
      Nav,
      Store,
      Screens,
      Texts,
      Eink,
      get Data() {
        return Data;
      },
      get theme() {
        return theme;
      },
      get language() {
        return lang;
      },
      route: () => toRoute(Nav.top()),
      counts: () => ({
        listeners: listeners.length,
        timers: timers.size,
        intervals: intervals.size,
        frames: frames.size,
        observers: observers.length,
      }),
    },
  };
}
