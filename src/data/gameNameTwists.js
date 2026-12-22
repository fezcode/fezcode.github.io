// Words for the stranger naming styles: odd couples, punning characters,
// mangled words, dossier labels and so on. One entry is always one word.

const w = (text) => text.trim().split(/\s+/);

export const SHARED = {
  // Odd couples ("Disco Elysium"): everyday or pop on one side…
  pop: w(`Karaoke Casino Polaroid Cassette Ballroom Laundromat Polka Tango Vinyl
    Bingo Espresso Cardboard Discount Velvet Jukebox Pinball Linoleum Cabaret
    Tupperware Aerobics Sitcom Payphone Origami Jazz Lipstick Microwave
    Roulette Wallpaper Nicotine Flamingo`),
  // …myth, scripture and philosophy on the other.
  myth: w(`Valhalla Purgatory Gomorrah Arcadia Babylon Leviathan Apocrypha
    Gethsemane Atlantis Nirvana Requiem Eden Samsara Byzantium Golgotha Avalon
    Ragnarok Pandemonium Eschaton Acheron Oblivion Catharsis Ouroboros
    Sisyphus Icarus Cassandra Lazarus`),
  // "Dragon Age"
  era: w(`Age Effect Theory Syndrome Doctrine Tax Season Gospel Hour Etiquette
    Weather Republic Parade Zero Solid Prime Nocturne Requiem Inheritance
    Anonymous Incorporated Complex Economy Horizon Sutra Paradox Fandango
    Hysteria Cartel Communion`),
  gerund: w(`Unraveling Drowning Burning Weeping Calling Sleeping Rising
    Molting Waltzing Bleeding Confessing Migrating Dissolving`),
  // "Project Zomboid"
  frame: w(`Project Operation Codename Subject Planet Camp Hotel Station
    Protocol Exhibit Sector Doctor Agent Radio Professor Mission`),
  // "Hotline Miami"
  city: w(`Osaka Tulsa Reykjavik Marseille Trieste Baku Izmir Kowloon Lisbon
    Odessa Tijuana Bucharest Havana Nairobi Winnipeg Naples Macau Belgrade`),
  // "Deus Ex": every pair is sound enough Latin.
  latin: w('Nox Vox Lux Rex Ars Mors Homo Umbra Ignis Fames Arbor Hostis'),
  latinate: w(`Ferox Vulgaris Mortis Noctis Nihili Perennis Immortalis Belli
    Infernalis Solis Tenebris Fatalis Memoriae`),
  first: w(`Max Jack Edith Vic Dolores Rex Mona Gus Ada Silas Roxy Otto Vera
    Duke Ingrid Moe Iris Hank Lola Barnaby Pearl Cyrus Agnes Buck Odette Rufus`),
  // "Baldur's Gate"
  tail: w(`Gate Lament Folly Gambit Debt Wake Alibi Appetite Bargain Hymn
    Confession Encore Ransom Garden Inheritance Mistake`),
};

// Endings for mangled words. Stems all end in a consonant.
export const MUTATIONS = w(
  'oid oid ia itis otron omancer ageddon opolis orama ium onaut ocalypse ism',
);

const twist = (odd, surname, stem) => ({
  odd: w(odd),
  surname: w(surname),
  stem: w(stem),
});

