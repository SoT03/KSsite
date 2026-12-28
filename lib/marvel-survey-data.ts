// lib/marvel-survey-data.ts
//
// The Marvel survey ("Ankieta"): its questions and the hand-picked answer
// lists for the questions TMDB can't answer (duos, ships, villains, songs...).
// Imported by both the client survey component and the /api/survey route, so
// the server can validate answers against the same option ids.
//
// Spoiler rule: an option only shows up once the viewer has watched at least
// one of the items in its `from` list. Answers other people gave that point at
// an option the viewer hasn't unlocked yet are hidden in the results too.

export interface SurveyOption {
  id: string;
  label: string;
  /** watchlist item ids — the option is visible once ANY of them is watched */
  from: string[];
}

export type SurveyQuestionKind =
  /** pick one watched movie; suggested from the tier list */
  | "movie"
  /** pick one watched series; suggested from the tier list */
  | "series"
  /** pick a character from lib/marvel-characters.ts, filtered by gender */
  | "character-m"
  | "character-f"
  /** pick from this question's own `options` list */
  | "options"
  /** pick up to `maxPicks` (unranked) from this question's own `options` list */
  | "multi";

export interface SurveyQuestion {
  id: string;
  label: string;
  kind: SurveyQuestionKind;
  options?: SurveyOption[];
  /** lets people type their own answer when nothing in the list fits (at most one per person on "multi") */
  allowCustom?: boolean;
  /** "multi" only: how many options one person may pick */
  maxPicks?: number;
  /** show the watched title(s) each option comes from under it in the picker (quotes, moments) */
  showSource?: boolean;
}

/** Answers typed by hand are stored with this prefix, e.g. "custom:Thunderstruck". */
export const CUSTOM_PREFIX = "custom:";
export const CUSTOM_MAX_LENGTH = 80;

/** A "multi" answer is stored in the single SurveyAnswer.value as a JSON array of picks. */
export const encodeMulti = (values: string[]): string => JSON.stringify(values);

/**
 * Reads a stored "multi" answer back. A value that isn't a JSON array is a single pick
 * saved before the question became "multi", so it reads as a one-pick answer.
 */
export function decodeMulti(value: string): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    // Not JSON — fall through to the single-pick reading.
  }
  return [value];
}

