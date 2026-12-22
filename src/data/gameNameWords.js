// Word pools for the video game name generator. Every entry is one word, so a
// template with four slots always gives a four-word title.
//
// adj       fits before a noun            noun      singular thing
// things    plural or uncountable thing   place     singular place
// role      singular character            abstract  idea, fits after "of"
// verb      works on people, places and things alike
// heads + tails are fused into one-word compounds; sound picks the syllables
// used for invented names.

const w = (text) => text.trim().split(/\s+/);

const pool = (words) =>
  Object.fromEntries(
    Object.entries(words).map(([key, value]) => [
      key,
      key === 'label' || key === 'sound' ? value : w(value),
    ]),
  );

export const GENRES = {
  rpg: pool({
    label: 'Fantasy RPG',
    sound: 'high',
    adj: 'Eternal Gilded Sworn Ancient Exiled Radiant Forgotten Arcane Silver Wandering',
    noun: 'Crown Oath Rune Grimoire Sigil Chalice Blade Ember Prophecy Throne',
    things:
      'Crowns Oaths Runes Dragons Kings Legends Relics Embers Banners Stars',
    place: 'Realm Citadel Kingdom Vale Tower Sanctum Keep Reach',
    role: 'Oathkeeper Sage Paladin Heir Wanderer Summoner Dragon Herald',
    abstract: 'Destiny Valor Prophecy Honor Magic Legend',
    verb: 'Awaken Defend Reclaim Crown Seek',
    heads: 'Ever Rune Dragon Oath Crown Star Ember Myth',
    tails: 'fall bound song heart gate guard light hold',
  }),
  soulslike: pool({
    label: 'Soulslike',
    sound: 'harsh',
    adj: 'Hollow Ashen Cursed Sunless Forsaken Withered Penitent Nameless Rotting Pale',
    noun: 'Ash Shroud Cinder Thorn Bell Chalice Pyre Bone Vow Grave',
    things: 'Ashes Cinders Thorns Bones Sins Graves Husks Bells Ruins',
    place: 'Abbey Cathedral Grave Catacomb Bastion Sepulcher Threshold Ruin',
    role: 'Penitent Pilgrim Knight Warden Inquisitor Heretic Gravekeeper King',
    abstract: 'Ruin Penance Sorrow Decay Sin Oblivion',
    verb: 'Slay Endure Bury Mourn Absolve',
    heads: 'Ash Grave Thorn Blood Bone Dusk Cinder Blight',
    tails: 'bound born vow fall mourn wrought shade reign',
  }),
  roguelike: pool({
    label: 'Roguelike',
    sound: 'harsh',
    adj: 'Endless Shifting Reckless Cursed Lucky Doomed Restless Broken Feral Hungry',
    noun: 'Loop Dice Lantern Relic Dungeon Curse Gambit Descent Torch Coin',
    things: 'Loops Dice Curses Relics Coins Torches Bones Runs Monsters',
    place: 'Dungeon Depths Labyrinth Crypt Pit Spire Abyss Vault',
    role: 'Delver Gambler Scoundrel Rogue Jester Monarch Undertaker Thief',
    abstract: 'Chance Luck Death Repetition Greed Chaos',
    verb: 'Escape Loot Survive Plunder Descend',
    heads: 'Deep Loop Crypt Rogue Dice Dread Loot Pit',
    tails: 'crawl delve run bound spire breaker fall borne',
  }),
  metroidvania: pool({
    label: 'Metroidvania',
    sound: 'soft',
    adj: 'Hidden Buried Luminous Overgrown Silent Fractured Verdant Lost Drowned Echoing',
    noun: 'Echo Husk Lantern Wing Root Map Chitin Mask Spore Key',
    things: 'Echoes Roots Masks Wings Spores Shards Keys Caverns Moths',
    place: 'Hollow Cavern Nest Temple Undercroft Garden Depths Sanctuary',
    role: 'Wanderer Vessel Seeker Cartographer Moth Shade Guardian Weaver',
    abstract: 'Memory Silence Light Descent Echo Return',
    verb: 'Unearth Explore Remember Unlock Follow',
    heads: 'Echo Moth Root Deep Lumen Moss Shard Under',
    tails: 'wing hollow lit nest vein bloom reach light',
  }),
  horror: pool({
    label: 'Horror',
    sound: 'harsh',
    adj: 'Silent Whispering Crooked Faceless Sleepless Bleeding Abandoned Unseen Rotten Quiet',
    noun: 'Whisper Scream Doll Shadow Mirror Asylum Flesh Attic Lullaby Fog',
    things:
      'Whispers Screams Dolls Shadows Teeth Voices Nightmares Mirrors Lullabies',
    place: 'Asylum Hospital House Basement Orphanage Corridor Ward Cellar',
    role: 'Stalker Patient Butcher Caretaker Surgeon Widow Orphan Visitor',
    abstract: 'Dread Madness Terror Silence Fear Insomnia',
    verb: 'Fear Hear Forget Escape Feed',
    heads: 'Night Dread Scream Flesh Fog Hush Blood Pale',
    tails: 'mare ward house skin walker fall teeth veil',
  }),
  shooter: pool({
    label: 'Shooter',
    sound: 'tech',
    adj: 'Final Lethal Burning Hostile Rapid Armed Savage Black Rogue Iron',
    noun: 'Bullet Strike Trigger Vector Recoil Payload Warhead Barrage Siege Protocol',
    things: 'Bullets Shells Warheads Guns Soldiers Enemies Rounds Casualties',
    place:
      'Frontline Warzone Bunker Outpost Battlefield Trench Killzone Bridgehead',
    role: 'Operator Marine Sniper Mercenary Commander Vanguard Deserter Gunner',
    abstract: 'War Vengeance Honor Fury Duty Attrition',
    verb: 'Breach Defend Storm Destroy Hold',
    heads: 'War Kill Iron Gun Strike Fire Shell Black',
    tails: 'zone storm line fire point front shot force',
  }),
  strategy: pool({
    label: 'Strategy',
    sound: 'high',
    adj: 'Grand Imperial Divided Sovereign Rising United Fallen Northern Strategic Contested',
    noun: 'Empire Banner Siege Dynasty Conquest Legion Throne Border Treaty Crown',
    things:
      'Empires Nations Legions Banners Generals Borders Dynasties Armies Conquests',
    place:
      'Frontier Capital Dominion Fortress Province Colony Continent Citadel',
    role: 'General Emperor Tactician Governor Conqueror Regent Diplomat Usurper',
    abstract: 'Power Conquest Glory Dominion War Diplomacy',
    verb: 'Conquer Command Rule Unite Besiege',
    heads: 'War Siege Iron Crown Empire Banner King Battle',
    tails: 'craft lord forge fall reign march hold works',
  }),
  platformer: pool({
    label: 'Platformer',
    sound: 'soft',
    adj: 'Super Tiny Bouncy Mighty Turbo Rubber Jolly Wobbly Brave Flying',
    noun: 'Boot Mushroom Cape Spring Cloud Banana Rocket Acorn Sock Balloon',
    things:
      'Boots Clouds Springs Acorns Bananas Socks Stars Balloons Jellybeans',
    place: 'Island Castle Skyway Jungle Toybox Kingdom Treehouse Carnival',
    role: 'Jumper Plumber Hedgehog Robot Frog Hero Penguin Raccoon',
    abstract: 'Gravity Mischief Momentum Bravery Wonder Fun',
    verb: 'Chase Rescue Find Dodge Follow',
    heads: 'Jump Sky Boing Cloud Hop Rocket Bubble Zip',
    tails: 'hopper bound land boots dash pop leap quest',
  }),
  racing: pool({
    label: 'Racing',
    sound: 'tech',
    adj: 'Midnight Blazing Burning Electric Neon Nitro Wild Fast Chrome Infinite',
    noun: 'Throttle Apex Drift Nitro Circuit Asphalt Slipstream Redline Chassis Turbo',
    things: 'Engines Wheels Sparks Miles Circuits Pistons Tires Headlights',
    place: 'Speedway Highway Circuit Boulevard Track Garage Coast Overpass',
    role: 'Driver Racer Outlaw Rival Champion Mechanic Courier Rookie',
    abstract: 'Speed Velocity Adrenaline Glory Momentum Friction',
    verb: 'Chase Outrun Beat Own Ride',
    heads: 'Drift Turbo Speed Road Burn Red Over Street',
    tails: 'line drive rush lane shift heat way run',
  }),
  survival: pool({
    label: 'Survival craft',
    sound: 'harsh',
    adj: 'Frozen Stranded Wild Last Barren Untamed Hungry Long Bitter Scavenged',
    noun: 'Axe Campfire Shelter Winter Raft Storm Flint Beacon Harvest Island',
    things: 'Embers Wolves Storms Scraps Winters Roots Bones Tides Seeds',
    place: 'Island Wilderness Shelter Tundra Forest Camp Shore Outpost',
    role: 'Survivor Castaway Hunter Scavenger Forager Settler Drifter Trapper',
    abstract: 'Hunger Winter Survival Solitude Dawn Exposure',
    verb: 'Survive Tame Build Leave Endure',
    heads: 'Frost Wild Raft Storm Wood Flint Stray Cold',
    tails: 'land bound shore craft fall haven stead wake',
  }),
  cozy: pool({
    label: 'Cozy sim',
    sound: 'soft',
    adj: 'Little Sunny Cozy Gentle Mossy Sleepy Honeyed Golden Humble Buttercup',
    noun: 'Teapot Garden Pumpkin Acorn Bakery Quilt Harvest Kettle Meadow Letter',
    things:
      'Pumpkins Turnips Letters Teacups Biscuits Blossoms Chickens Blankets Seasons',
    place: 'Farm Village Cottage Orchard Valley Bakery Greenhouse Harbor',
    role: 'Baker Gardener Witch Beekeeper Postman Shopkeeper Fisher Florist',
    abstract: 'Spring Friendship Comfort Kindness Harvest Home',
    verb: 'Visit Meet Cherish Find Love',
    heads: 'Honey Moss Tea Petal Sun Butter Meadow Berry',
    tails: 'brook dale wick field cup patch grove bloom',
  }),
  puzzle: pool({
    label: 'Puzzle',
    sound: 'tech',
    adj: 'Impossible Folded Missing Hidden Parallel Perfect Inverted Tangled Clever Curious',
    noun: 'Cube Mirror Riddle Pattern Thread Prism Paradox Tile Cipher Shape',
    things: 'Cubes Mirrors Riddles Tiles Patterns Threads Shapes Lines Boxes',
    place: 'Room Maze Library Museum Observatory Chamber Archive Gallery',
    role: 'Architect Witness Inventor Professor Clockmaker Observer Locksmith Curator',
    abstract: 'Logic Symmetry Order Perspective Recursion Time',
    verb: 'Solve Unfold Rotate Connect Observe',
    heads: 'Hex Mirror Cube Loop Mind Block Prism Tile',
    tails: 'shift fold link works path lock cell form',
  }),
  narrative: pool({
    label: 'Story adventure',
    sound: 'soft',
    adj: 'Unsent Distant Quiet Borrowed Remembered Paper Last Blue Unfinished Faraway',
    noun: 'Letter Summer Photograph Lighthouse Promise Radio Diary Song Train Window',
    things:
      'Letters Summers Promises Photographs Stories Goodbyes Strangers Songs',
    place: 'Lighthouse Town Motel Station Shore House Diner Theatre',
    role: 'Stranger Daughter Detective Writer Traveler Archivist Brother Neighbor',
    abstract: 'Memory Regret Childhood Farewell Longing Truth',
    verb: 'Remember Find Leave Forgive Follow',
    heads: 'Paper Winter Star Tide Over After Rain Home',
    tails: 'light fall song wake bound tide glow ward',
  }),
  space: pool({
    label: 'Space sim',
    sound: 'tech',
    adj: 'Orbital Stellar Outer Deep Interstellar Zero Lost Solar Infinite Dark',
    noun: 'Orbit Nebula Signal Horizon Star Comet Void Airlock Reactor Vector',
    things: 'Stars Signals Satellites Planets Comets Colonies Moons Asteroids',
    place: 'Station Frontier Colony Nebula Galaxy Sector Horizon Dock',
    role: 'Captain Pilot Navigator Engineer Smuggler Colonist Astronaut Android',
    abstract: 'Gravity Infinity Entropy Discovery Silence Isolation',
    verb: 'Chart Colonize Reach Leave Salvage',
    heads: 'Star Void Astro Nova Orbit Sun Warp Moon',
    tails: 'field drift bound fall point farer lane rise',
  }),
  fighting: pool({
    label: 'Fighting',
    sound: 'harsh',
    adj: 'Mortal Raging Supreme Ultimate Unbroken Brutal Royal Crimson Undefeated Savage',
    noun: 'Fist Knuckle Tiger Rival Combo Arena Fury Dragon Gauntlet Belt',
    things: 'Fists Rivals Champions Tigers Warriors Knuckles Legends Blows',
    place: 'Arena Dojo Ring Colosseum Rooftop Tournament Temple Alley',
    role: 'Champion Brawler Challenger Master Grappler Rival Ninja Boxer',
    abstract: 'Fury Honor Glory Rage Discipline Victory',
    verb: 'Fight Defeat Crush Challenge Face',
    heads: 'Fist Blood Rage Clash Knuckle Brawl Power Steel',
    tails: 'fury strike clash breaker storm fight point down',
  }),
};