// odd      a concrete word nobody expects from the genre, but which belongs
// surname  an ordinary surname that turns into a pun next to a first name
// stem     what gets a strange ending
export const GENRE_TWISTS = {
  rpg: twist(
    'Tavern Dowry Mead Heirloom Goblet Tapestry Wyvern Dragon Pilgrimage Turnip',
    'Knight Wright Sharpe Loreman Swords Kingsley Wardlow Quest',
    'Drag Myth Goblin Elf Run Kingdom',
  ),
  soulslike: twist(
    'Incense Marrow Molar Candlewax Rosary Vinegar Gallows Hymnal Ossuary Moth',
    'Graves Payne Ashby Toombs Moore Coffin Bleake Dyer',
    'Ash Mort Necr Husk Marrow Penit',
  ),
  roguelike: twist(
    'Casket Trapdoor Tombola Ferret Pickaxe Coupon Skeleton Lottery Rat Ladder',
    'Lucke Chance Dyce Loop Diggs Byte Fell Riske',
    'Dungeon Crypt Loot Rat Curs Deck',
  ),
  metroidvania: twist(
    'Cicada Larva Stalactite Aquifer Moth Lichen Elevator Antenna Snail Fossil',
    'Webb Hyde Burrows Underhill Cave Moss Locke Mapp',
    'Moth Larv Spor Fung Lum Chitin',
  ),
  horror: twist(
    'Lullaby Casserole Telethon Nursery Wallpaper Dentist Cradle Taxidermy Choir Milk',
    'Graves Payne Slaughter Krypt Stitch Paine Mourning Skinner',
    'Fear Phob Corps Flesh Scream Doll',
  ),
  shooter: twist(
    'Shrapnel Bayonet Cigar Napalm Dogtag Helicopter Parachute Gunpowder Magnum Whiskey',
    'Gunn Steele Payne Barrett Cannon Slugg Colt Boom',
    'Gun War Bullet Kill Napalm Recoil',
  ),
  strategy: twist(
    'Parliament Chess Caviar Telegram Monocle Tariff Moustache Cavalry Census Marmalade',
    'Marshall Strong King Conquest March Tallow Rooke Payne',
    'Imper War Tact Bishop Siege Bureaucrat',
  ),
  platformer: twist(
    'Trampoline Marmalade Pogo Pudding Gumball Kazoo Pickle Marshmallow Slinky Noodle',
    'Hopper Springer Boots Leap Bounds Skipp Falls Hoppe',
    'Boing Jump Frog Jell Pogo Pickl',
  ),
  racing: twist(
    'Gasoline Diesel Carburetor Slipstream Coupe Tollbooth Rubber Roadkill Hubcap Radio',
    'Speed Carr Wheeler Ford Dash Rhodes Turner Skidd',
    'Turb Diesel Drift Nitr Motor Gasolin',
  ),
  survival: twist(
    'Flint Jerky Thermos Tarpaulin Vulture Lichen Compass Kerosene Snowshoe Beetroot',
    'Frost Winters Wolfe Woods Stone Starck Hunter Burns',
    'Frost Hung Wild Raft Fung Blizzard',
  ),
  cozy: twist(
    'Turnip Crochet Marmalade Hedgehog Dumpling Teacup Radish Cardigan Gingham Goose',
    'Baker Butters Honeywell Teague Potts Greenleaf Loveday Crumb',
    'Turnip Pumpkin Muffin Sheep Gnom Picnic',
  ),
  puzzle: twist(
    'Origami Theorem Abacus Tangram Crossword Marble Hexagon Sudoku Kaleidoscope Domino',
    'Locke Keys Wise Pieces Riddle Cube Solver Knott',
    'Cub Hex Logic Tangram Paradox Prism',
  ),
  narrative: twist(
    'Postcard Voicemail Ferry Cassette Attic Suitcase Harmonica Lighthouse Polaroid Raincoat',
    'Winters Finch Page Story Lovelace Farewell Rivers Moody',
    'Nostalg Dream Paper Letter Summer Melanchol',
  ),
  space: twist(
    'Airlock Telescope Moonshine Tinfoil Cosmonaut Satellite Laika Teflon Gravity Canteen',
    'Starr Moon Comet Nova Skye Orbison Rockett Sunn',
    'Astr Lun Cosm Plut Orbit Meteor',
  ),
  fighting: twist(
    'Knuckle Mouthguard Sequin Kimono Spandex Uppercut Mullet Karate Tooth Dynamite',
    'Punch Brawley Fists Payne Hammer Kix Powers Armstrong',
    'Knuckl Brawl Fist Karat Punch Rumbl',
  ),
  noir: twist(
    'Trenchcoat Cigarette Saxophone Alibi Fedora Bourbon Ashtray Lipstick Typewriter Rain',
    'Payne Law Doubt Lyes Gumm Shadow Case Bourbon',
    'Noir Crim Alib Homicid Gumsho Detect',
  ),
  zombie: twist(
    'Barricade Mall Brain Chainsaw Quarantine Pharmacy Crowbar Lawnmower Cannibal Suburb',
    'Rott Graves Bitten Coffin Brainard Moaning Deadman Crowe',
    'Corps Ghoul Brain Rot Undead Shambl',
  ),
  immersive: twist(
    'Vent Cocktail Penthouse Conspiracy Elevator Opera Syringe Whale Embassy Mannequin',
    'Black Grey Cypher Ventnor Quill Sharpe Shade Null',
    'Techn Bion Plasm Utop Cyborg Oligarch',
  ),
  stealth: twist(
    'Ballet Chandelier Slipper Curtain Gondola Piano Umbrella Perfume Masquerade Cat',
    'Hush Shade Slye Quick Hyde Whisper Silver Lurke',
    'Shadow Ninj Phantom Silent Burglar Assassin',
  ),
  jrpg: twist(
    'Accordion Airship Parasol Chrysanthemum Wristwatch Carousel Moogle Sakura Seraph Umbrella',
    'Valentine Bright Heartley Crescent Strife Zephyr Knightley Star',
    'Chron Phantas Seraph Crystal Person Etern',
  ),
  hackslash: twist(
    'Guillotine Pizza Chapel Leather Chainsaw Opera Trident Stiletto Limbo Absinthe',
    'Slaughter Redgrave Hellman Cross Blood Cutter Savage Pryde',
    'Demon Slash Infern Blood Hell Diabol',
  ),
  detective: twist(
    'Teacup Monocle Ferry Inkblot Footprint Manor Candlestick Umbrella Poison Obituary',
    'Clew Case Doubt Locke Holmwood Evidence Sleuth Moriss',
    'Clu Murd Suspect Sleuth Myster Alib',
  ),
  dating: twist(
    'Bouquet Mixtape Prom Cardigan Milkshake Valentine Lipstick Telescope Pigeon Skeleton',
    'Darling Love Hart Valentine Swann Lovett Smooch Heartley',
    'Rom Crush Kiss Flirt Cupid Smooch',
  ),
  builder: twist(
    'Asphalt Zoning Aqueduct Beaver Cement Tramline Pigeon Sewage Blueprint Roundabout',
    'Bridges Bricke Towne Mason Sewell Streets Parks Crane',
    'Metr Urban Brick Beaver Concret Suburb',
  ),
  deck: twist(
    'Tarot Croupier Joker Velvet Ace Solitaire Cartomancy Sleeve Magpie Fortune',
    'Shuffle Ace Hartz Spade Diamond Dealer Flush King',
    'Tarot Card Jok Gambl Shuffl Oracl',
  ),
  rhythm: twist(
    'Metronome Theremin Mixtape Disco Accordion Subwoofer Falsetto Tambourine Cowbell Organ',
    'Beats Bass Harmon Drummond Tempo Sharp Flatt Loud',
    'Rhythm Bass Son Tromb Beat Disc',
  ),
  sports: twist(
    'Whistle Jockstrap Trophy Mascot Halftime Nacho Stadium Zamboni Referee Shoelace',
    'Goalman Ball Fields Champion Swift Score Racquette Benchley',
    'Goal Athlet Golf Zambon Dunk Hooligan',
  ),
  job: twist(
    'Forklift Stapler Mop Lanyard Invoice Spreadsheet Lunchbreak Photocopier Hairnet Overtime',
    'Overtyme Sweeper Workman Bossley Clerk Bill Hours Paycheck',
    'Forklift Janitor Bureaucrat Intern Paperwork Plumb',
  ),
  mmo: twist(
    'Raid Griffin Auction Guild Mammoth Mailbox Pigeon Lute Reagent Cauldron',
    'Raidley Grindley Lagge Guilder Warren Tankard Farmer Wipe',
    'Guild Raid Orc Realm Grind Epic',
  ),
  psychological: twist(
    'Aquarium Metronome Wallpaper Staircase Dentist Television Rorschach Bathtub Mannequin Carpet',
    'Doubt Hollow Looney Mirrour Nerves Freud Blank Strange',
    'Psych Paran Dement Hypn Insomn Neur',
  ),
};