const opt = (id: string, label: string, ...from: string[]): SurveyOption => ({ id, label, from });

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  { id: "fav-movie", label: "Ulubiony film", kind: "movie" },
  { id: "fav-series", label: "Ulubiony serial", kind: "series" },
  { id: "fav-male-character", label: "Ulubiona postać męska", kind: "character-m" },
  { id: "fav-female-character", label: "Ulubiona postać żeńska", kind: "character-f" },
  {
    id: "fav-duo",
    label: "Ulubiony duet",
    kind: "options",
    options: [
      opt("cap-bucky", "Steve & Bucky", "mcu-cap-america-1"),
      opt("rocket-groot", "Rocket & Groot", "mcu-gotg-1"),
      opt("thor-hulk", "Thor & Hulk", "mcu-thor-ragnarok"),
      opt("tony-peter", "Tony & Peter", "mcu-cap-america-civil-war", "mcu-spiderman-homecoming"),
      opt("sam-bucky", "Sam & Bucky", "mcu-falcon-winter-soldier"),
      opt("loki-mobius", "Loki & Mobius", "mcu-loki-s1"),
      opt("deadpool-wolverine", "Deadpool & Wolverine", "mcu-deadpool-wolverine"),
      opt("natasha-clint", "Natasha & Clint", "mcu-avengers-1"),
      opt("strange-wong", "Strange & Wong", "mcu-doctor-strange-1"),
      opt("peter-ned", "Peter & Ned", "mcu-spiderman-homecoming"),
      opt("clint-kate", "Clint & Kate", "mcu-hawkeye"),
      opt("drax-mantis", "Drax & Mantis", "mcu-gotg-2"),
      opt("matt-foggy", "Matt & Foggy", "disney-extras-daredevil-s1"),
      opt("luke-danny", "Luke & Danny", "disney-extras-defenders-s1"),
      opt("tony-rhodey", "Tony & Rhodey", "mcu-iron-man-1"),
      opt("eddie-venom", "Eddie & Venom", "sony-verse-venom"),
      opt("charles-erik", "Charles & Erik", "fox-xmen-first-class", "fox-xmen"),
      opt("okoye-shuri", "Okoye & Shuri", "mcu-black-panther-1"),
      opt("steve-yelena", "Steve & Yelena", "mcu-avengers-doomsday"),
    ],
  },
  {
    id: "civil-war-team",
    label: "Wojna bohaterów: kto miał rację w sprawie Porozumień z Sokovii?",
    kind: "options",
    options: [
      opt("iron-man", "Drużyna Iron Mana — podpisać Porozumienia", "mcu-cap-america-civil-war"),
      opt("cap", "Drużyna Kapitana — odrzucić Porozumienia", "mcu-cap-america-civil-war"),
    ],
  },
  {
    id: "fav-siblings",
    label: "Ulubione rodzeństwo",
    kind: "options",
    options: [
      opt("thor-loki", "Thor & Loki", "mcu-thor-1"),
      opt("gamora-nebula", "Gamora & Nebula", "mcu-gotg-1"),
      opt("wanda-pietro", "Wanda & Pietro", "mcu-avengers-age-of-ultron"),
      opt("tchalla-shuri", "T'Challa & Shuri", "mcu-black-panther-1"),
      opt("natasha-yelena", "Natasha & Yelena", "mcu-black-widow"),
      opt("thor-hela", "Thor & Hela", "mcu-thor-ragnarok"),
      opt("billy-tommy", "Billy & Tommy", "mcu-wandavision"),
      opt("sue-johnny", "Sue & Johnny Storm", "mcu-fantastic-four-first-steps"),
      opt("kamala-aamir", "Kamala & Aamir", "mcu-ms-marvel"),
      opt("shang-chi-xialing", "Shang-Chi & Xialing", "mcu-shang-chi"),
    ],
  },
  {
    id: "best-villain",
    label: "Najlepszy złoczyńca",
    kind: "options",
    options: [
      opt("loki", "Loki", "mcu-thor-1"),
      opt("red-skull", "Red Skull", "mcu-cap-america-1"),
      opt("ultron", "Ultron", "mcu-avengers-age-of-ultron"),
      opt("thanos", "Thanos", "mcu-infinity-war"),
      opt("killmonger", "Killmonger", "mcu-black-panther-1"),
      opt("vulture", "Vulture", "mcu-spiderman-homecoming"),
      opt("hela", "Hela", "mcu-thor-ragnarok"),
      opt("zemo", "Zemo", "mcu-cap-america-civil-war"),
      opt("ego", "Ego", "mcu-gotg-2"),
      opt("mysterio", "Mysterio", "mcu-spiderman-far-from-home"),
      opt("green-goblin", "Green Goblin", "sony-spiderman-1", "mcu-spiderman-no-way-home"),
      opt("doc-ock", "Doctor Octopus", "sony-spiderman-2", "mcu-spiderman-no-way-home"),
      opt("scarlet-witch", "Scarlet Witch", "mcu-doctor-strange-multiverse-madness"),
      opt("kang", "Kang / He Who Remains", "mcu-loki-s1"),
      opt("agatha", "Agatha Harkness", "mcu-wandavision"),
      opt("pierce", "Alexander Pierce", "mcu-cap-america-winter-soldier"),
      opt("wenwu", "Wenwu", "mcu-shang-chi"),
      opt("gorr", "Gorr", "mcu-thor-love-thunder"),
      opt("high-evolutionary", "High Evolutionary", "mcu-gotg-3"),
      opt("kingpin", "Kingpin", "disney-extras-daredevil-s1"),
      opt("kilgrave", "Kilgrave", "disney-extras-jessica-jones-s1"),
      opt("magneto", "Magneto", "fox-xmen", "fox-xmen-first-class"),
      opt("stryker", "William Stryker", "fox-xmen-2"),
      opt("galactus", "Galactus", "mcu-fantastic-four-first-steps"),
      opt("doom", "Doctor Doom", "mcu-avengers-doomsday"),
    ],
  },
  {
    id: "fav-guardian",
    label: "Ulubiony Strażnik Galaktyki",
    kind: "options",
    options: [
      opt("star-lord", "Star-Lord", "mcu-gotg-1"),
      opt("gamora", "Gamora", "mcu-gotg-1"),
      opt("drax", "Drax", "mcu-gotg-1"),
      opt("rocket", "Rocket", "mcu-gotg-1"),
      opt("groot", "Groot", "mcu-gotg-1"),
      opt("yondu", "Yondu", "mcu-gotg-1"),
      opt("kraglin", "Kraglin", "mcu-gotg-1"),
      opt("nebula", "Nebula", "mcu-gotg-2"),
      opt("mantis", "Mantis", "mcu-gotg-2"),
      opt("cosmo", "Cosmo", "mcu-gotg-holiday-special", "mcu-gotg-3"),
      opt("adam-warlock", "Adam Warlock", "mcu-gotg-3"),
    ],
  },
  {
    id: "fav-power",
    label: "Ulubiona moc",
    kind: "options",
    options: [
      opt("mjolnir", "Mjolnir i błyskawice", "mcu-thor-1"),
      opt("mystic-arts", "Sztuki mistyczne", "mcu-doctor-strange-1"),
      opt("super-soldier", "Serum superżołnierza", "mcu-cap-america-1"),
      opt("iron-suit", "Zbroja Iron Mana", "mcu-iron-man-1"),
      opt("spider-powers", "Pajęczy zmysł i sieci", "mcu-spiderman-homecoming", "sony-spiderman-1", "sony-amazing-spiderman-1"),
      opt("hulk-strength", "Siła Hulka", "mcu-hulk"),
      opt("chaos-magic", "Magia chaosu", "mcu-wandavision"),
      opt("telepathy", "Telepatia", "fox-xmen", "fox-xmen-first-class"),
      opt("magnetism", "Kontrola magnetyzmu", "fox-xmen", "fox-xmen-first-class"),
      opt("healing-factor", "Regeneracja", "fox-xmen-origins-wolverine", "fox-xmen-deadpool"),
      opt("shrinking", "Zmniejszanie (cząsteczki Pyma)", "mcu-ant-man-1"),
      opt("cosmic-energy", "Kosmiczna energia Kapitan Marvel", "mcu-captain-marvel"),
      opt("speed", "Superszybkość", "mcu-avengers-age-of-ultron"),
      opt("phasing", "Przenikanie przez ściany", "mcu-avengers-age-of-ultron"),
      opt("ten-rings", "Dziesięć Pierścieni", "mcu-shang-chi"),
      opt("time-stone", "Kamień Czasu", "mcu-doctor-strange-1"),
      opt("invisibility", "Niewidzialność", "mcu-fantastic-four-first-steps"),
      opt("shapeshifting", "Zmiana kształtu", "mcu-captain-marvel"),
      opt("vibranium-suit", "Kostium z vibranium", "mcu-black-panther-1"),
      opt("symbiote", "Symbiont", "sony-verse-venom"),
    ],
  },
  {
    id: "best-og6",
    label: "Najlepszy z pierwszej szóstki Avengers",
    kind: "options",
    options: [
      opt("iron-man", "Iron Man", "mcu-avengers-1"),
      opt("captain-america", "Kapitan Ameryka", "mcu-avengers-1"),
      opt("thor", "Thor", "mcu-avengers-1"),
      opt("hulk", "Hulk", "mcu-avengers-1"),
      opt("black-widow", "Czarna Wdowa", "mcu-avengers-1"),
      opt("hawkeye", "Hawkeye", "mcu-avengers-1"),
    ],
  },
  {
    id: "fav-ship",
    label: "Ulubiony ship",
    kind: "options",
    options: [
      opt("tony-pepper", "Tony & Pepper", "mcu-iron-man-1"),
      opt("steve-peggy", "Steve & Peggy", "mcu-cap-america-1"),
      opt("wanda-vision", "Wanda & Vision", "mcu-avengers-age-of-ultron"),
      opt("peter-mj", "Peter & MJ", "mcu-spiderman-homecoming", "sony-spiderman-1"),
      opt("peter-gwen", "Peter & Gwen", "sony-amazing-spiderman-1"),
      opt("quill-gamora", "Quill & Gamora", "mcu-gotg-1"),
      opt("thor-jane", "Thor & Jane", "mcu-thor-1"),
      opt("thor-mjolnir", "Thor & Mjolnir", "mcu-thor-1"),
      opt("scott-hope", "Scott & Hope", "mcu-ant-man-1"),
      opt("tchalla-nakia", "T'Challa & Nakia", "mcu-black-panther-1"),
      opt("loki-sylvie", "Loki & Sylvie", "mcu-loki-s1"),
      opt("natasha-bruce", "Natasha & Bruce", "mcu-avengers-age-of-ultron"),
      opt("strange-christine", "Strange & Christine", "mcu-doctor-strange-1"),
      opt("clint-laura", "Clint & Laura", "mcu-avengers-age-of-ultron"),
      opt("matt-karen", "Matt & Karen", "disney-extras-daredevil-s1"),
      opt("jessica-luke", "Jessica & Luke", "disney-extras-jessica-jones-s1"),
      opt("logan-jean", "Logan & Jean", "fox-xmen"),
      opt("wade-vanessa", "Wade & Vanessa", "fox-xmen-deadpool"),
      opt("agatha-rio", "Agatha & Rio", "mcu-agatha-all-along"),
      opt("doom-valeria", "Doom & Valeria", "mcu-avengers-doomsday"),
    ],
  },
  {
    id: "fav-song",
    label: "Ulubiona piosenka",
    kind: "options",
    allowCustom: true,
    options: [
      opt("hooked-on-a-feeling", "Hooked on a Feeling — Blue Swede", "mcu-gotg-1"),
      opt("come-and-get-your-love", "Come and Get Your Love — Redbone", "mcu-gotg-1"),
      opt("aint-no-mountain", "Ain't No Mountain High Enough — Marvin Gaye & Tammi Terrell", "mcu-gotg-1"),
      opt("cherry-bomb", "Cherry Bomb — The Runaways", "mcu-gotg-1"),
      opt("mr-blue-sky", "Mr. Blue Sky — ELO", "mcu-gotg-2"),
      opt("the-chain", "The Chain — Fleetwood Mac", "mcu-gotg-2"),
      opt("brandy", "Brandy — Looking Glass", "mcu-gotg-2"),
      opt("father-and-son", "Father and Son — Cat Stevens", "mcu-gotg-2"),
      opt("dog-days", "Dog Days Are Over — Florence + The Machine", "mcu-gotg-3"),
      opt("creep", "Creep (akustycznie) — Radiohead", "mcu-gotg-3"),
      opt("immigrant-song", "Immigrant Song — Led Zeppelin", "mcu-thor-ragnarok"),
      opt("back-in-black", "Back in Black — AC/DC", "mcu-iron-man-1"),
      opt("shoot-to-thrill", "Shoot to Thrill — AC/DC", "mcu-iron-man-2"),
      opt("sweet-child", "Sweet Child o' Mine — Guns N' Roses", "mcu-thor-love-thunder"),
      opt("agatha-all-along-song", "Agatha All Along", "mcu-wandavision"),
      opt("witches-road", "The Ballad of the Witches' Road", "mcu-agatha-all-along"),
      opt("bye-bye-bye", "Bye Bye Bye — *NSYNC", "mcu-deadpool-wolverine"),
      opt("like-a-prayer", "Like a Prayer — Madonna", "mcu-deadpool-wolverine"),
      opt("take-on-me", "Take On Me — a-ha", "fox-xmen-deadpool-2"),
      opt("portals", "Portals — Alan Silvestri", "mcu-endgame"),
      opt("avengers-theme", "The Avengers — Alan Silvestri", "mcu-avengers-1"),
      opt("sunflower", "Sunflower — Post Malone & Swae Lee", "sony-spiderman-1"),
    ],
  },
  {
    id: "saddest-death",
    label: "Najsmutniejsza śmierć",
    kind: "options",
    options: [
      opt("tony", "Tony Stark", "mcu-endgame"),
      opt("natasha", "Natasha Romanoff", "mcu-endgame"),
      opt("vision", "Vision", "mcu-infinity-war"),
      opt("loki-iw", "Loki", "mcu-infinity-war"),
      opt("gamora", "Gamora", "mcu-infinity-war"),
      opt("heimdall", "Heimdall", "mcu-infinity-war"),
      opt("peter-snap", "Peter Parker („Nie czuję się najlepiej…”)", "mcu-infinity-war"),
      opt("yondu", "Yondu", "mcu-gotg-2"),
      opt("pietro", "Pietro Maximoff", "mcu-avengers-age-of-ultron"),
      opt("coulson", "Phil Coulson", "mcu-avengers-1"),
      opt("frigga", "Frigga", "mcu-thor-dark-world"),
      opt("odin", "Odin", "mcu-thor-ragnarok"),
      opt("peggy", "Peggy Carter", "mcu-cap-america-civil-war"),
      opt("killmonger", "Killmonger", "mcu-black-panther-1"),
      opt("tchalla", "T'Challa", "mcu-black-panther-wakanda-forever"),
      opt("aunt-may", "Ciocia May", "mcu-spiderman-no-way-home"),
      opt("uncle-ben", "Wujek Ben", "sony-spiderman-1"),
      opt("gwen", "Gwen Stacy", "sony-amazing-spiderman-2"),
      opt("jane", "Jane Foster", "mcu-thor-love-thunder"),
      opt("wanda", "Wanda Maximoff", "mcu-doctor-strange-multiverse-madness"),
      opt("logan", "Logan", "fox-xmen-logan"),
      opt("charles", "Charles Xavier", "fox-xmen-logan"),
      opt("venom", "Venom", "sony-verse-venom-last-dance"),
      opt("thor-doomsday", "Thor", "mcu-avengers-doomsday"),
      opt("scott-doomsday", "Scott Lang", "mcu-avengers-doomsday"),
      opt("cyclops-doomsday", "Cyclops", "mcu-avengers-doomsday"),
      opt("nightcrawler-doomsday", "Nightcrawler", "mcu-avengers-doomsday"),
      opt("beast-doomsday", "Beast", "mcu-avengers-doomsday"),
      opt("charles-doomsday", "Profesor X (Doomsday)", "mcu-avengers-doomsday"),
      opt("loki-doomsday", "Loki (Doomsday)", "mcu-avengers-doomsday"),
    ],
  },
  {
    id: "epic-moments",
    label: "5 najbardziej epickich momentów",
    kind: "multi",
    maxPicks: 5,
    allowCustom: true,
    showSource: true,
    options: [
      // MCU
      opt("cave-escape", "Tony ucieka z jaskini w zbroi Mark I", "mcu-iron-man-1"),
      opt("avengers-circle", "Avengers w kręgu podczas bitwy o Nowy Jork", "mcu-avengers-1"),
      opt("puny-god", "Hulk miażdży Lokiego: „Puny god”", "mcu-avengers-1"),
      opt("elevator-fight", "Walka w windzie", "mcu-cap-america-winter-soldier"),
      opt("who-is-bucky", "Kapitan kontra Zimowy Żołnierz na ulicy — „Bucky?”", "mcu-cap-america-winter-soldier"),
      opt("hulkbuster", "Hulkbuster kontra Hulk", "mcu-avengers-age-of-ultron"),
      opt("dance-off", "Star-Lord wyzywa Ronana na taneczny pojedynek", "mcu-gotg-1"),
      opt("mary-poppins", "Yondu: „Jestem Mary Poppins, y'all!”", "mcu-gotg-2"),
      opt("baby-groot-dance", "Mały Groot tańczy w czołówce", "mcu-gotg-2"),
      opt("gotg3-hallway", "Walka w korytarzu przy No Sleep Till Brooklyn", "mcu-gotg-3"),
      opt("airport-battle", "Bitwa na lotnisku", "mcu-cap-america-civil-war"),
      opt("cap-bucky-vs-tony", "Kapitan i Bucky kontra Iron Man w bazie na Syberii", "mcu-cap-america-civil-war"),
      opt("warrior-falls", "Pojedynek na wodospadzie", "mcu-black-panther-1"),
      opt("dormammu", "„Dormammu, przybyłem negocjować”", "mcu-doctor-strange-1"),
      opt("immigrant-song-bridge", "Thor na moście przy Immigrant Song", "mcu-thor-ragnarok"),
      opt("thor-vs-hulk-arena", "Thor kontra Hulk na arenie", "mcu-thor-ragnarok"),
      opt("thor-wakanda", "Thor przybywa do Wakandy ze Stormbreakerem", "mcu-infinity-war"),
      opt("battle-of-wakanda", "Bitwa o Wakandę", "mcu-infinity-war"),
      opt("titan-fight", "Walka z Thanosem na Tytanie", "mcu-infinity-war"),
      opt("the-snap", "Pstryknięcie Thanosa", "mcu-infinity-war"),
      opt("trio-vs-thanos", "Kapitan, Thor i Iron Man kontra Thanos", "mcu-endgame"),
      opt("cap-mjolnir", "Kapitan Ameryka podnosi Mjolnir", "mcu-endgame"),
      opt("avengers-assemble", "Portale i „Avengers… assemble”", "mcu-endgame"),
      opt("wanda-thanos", "Wanda kontra Thanos", "mcu-endgame"),
      opt("women-of-marvel", "Wszystkie bohaterki razem w finałowej bitwie", "mcu-endgame"),
      opt("captain-marvel-ship", "Kapitan Marvel niszczy statek Thanosa", "mcu-endgame"),
      opt("i-am-iron-man", "„I am Iron Man” — pstryknięcie Tony'ego", "mcu-endgame"),
      opt("scarlet-witch-reveal", "Wanda staje się Scarlet Witch", "mcu-wandavision"),
      opt("sam-new-cap", "Sam po raz pierwszy jako Kapitan Ameryka", "mcu-falcon-winter-soldier"),
      opt("bus-fight", "Walka w autobusie", "mcu-shang-chi"),
      opt("scaffolding-fight", "Walka na rusztowaniu w Makau", "mcu-shang-chi"),
      opt("three-spidermen", "Trzech Spider-Manów razem", "mcu-spiderman-no-way-home"),
      opt("mirror-dimension", "Spider-Man kontra Doctor Strange w wymiarze lustrzanym", "mcu-spiderman-no-way-home"),
      opt("music-duel", "Pojedynek Strange'ów na nuty", "mcu-doctor-strange-multiverse-madness"),
      opt("bye-bye-bye", "Deadpool rozwala TVA przy Bye Bye Bye", "mcu-deadpool-wolverine"),
      opt("yellow-suit", "Wolverine w żółtym kostiumie", "mcu-deadpool-wolverine"),
      opt("deadpool-corps", "Korpus Deadpoolów", "mcu-deadpool-wolverine"),
      opt("stopping-galactus", "Fantastyczna Czwórka powstrzymuje Galactusa", "mcu-fantastic-four-first-steps"),
      // Avengers: Doomsday
      opt("cyclops-visor", "Cyclops zdejmuje wizjer w ostatniej walce z Sentinelami", "mcu-avengers-doomsday"),
      opt("magneto-invasion", "Magneto kończy inwazję mutantów w świecie Spider-Mana", "mcu-avengers-doomsday"),
      opt("wolverine-spiderman", "Wolverine kontra Spider-Man (Tobey Maguire)", "mcu-avengers-doomsday"),
      opt("steve-yelena-fight", "Steve kontra Yelena", "mcu-avengers-doomsday"),
      opt("thor-vs-doom", "Thor staje do walki z Doomem", "mcu-avengers-doomsday"),
      opt("doom-unmasked", "Doom zdejmuje maskę", "mcu-avengers-doomsday"),
      opt("sentry-incursion", "Sentry powstrzymuje inkursję", "mcu-avengers-doomsday"),
      opt("shang-chi-incursion", "Shang-Chi powstrzymuje inkursję", "mcu-avengers-doomsday"),
      opt("battleworld", "Doom tworzy Battleworld", "mcu-avengers-doomsday"),
      opt("tony-battleworld", "Tony z innego uniwersum ląduje na Battleworld", "mcu-avengers-doomsday"),
      // Spider-Man, X-Men & Netflix
      opt("train-stop", "Spider-Man zatrzymuje pociąg", "sony-spiderman-2"),
      opt("nightcrawler-white-house", "Nightcrawler w Białym Domu", "fox-xmen-2"),
      opt("magneto-plastic-prison", "Magneto ucieka z plastikowego więzienia", "fox-xmen-2"),
      opt("magneto-submarine", "Magneto wyciąga łódź podwodną", "fox-xmen-first-class"),
      opt("quicksilver-kitchen", "Quicksilver w kuchni Pentagonu", "fox-xmen-days-of-future-past"),
      opt("magneto-stadium", "Magneto podnosi stadion", "fox-xmen-days-of-future-past"),
      opt("laura-first-fight", "Pierwsza walka Laury", "fox-xmen-logan"),
      opt("twelve-bullets", "Deadpool liczy dwanaście naboi", "fox-xmen-deadpool"),
      opt("x-force-jump", "Skok X-Force z samolotu", "fox-xmen-deadpool-2"),
      opt("hallway-fight", "Walka w korytarzu", "disney-extras-daredevil-s1"),
      opt("prison-riot", "Ucieczka z więzienia w jednym ujęciu", "disney-extras-daredevil-s3"),
    ],
  },
  {
    id: "fav-quote",
    label: "3 ulubione cytaty",
    kind: "multi",
    maxPicks: 3,
    allowCustom: true,
    showSource: true,
    options: [
      opt("i-am-iron-man", "„I am Iron Man.”", "mcu-iron-man-1", "mcu-endgame"),
      opt("run-before-walk", "„Sometimes you gotta run before you can walk.”", "mcu-iron-man-1"),
      opt("all-day", "„I can do this all day.”", "mcu-cap-america-1"),
      opt("end-of-the-line", "„I'm with you 'til the end of the line.”", "mcu-cap-america-winter-soldier"),
      opt("glorious-purpose", "„I am Loki of Asgard, and I am burdened with glorious purpose.”", "mcu-avengers-1"),
      opt("genius-billionaire", "„Genius, billionaire, playboy, philanthropist.”", "mcu-avengers-1"),
      opt("always-angry", "„That's my secret, Cap: I'm always angry.”", "mcu-avengers-1"),
      opt("we-have-a-hulk", "„We have a Hulk.”", "mcu-avengers-1"),
      opt("hulk-smash", "„Hulk… smash.”", "mcu-avengers-1"),
      opt("understood-reference", "„I understood that reference.”", "mcu-avengers-1"),
      opt("mothers-drapes", "„Doth Mother know you weareth her drapes?”", "mcu-avengers-1"),
      opt("red-in-my-ledger", "„I've got red in my ledger. I'd like to wipe it out.”", "mcu-avengers-1"),
      opt("still-believe-in-heroes", "„I still believe in heroes.”", "mcu-avengers-1"),
      opt("puny-god-quote", "„Puny god.”", "mcu-avengers-1"),
      opt("on-your-left", "„On your left.”", "mcu-cap-america-winter-soldier"),
      opt("who-the-hell-is-bucky", "„Who the hell is Bucky?”", "mcu-cap-america-winter-soldier"),
      opt("language", "„Language!”", "mcu-avengers-age-of-ultron"),
      opt("no-strings", "„There are no strings on me.”", "mcu-avengers-age-of-ultron"),
      opt("bow-and-arrow", "„The city is flying, we're fighting an army of robots, and I have a bow and arrow.”", "mcu-avengers-age-of-ultron"),
      opt("he-killed-my-mom", "„I don't care. He killed my mom.”", "mcu-cap-america-civil-war"),
      opt("i-am-groot", "„I am Groot.”", "mcu-gotg-1"),
      opt("we-are-groot", "„We are Groot.”", "mcu-gotg-1"),
      opt("biggest-idiots", "„I'm going to die surrounded by the biggest idiots in the galaxy.”", "mcu-gotg-1"),
      opt("over-my-head", "„Nothing goes over my head. My reflexes are too fast.”", "mcu-gotg-1"),
      opt("aint-no-thing-like-me", "„Ain't no thing like me, 'cept me!”", "mcu-gotg-1"),
      opt("mary-poppins-quote", "„I'm Mary Poppins, y'all!”", "mcu-gotg-2"),
      opt("not-your-daddy", "„He may have been your father, boy, but he wasn't your daddy.”", "mcu-gotg-2"),
      opt("dormammu-quote", "„Dormammu, I've come to bargain.”", "mcu-doctor-strange-1"),
      opt("friend-from-work", "„He's a friend from work!”", "mcu-thor-ragnarok"),
      opt("get-help", "„Get help!”", "mcu-thor-ragnarok"),
      opt("wakanda-forever", "„Wakanda forever!”", "mcu-black-panther-1"),
      opt("guns-so-primitive", "„Guns. So primitive.”", "mcu-black-panther-1"),
      opt("feed-you-to-our-children", "„We will feed you to our children! …I'm kidding, we are vegetarians.”", "mcu-black-panther-1"),
      opt("build-bridges", "„In times of crisis, the wise build bridges, while the foolish build barriers.”", "mcu-black-panther-1"),
      opt("without-this-suit", "„If you're nothing without this suit, then you shouldn't have it.”", "mcu-spiderman-homecoming"),
      opt("bury-me-in-the-ocean", "„Bury me in the ocean with my ancestors who jumped from the ships…”", "mcu-black-panther-1"),
      opt("bring-me-thanos", "„Bring me Thanos!”", "mcu-infinity-war"),
      opt("go-for-the-head", "„You should have gone for the head.”", "mcu-infinity-war"),
      opt("dread-it", "„Dread it. Run from it. Destiny arrives all the same.”", "mcu-infinity-war"),
      opt("perfectly-balanced", "„Perfectly balanced, as all things should be.”", "mcu-infinity-war"),
      opt("reality-disappointing", "„Reality is often disappointing.”", "mcu-infinity-war"),
      opt("hardest-choices", "„The hardest choices require the strongest wills.”", "mcu-infinity-war"),
      opt("in-the-endgame", "„We're in the endgame now.”", "mcu-infinity-war"),
      opt("dont-feel-so-good", "„Mr. Stark, I don't feel so good…”", "mcu-infinity-war"),
      opt("i-am-inevitable", "„I am inevitable.”", "mcu-endgame"),
      opt("love-you-3000", "„I love you 3000.”", "mcu-endgame"),
      opt("whatever-it-takes", "„Whatever it takes.”", "mcu-endgame"),
      opt("avengers-assemble-quote", "„Avengers… assemble.”", "mcu-endgame"),
      opt("part-of-the-journey", "„Part of the journey is the end.”", "mcu-endgame"),
      opt("still-worthy", "„I'm still worthy!”", "mcu-endgame"),
      opt("went-for-the-head", "„I went for the head.”", "mcu-endgame"),
      opt("hail-hydra", "„Hail Hydra.”", "mcu-endgame"),
      opt("you-took-everything", "„You took everything from me.” — „I don't even know who you are.”", "mcu-endgame"),
      opt("for-all-time", "„For all time. Always.”", "mcu-loki-s1"),
      opt("grief-is-love", "„What is grief, if not love persevering?”", "mcu-wandavision"),
      opt("great-power", "„With great power comes great responsibility.”", "sony-spiderman-1", "mcu-spiderman-no-way-home"),
      opt("expect-disappointment", "„If you expect disappointment, then you can never really get disappointed.”", "mcu-spiderman-no-way-home"),
      opt("pictures-of-spiderman", "„I want pictures of Spider-Man!”", "sony-spiderman-1"),
      opt("pizza-time", "„Pizza time!”", "sony-spiderman-2"),
      opt("toad-lightning", "„You know what happens to a toad when it's struck by lightning?”", "fox-xmen"),
      opt("mutant-and-proud", "„Mutant and proud.”", "fox-xmen-first-class"),
      opt("dont-be-what-they-made-you", "„Don't be what they made you.”", "fox-xmen-logan"),
      opt("maximum-effort", "„Maximum effort!”", "fox-xmen-deadpool"),
      opt("marvel-jesus", "„I'm Marvel Jesus.”", "mcu-deadpool-wolverine"),
      opt("we-are-venom", "„We are Venom.”", "sony-verse-venom"),
      opt("so-this-is-what-it-feels-like", "„So this is what it feels like.”", "fox-xmen-logan"),
    ],
  },
  {
    // Quiet, emotional scenes — the "epic-moments" question is for the loud, cheering ones.
    id: "beautiful-scenes",
    label: "3 najpiękniejsze sceny",
    kind: "multi",
    maxPicks: 3,
    allowCustom: true,
    showSource: true,
    options: [
      opt("rain-check", "„Będę potrzebował przełożyć ten taniec” — Steve i Peggy przez radio", "mcu-cap-america-1"),
      opt("we-are-groot-scene", "„We are Groot” — Groot osłania przyjaciół", "mcu-gotg-1"),
      opt("yondu-funeral", "Pogrzeb Yondu i fajerwerki Ravagerów", "mcu-gotg-2"),
      opt("peter-under-rubble", "Peter podnosi się spod gruzów", "mcu-spiderman-homecoming"),
      opt("ancestral-plane", "T'Challa spotyka ojca w krainie przodków", "mcu-black-panther-1"),
      opt("killmonger-sunset", "Killmonger ogląda zachód słońca nad Wakandą", "mcu-black-panther-1"),
      opt("tony-howard", "Tony spotyka ojca w 1970 roku", "mcu-endgame"),
      opt("thor-frigga", "Thor rozmawia z mamą", "mcu-endgame"),
      opt("we-won-mr-stark", "„Wygraliśmy, panie Stark”", "mcu-endgame"),
      opt("tony-message", "Pożegnalne nagranie Tony'ego", "mcu-endgame"),
      opt("tony-funeral", "Pogrzeb Tony'ego", "mcu-endgame"),
      opt("shield-to-sam", "Steve przekazuje tarczę Samowi", "mcu-endgame"),
      opt("steve-peggy-dance", "Steve wreszcie tańczy z Peggy", "mcu-endgame"),
      opt("what-is-grief-scene", "„Czym jest żałoba…” — Vision pociesza Wandę", "mcu-wandavision"),
      opt("wanda-vision-goodbye", "Wanda żegna Visiona i znika Westview", "mcu-wandavision"),
      opt("forest-fight-dance", "Pierwsze spotkanie rodziców Shang-Chi — walka jak taniec", "mcu-shang-chi"),
      opt("mj-catch", "Peter Andrew Garfielda łapie MJ", "mcu-spiderman-no-way-home"),
      opt("coffee-shop", "Peter w kawiarni MJ — ona go nie pamięta", "mcu-spiderman-no-way-home"),
      opt("tchalla-tribute", "Pożegnanie T'Challi i jego syn na końcu", "mcu-black-panther-wakanda-forever"),
      opt("rocket-lylla", "Rocket znów spotyka Lyllę i przyjaciół", "mcu-gotg-3"),
      opt("dog-days-dance", "Wszyscy tańczą do Dog Days Are Over", "mcu-gotg-3"),
      opt("god-of-stories", "Loki zostaje bogiem opowieści", "mcu-loki-s2"),
      opt("void-hug", "Grupowy uścisk Boba w Pustce", "mcu-thunderbolts"),
      opt("franklin-birth", "Narodziny Franklina w kosmosie", "mcu-fantastic-four-first-steps"),
      opt("train-passengers", "Pasażerowie niosą Petera bez maski", "sony-spiderman-2"),
      opt("rage-and-serenity", "Charles pomaga Erikowi znaleźć punkt między furią a spokojem", "fox-xmen-first-class"),
      opt("two-charles", "Młody Charles rozmawia ze swoją starszą wersją", "fox-xmen-days-of-future-past"),
      opt("munson-dinner", "Kolacja u Munsonów — „to był piękny wieczór”", "fox-xmen-logan"),
      opt("logan-x-grave", "Laura kładzie krzyż na grobie Logana jak X", "fox-xmen-logan"),
    ],
  },
];

export const SURVEY_QUESTION_MAP: Record<string, SurveyQuestion> = Object.fromEntries(
  SURVEY_QUESTIONS.map((q) => [q.id, q])
);