export const SETTINGS = {
  medieval: pool({
    label: 'Medieval',
    adj: 'Feudal Iron Royal Knightly',
    noun: 'Sword Castle Shield Crown',
    things: 'Swords Knights Castles Peasants',
    place: 'Castle Abbey Village Moat',
    role: 'Knight Squire Blacksmith Queen',
    heads: 'Sword Castle Knight Shield',
  }),
  cyberpunk: pool({
    label: 'Cyberpunk',
    adj: 'Neon Synthetic Chrome Wired',
    noun: 'Circuit Implant Hologram Neon',
    things: 'Circuits Implants Androids Neurons',
    place: 'Megacity Arcology Undercity Grid',
    role: 'Hacker Netrunner Android Fixer',
    heads: 'Neon Cyber Chrome Synth',
  }),
  apocalypse: pool({
    label: 'Post-apocalypse',
    adj: 'Irradiated Rusted Ruined Scorched',
    noun: 'Fallout Rust Geiger Bunker',
    things: 'Ruins Mutants Scraps Raiders',
    place: 'Wasteland Bunker Vault Crater',
    role: 'Scavenger Mutant Raider Survivor',
    heads: 'Rust Waste Dust Scrap',
  }),
  ocean: pool({
    label: 'Ocean',
    adj: 'Sunken Tidal Abyssal Drowned',
    noun: 'Tide Anchor Kraken Pearl',
    things: 'Tides Anchors Pearls Leviathans',
    place: 'Reef Trench Lagoon Harbor',
    role: 'Diver Sailor Captain Mermaid',
    heads: 'Tide Salt Sea Coral',
  }),
  west: pool({
    label: 'Wild West',
    adj: 'Dusty Lawless Wanted Sunburnt',
    noun: 'Revolver Bounty Saddle Whiskey',
    things: 'Outlaws Bullets Coyotes Saddles',
    place: 'Canyon Saloon Ranch Prairie',
    role: 'Sheriff Outlaw Gunslinger Drifter',
    heads: 'Dust Coyote Spur Canyon',
  }),
  mythic: pool({
    label: 'Mythology',
    adj: 'Divine Titanic Olympian Immortal',
    noun: 'Labyrinth Omen Thunder Trident',
    things: 'Gods Titans Omens Furies',
    place: 'Underworld Olympus Temple Labyrinth',
    role: 'Titan Oracle Valkyrie Minotaur',
    heads: 'God Titan Thunder Omen',
  }),
  modern: pool({
    label: 'Modern city',
    adj: 'Concrete Urban Downtown Suburban',
    noun: 'Subway Skyline Taxi Rooftop',
    things: 'Streets Sirens Taxis Skyscrapers',
    place: 'City Subway Suburb District',
    role: 'Detective Courier Cabbie Mayor',
    heads: 'Metro Street City Concrete',
  }),
  steampunk: pool({
    label: 'Steampunk',
    adj: 'Brass Clockwork Steam Riveted',
    noun: 'Gear Zeppelin Boiler Monocle',
    things: 'Gears Airships Cogs Engines',
    place: 'Foundry Workshop Airship Clocktower',
    role: 'Tinkerer Inventor Aeronaut Machinist',
    heads: 'Brass Steam Cog Gear',
  }),
  dream: pool({
    label: 'Dreamworld',
    adj: 'Lucid Surreal Sleeping Velvet',
    noun: 'Dream Pillow Moon Carousel',
    things: 'Dreams Clouds Moons Sheep',
    place: 'Dreamscape Carousel Bedroom Staircase',
    role: 'Dreamer Sandman Sleeper Somnambulist',
    heads: 'Dream Sleep Moon Pillow',
  }),
};

export const MOODS = {
  dark: pool({
    label: 'Dark',
    adj: 'Black Bleak Grim Dying Merciless Wretched',
    abstract: 'Despair Darkness Death Damnation',
  }),
  epic: pool({
    label: 'Epic',
    adj: 'Mighty Immortal Legendary Thunderous Unyielding Glorious',
    abstract: 'Glory Eternity Triumph Fate',
  }),
  whimsical: pool({
    label: 'Whimsical',
    adj: 'Curious Peculiar Merry Tipsy Enchanted Giggling',
    abstract: 'Whimsy Wonder Mischief Nonsense',
  }),
  melancholic: pool({
    label: 'Melancholic',
    adj: 'Lonely Fading Weeping Faded Grey Tender',
    abstract: 'Nostalgia Grief Longing Solitude',
  }),
  funny: pool({
    label: 'Silly',
    adj: 'Suspicious Unpaid Greasy Overconfident Lukewarm Confused',
    abstract: 'Bureaucracy Cheese Incompetence Paperwork',
  }),
  mysterious: pool({
    label: 'Mysterious',
    adj: 'Veiled Unknown Cryptic Secret Unspoken Vanishing',
    abstract: 'Secrets Mystery Shadows Uncertainty',
  }),
};

// Syllables for invented one-word names.
export const SOUNDS = {
  high: {
    start: w('Ael Cal Eld Val Thal Gal Ser Ath Lor Myr Aur Bel'),
    middle: w('a e i o ar en or an il eth'),
    end: w('dor ria wyn thas mere dris lion nor vale rin'),
  },
  harsh: {
    start: w('Gor Kra Vor Mor Skar Drau Bal Ur Graz Neth Tor Zul'),
    middle: w('a o u ak ar og ul eth'),
    end: w('gath moth rak grim dun krath mur thul zar ven'),
  },
  soft: {
    start: w('Lu Mi No Ori Fa Pip Wil Ro El Su Mo Ni'),
    middle: w('a i o la mi na lo ri'),
    end: w('ri na lune bel mia wen lo fae mo pia'),
  },
  tech: {
    start: w('Xen Vek Nex Cor Zy Syn Kry Ax Vor Tek Hel Qua'),
    middle: w('a o i e on ar yx ta'),
    end: w('tron ix on dex tara rion vex sys lon nova'),
  },
};

// Titles that already belong to a well-known game. Compared without "The".
export const KNOWN_TITLES = new Set(
  `dark souls|dead space|hollow knight|starfield|star field|bloodborne|elden ring|
  warcraft|starcraft|minecraft|darkest dungeon|dead cells|death stranding|
  mortal kombat|street fighter|fallout|portal|control|the witness|witness|limbo|
  inside|journey|hades|subnautica|outer wilds|outer worlds|disco elysium|
  half-life|black mesa|killzone|warframe|warzone|the forest|forest|raft|rust|
  firewatch|celeste|frostpunk|overwatch|battlefield|the long dark|unpacking|
  dredge|cuphead|spiritfarer|stray|braid|prey|dishonored|terraria|valheim|
  the last guardian|last guardian|deep rock|darkwood|ghostrunner|homeworld|
  stellaris|lost odyssey|dragon age|crimson desert|black flag|loop hero|
  little nightmares|iron harvest|frostfall|nightmare|roadrunner|nightfall|
  battleforge|battlecraft|battleborn|city skylines|stormfall|
  super mario|rocket league|burnout|asphalt|redline|overdrive|overload`
    .split('|')
    .map((title) => title.trim()),
);
