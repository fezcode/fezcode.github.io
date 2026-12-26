// How each people sounds. A name alternates consonants and vowels:
//
//   onset + vowel + middle + ending          B · a · ldr · ic
//   onset + vowel + stop                     B · a · rn
//
// so any mix can be said out loud. '-' stands for "no consonant", and a sound
// listed twice comes up twice as often. A surname joins one word of `front` to
// one of `back`; `titles` follow the name as they are.

const LINEAGES = {
  human: {
    label: 'Human',
    blurb: 'Sturdy old-country names from farms, keeps and harbours.',
    onsets:
      '- - b br c ch cr d dr f fr g gr h h j k l l m m n p qu r r s st t th tr v w w wh y',
    vowels: 'a a a a e e e e i i i o o o u u ae y',
    middles:
      'b br d d dr dw g gn l l ld ldr ldw lf lm lr lv m mbr mm n n nd ndr nn nr r r rd rl rm rn rr rth rv rw s sk ss st str t th thr tt v w x',
    endings:
      'ric wyn an and ald ard as eck ed ek el ela ell en ena er era eric eth ett eva ia ian ice in ina ine ira is isa ith o old olf on ora orn os ot ow ulf um und us win y ya yn ayne amund ander elin emar erick essa ewin iana ildan ilda istan obert orin otha owen unna yra',
    stops: 'n n l ld ll m nd ng nn r rc rd rk rl rn rt s th t ve ck lf mm ss',
    roots:
      'Ad Aeth Al Ald Alv Ans Arn Aud Av Bald Bar Ben Ber Bern Bert Bram Bran Bren Cad Cal Ced Cen Con Cor Cuth Dav Den Dor Dun Eadr Eb Ed Edm Eg Elf Em Er Erm Ev Fal Far Fen Fred Gar God Greg Gund Gwen Had Hal Ham Har Harr Hel Hen Her Hild Hum Is Jan Jen Jocel Jor Kat Ken Ker Lam Leof Lind Lor Mal Mar Math Mel Mer Mil Mor Ned Nor Od Orl Osb Osw Os Per Phil Quent Rad Ran Red Reg Ren Rich Rob Rod Rol Rosal Row Sab Sel Sib Sig Sim Tam Ted Theod Thom Tib Tor Trist Ulr Val Var Walt War Wen Wil Win Wulf Wym Yor',
    front:
      'Ash Barley Black Bramble Bright Brook Cinder Cold Copper Crow Dun East Fair Fallow Fen Flint Fox Glass Gold Gray Green Hal Harrow Hart Hawk Hazel High Holly Kings Lang Lock March Marsh Mill Moor North Oak Old Otter Pike Quarry Raven Red Rook Rush Salt Shep Silver Stag Still Stone Storm Swan Tall Thorn Under Ward Weather West White Wild Winter Wolf Wood',
    back: 'acre bank beck borne bridge brook burn bury by combe cott croft cross dale den fell field ford garth gate grave ham haven hearth hill holt hurst keep lake land ley lock man march mere mill mont more mouth pool reeve ridge sall shaw shore side stead stow strand ton vale wall ward water way well wick wood worth wright',
    titles:
      'the Bold|the Unlucky|the Younger|the Elder|the Lefthanded|the Quiet|the Oathkeeper|the Ferryman|the Twice-Crowned|the Kingless|the Bastard|the Patient|the Unbowed|the Landless|the Pilgrim|the Falconer|the Grey|the Red|the Penniless|the Late|the Honest|the Exile|the Widowmaker|the Saltborn|the Undefeated|the Forgiven|the Beekeeper|the Gravedigger',
  },
  elf: {
    label: 'Elf',
    blurb: 'Long vowels and soft consonants, half name and half melody.',
    onsets:
      '- - - - c c cel d el f f fl g gl h il k l l l m m n n ph r r s s sh sil t th th thr v v w y',
    vowels: 'a a ae ae ai e e ea ei i i ia ie io o y y ui au',
    middles:
      'd dh dr f l l l ld ldr ll ll lm lr lth lv m m mr n n nd ndr nn nth nw r r r rd rl rn rth rv s s sr ss th th thr v v vr',
    endings:
      'a ael aeth aia aith al alas ali amar an ana anor ara aris as ath ava e eil el elas elia elle en endil enor era eril esse eth ia iala ian iath iel iell ien ienne ille il ilas in indra ion ira iriel is ith iva ond or oriel orn os uial une wen ya yll yn yndra yr yra ys yth',
    stops: 'l l ll n n r r rn s s ss th th nd lm v',
    roots:
      'Aer Aeg Ael Aen Aer Alar Am Amar An Ar Arad Aral Aur Bel Cael Cal Cel Cir Dae Dal Dor El Elar Elen Elv Er Ev Fael Fal Fin Gal Gil Glor Hal Hir Ian Il Ilm Im Ior Is Isil Ith Kael Laer Lal Lav Leg Lin Lor Loth Lun Lyr Mael Mal Mel Mir Mith Naer Nal Nen Nim Nol Nym Oder Ol Or Pel Quel Quen Rael Ral Rin Sael Sel Ser Sil Sol Syl Tal Tar Tel Tham Thal Thar Tin Tir Uial Val Var Vel Ver Vir Yll Yr Zeph',
    front:
      'Amber Autumn Bell Birch Bright Brook Cloud Dawn Dew Dream Dusk Ever Fair Fern Frost Gale Glade Hollow Ivory Lark Laurel Leaf Light Lily Linden Long Lost May Mist Moon Morning Moth Night Opal Pale Pearl Rain Reed River Rowan Sea Sedge Shade Silent Silver Sky Snow Song Spring Star Still Sun Swift Tall Tide Violet Wander White Willow Wind Winter',
    back: 'arrow bark bloom bough branch breath breeze brook crest dance drift fall feather fern flight flower gaze glade glass gleam grove harp haven heart lace lake leaf light mantle mere mirror petal rain reed ring river road root sail seed shade shimmer sigh sky song spire spring stem step stream thread tide veil vine voice wake walker water weaver whisper willow wind wing',
    titles:
      'the Evergreen|the Last to Leave|the Starlit|the Unsleeping|the Harper|the Many-Wintered|the Silver-Tongued|the Wayward|the Leafcrowned|the Unhurried|the Mirrorwalker|the Rootless|the Moonlit|the Faraway|the Remembered|the Songless|the Riverborn|the Unwithered|the Keeper of Doors|the Dreamer|the Pale|the Ageless|the Lanternbearer|the Windsworn',
  },
  dwarf: {
    label: 'Dwarf',
    blurb: 'Short, heavy names that sound like tools set down on stone.',
    onsets:
      '- - b b br br d d dr dv dw f g g gl gr gr h h hr j k k kr l m m n r r sk sn st str t th th thr thr v y',
    vowels: 'a a a e i i o o o u u u au ei y',
    middles:
      'b br d d dd dr f g g gd gg gn gr k kk kr ld ldr lg lk ll lm m mbr mm mr n nd ndr ng nn nr r r rd rg rgr rk rl rm rn rr rst rt sk sk st t tt v z',
    endings:
      'a ak al an ar arn bek da dal din eg ek el en er ga gan gar gen gran grim gun i ild ilda im in ina ir ka kel ki kin li lin mir mund na nar ni nir o ok ol or ori orn rak ri rik rin run ryn sa sil skar ta tar tha thi tin ula und ur ura uri var vi vil',
    stops:
      'k kk ld lg lk lm m mm n nd ng nn r rd rg rk rl rm rn rr rst sk st t lt z g gg',
    front:
      'Anvil Ash Barrel Basalt Bellow Black Boulder Brass Bronze Cask Chain Chisel Cinder Coal Cobalt Cog Copper Deep Dusk Ember Fire Flint Forge Garnet Gate Gold Granite Gravel Hammer Hearth Hill Iron Keg Lead Loam Lode Mead Mithril Mountain Nail Oath Onyx Ore Pick Quartz Rivet Rock Rune Rust Salt Shale Silver Slag Slate Soot Steel Stone Stout Tin Under Vault',
    back: 'anvil axe back band bane barrel beard bellow belt boot bound braid breaker brew brow buckle carver chain chest cutter delver digger dust eye finder fist flask foot forge fury gate grip hammer hand heart helm hewer hold horn jaw keeper kettle mantle maul measure mender minder monger pick plate reckoner shaper shield shoulder smith song splitter strike tongs vein ward watch wright',
    titles:
      'the Unmoved|the Stubborn|the Twice-Buried|the Loud|the Debtless|the Grudgekeeper|the Deepdelver|the Beardless|the Brewer|the Lamplighter|the Unshaven|the Ninth Hammer|the Doorwarden|the Oathbound|the Coppersmith|the Slow to Anger|the Last Shift|the Reckoner|the Sootfaced|the Surefooted|the Rockdeaf|the Thirsty|the Gemblind|the Immovable',
  },
  orc: {
    label: 'Orc',
    blurb: 'Blunt, percussive, best shouted across a battlefield.',
    onsets:
      '- - b b bl br d dr g g gh gl gn gr gr h k k kh kr kr l m m n r r sh sk sk sn t thr tr ur v vr y z z',
    vowels: 'a a a o o o u u u u e i au aa',
    middles:
      'b bg d dd dg dr g g gd gg ggr gh gr gz k k kk kr kth l lg lgr lk ll m mb mbr mg mm n ng ngr nk r r rb rd rg rgr rk rr rsh rz sh shk shn t tt z zg zr',
    endings:
      'a ab ag agh ak akh al ar arg ash at ath az aza bag bak dak dush ek esh ga gar gash gat gha gol gor grim gul guk ka kar kath ku luk mak mash mok na nak og ogh ok or osh oth ra rag rak rath rok rot ruk sha tar tog ub ug uga ugh uk ul um ur urk ush uth uz za zar zog zul',
    stops: 'b d g g gg gh k k kk lg lk m mp ng nk r rg rg rk rk rsh sh t zg z',
    front:
      'Ash Bear Bile Black Blood Boar Bog Bone Brute Burnt Char Claw Cracked Crow Death Dire Doom Dread Fang Fell Fire Flesh Foul Gore Grim Gut Hate Hell Hide Horn Howl Iron Jaw Marrow Maul Mud Night Pit Rage Raw Red Rot Rust Scar Scorch Shadow Skull Smoke Spine Spite Stone Storm Swamp Thunder Tooth Tusk Venom War Wolf Wrath',
    back: 'axe bane bash biter blade blood brand breaker brow caller chewer chopper claw cleaver crusher drinker drum eater eye fang fist gnasher grinder gut hammer hand hide horn howl hunter jaw kicker lash mask maul maw monger mouth rage render rider ripper roar scar shield skin skull slayer smasher snarl snout spear spine spitter splitter stomper tamer taker thirst tooth tusk',
    titles:
      'the Unfed|the Wall|the Ugly|the Uglier|the Loud|the Unwashed|the Toothless|the Chieftain|the One-Eared|the Unkillable|the Hornblower|the Firstborn|the Landgrabber|the Ruin|the Clever One|the Bonecounter|the Never Sorry|the Doorless|the Red Hand|the Drumbeater|the Early Grave|the Pitborn|the Hungry|the Merciful',
  },
  halfling: {
    label: 'Halfling',
    blurb: 'Round, cheerful names that smell faintly of baking.',
    onsets:
      '- b b bl br c ch cl d d f f g h h j l l m m n n p p pr r r s t t tr tw w w',
    vowels: 'a a e e i i i o o o u u ea ee oa y',
    middles:
      'b bb bbl bl d dd ddl dl ff ffl g gg ggl l ll lb ld lk lm m mb mbl mm n nd nk nn p pp ppl r rb rr rk rl s sb sc ss st t tt ttl v w x z zz',
    endings:
      'a abelle abin am amy ard as ben bert by ekin el ela elia ella ello en er erry ert et etta ey fast ia ick ie iffer igan igo in ina ins inka is ito iver o ock olin olly on oro ory os osco otty oway ows uck ula um umble unda us win wise y ya ybell yn',
    stops:
      'b bb ck d g gs lm lp m m mp n n p p pp r rt sh t t tch x zz ddle ngo',
    roots:
      'Ad Amb Barn Bell Ben Berth Bill Bod Bram Bunn Cal Cel Clov Cob Cor Dais Dell Dod Doll Drog Dudd Eg El Em Fal Fenn Fil Flor Fos Gam Gard Gill Gus Ham Harp Hob Holl Hug Hum Isemb Jas Jem Jill Joll Kip Lav Lill Lob Lott Lud Mab Mar Marig Mer Mil Mim Mol Mung Myrt Ned Nell Nib Nod Odd Ol Orl Os Pad Pans Pearl Pen Perr Pim Pod Poll Pom Pop Porr Prim Ros Rud Sab Sam Tam Tans Tob Toll Tupp Verb Wend Wilc Wim Will Wob',
    front:
      'Acorn Apple Bacon Barley Barrow Berry Bramble Bread Brown Burrow Butter Button Candle Cherry Clover Cobble Copper Crumb Dumpling Elder Fern Fig Fuzzy Garden Ginger Good Goose Green Hay Hearth Hedge Honey Hop Kettle Leaf Long Merry Milk Mossy Mush Nettle Oat Onion Parsnip Pepper Pickle Plum Porridge Puddle Pumpkin Quill Radish Rabbit Sage Short Sugar Sweet Tea Thistle Thimble Tuft Turnip Under Wheat',
    back: 'apron barrel basket bed bell belly berry bloom bottle bottom bough bramble brook bun burrow bush button cake cart cellar cheek chimney cobbler cork cup dale dish down fellow field fingers foot garden gate hill hole jar keg kettle ladle lane larder leaf loaf nook pan patch pie pipe pocket pot root rump seed shaker spoon stock step tart thatch toes top tree wagon whistle',
    titles:
      'the Punctual|the Second Helping|the Round|the Barefoot|the Neighbourly|the Unadventurous|the Piemaker|the Lucky|the Napper|the Cheerful|the Accidental Hero|the Well-Fed|the Innkeeper|the Light-Fingered|the Gardener|the Late for Supper|the Storyteller|the Homesick|the Brave Enough|the Cheesemonger|the Unnoticed|the Gossip|the Polite|the Mapless',
  },
  gnome: {
    label: 'Gnome',
    blurb: 'Clicks, whirrs and too many syllables on purpose.',
    onsets:
      '- - b bl c d d f f fl g gl gn j k kl l m n n p ph pl qu r s sn sp spr t t tw v w wh z z',
    vowels: 'a a e e i i i i o o u oo ee y',
    middles:
      'b bb bbl bl ck ckl d dd dl ff ffl g gg ggl gn k l ll lb lk lz m mbl mm n nd ng ngl nk nkl nn p pp ppl r rb rl s sp st t tt ttl v w x z zz zzl',
    endings:
      'a abix ack adget adoo ak aldo alli amop anock ari arix aroo ax by ble do edle eep el elle en enna er erix et etta ezzle i ibble ic ick iddle idget iffin ik ikin illo in inka ip iq is isk it ivvy ix izz izzy o obble ock oddle olio onk oo op oss otto ow ox um umble us uzz y yk yx',
    stops: 'b bb ck d ff g gg lk lt m mp n nk nx p pp sk t tz x x zz zz',
    front:
      'Brass Bright Bubble Buzz Candle Clank Click Clock Cog Copper Crank Crystal Dizzy Fiddle Fizz Flick Fuse Gear Gizmo Glimmer Glow Hinge Jingle Lens Lever Loose Magnet Nickel Nimble Odd Over Paper Pepper Pivot Pocket Power Quick Quill Ratchet Rattle Rust Shimmer Silver Soap Socket Spark Spindle Spring Sprocket Static Steam Switch Thimble Tick Tin Tinker Tumble Turn Twist Whistle Wire Wobble Zig',
    back: 'arm bang barrel bell bits bolt boots bottom button cap castle clasp cog coil crank dial dribble fidget fizzle flask fingers fuse gadget gauge gear gizmo goggles handle hammer hatch hinge horn jar kettle key lamp latch lens lever lock mantle measure nozzle piston pocket pop press pump rod screw snap socket spanner spark spring sprocket stack tack tank thread top trap valve whirr whistle widget wheel wick works wrench',
    titles:
      'the Uninsured|the Eyebrowless|the Patent Pending|the Nearly Right|the Explosive|the Overcaffeinated|the Absentminded|the Fourth Prototype|the Tinkerer|the Well-Meaning|the Loud Noise|the Curious|the Improved|the Unlicensed|the Slightly Singed|the Inventor|the Small Print|the Reassembled|the Precise|the Out of Order|the Theoretical|the Banned|the Clockmender|the Distracted',
  },
  darkelf: {
    label: 'Dark elf',
    blurb: 'Elegant and venomous, with a hiss in most syllables.',
    onsets:
      '- - - b br c ch d d dr dr f gh h il j k l l m m n n ph qu r r s sh sh ss t tr v v vh x x z z zh',
    vowels: 'a a a ae ae au e e i i i ia o u y y yu',
    middles:
      'c cc d dr ddr f g gr k kr l l ld ll lr lv lz m mr n n nd ndr nn nr nt nz r r rr rv rz s s sr ss st str th thr v v vr x z z zr zz',
    endings:
      'a ace ae afae ager al alyn an ana anz ar ara arra as ath aun auth axle ayne dra e een eira el ene eth ice id iira il ilae imar in ina ind indra ion ira iss ith iv ivra ix izz lyn o ol oloth on onar or oth ovar rae ra re rin th tra u ual ue ulara une ur uth va vir vyr yl ym yn yr yra yrr ys yss yth zyr',
    stops: 'l ld ll n nth r rr rth s ss ss th th v x x z zz',
    front:
      'Ash Barb Bitter Black Blight Blood Carrion Chain Cold Cruel Dagger Dark Dread Drift Dusk Ebon False Fell Gall Gloom Grave Hollow Hush Ink Jet Knife Lace Lash Last Midnight Moth Murk Needle Never Night Nightshade Obsidian Onyx Pale Poison Quiet Raven Ruin Sable Secret Shade Shadow Shroud Silk Silver Sin Smoke Sorrow Spider Spite Star Thorn Umbra Under Veil Venom Void Web Whisper',
    back: 'bane bite blade blood bloom bolt bow breath bride caress claw cloak crown dancer dagger dart dirge dusk eye fall fang feast fire glass grace grasp hand hunger kiss knife lace lash mask mirror mistress moon needle oath pact petal prayer queen reach ring scar shard silk singer smile song sting strand tear thorn thread tongue touch vein veil venom vow weaver web widow wine',
    titles:
      'the Unseen|the Smiling|the Seventh Daughter|the Poisoner|the Unforgiving|the Spiderkissed|the Heretic|the Lightless|the Beloved Traitor|the Hollow|the Whisperer|the Inkhanded|the Matriarch|the Disowned|the Thrice-Betrayed|the Courteous|the Merciless|the Velvet Knife|the Undrowned|the Blindfolded|the Nameless House|the Watcher Below|the Patient Blade|the Moonless',
  },
  goblin: {
    label: 'Goblin',
    blurb: 'Scrappy little names, usually stolen from somebody else.',
    onsets:
      '- b b bl d dr f fl g g gl gn gr j k kl kr m m n n p r r s sk sk sl sm sn sn sp spl squ t tr w y z z',
    vowels: 'a a e e i i i i o o u u u ee ea',
    middles:
      'b bb bbl bl ck ckl d dd dg dj g gg ggl gl gn k kk kl lk ll m mb mm mp n ng ngl nk nkl nn p pp ppl r rb rg rk rt s sk sn st t tch tt v x z zb zg zz zzl',
    endings:
      'a ab ag ak akk ax bag be bit ee eek eep eg eek el er et ez gob ib ibble id ig igg ik ikk in ink ip is it ix iz izz ka kin kit le lik mig na nab nak nik nob nub ob obble og ok onk oo ook ork ot ox rat rik sy ub ubble uck ug uk ump un unk up us ut uzz wig wort y yk zik',
    stops: 'b b ck d g g gg k lb lk m mp nk nk nt p rk rt sk t tch x z zz',
    front:
      'Bat Beetle Bent Bilge Blister Bog Bone Broken Bucket Bug Cave Cheap Cracked Crooked Dirt Dreg Drip Dung Fish Flea Fly Four Fungus Garbage Greasy Grub Itchy Junk Knuckle Leech Loose Louse Mangy Mildew Mold Muck Mud Nail Nettle Nine Pebble Pig Pocket Puddle Rag Rat Rot Rust Scab Scrap Shiny Sludge Smoke Snail Sneak Snot Soup Spit Stink Stolen Sticky Swamp Three Toad Trash Wart Weevil Worm',
    back: 'bag basher belly bite biter bottle breath bucket button chewer claw coin collector cutter dagger digger dodger drinker ear eater eye face fiddler finger fingers foot grabber grin gulp hat hook hopper jaw kettle kicker knife knee licker lips lugs mouth nabber nibbler nose picker pinch pocket poker rag rider runner scratch sniffer snatcher snout spoon stabber stealer swiper tail thief thumb toe tongue tooth twister whiskers wrangler',
    titles:
      'the Innocent|the Not Guilty|the Tall|the King of This Bridge|the Quick|the Boss|the Other Boss|the Three-Fingered|the Smell|the Treasurer|the Uninvited|the Ex-Chief|the Second in Line|the Rat Baron|the Finder of Things|the Expendable|the Bait|the Lid Thief|the Volunteer|the Surprisingly Alive|the Screamer|the Honest Merchant|the Unsupervised|the Great',
  },
  giant: {
    label: 'Giant',
    blurb: 'Slow, wide names that take a whole valley to finish echoing.',
    onsets:
      '- - b bj br d f fj g gr h h hj hr hr j k kv l m m n r s sk skj sn st sv sv t th th thr v v y',
    vowels: 'a a a e i o o o u u aa ei au y',
    middles:
      'b d dr f fn g gg gn gr k kk kl l ld ldr lf lg ll lm lv m mb mm mr n nd ndr ng ngv nn r r rd rg rk rl rm rn rr rv rth s sk sm ss st str t th tn v vn',
    endings:
      'a ald alda alf ang ar arn arr bera bjorn bor brand da dan dis dor dur egg eir ek en er fast fin freya gald gard geir ger gerd grund gunn heim hild i ild in ina ir jarl jorn kel kett la lak laug leif mar mir mod mund na nir nor o olf olm or org orm orn rik run rym skald stein ta thor tor ulf un und unn ur vald var vard vor yrsa',
    stops:
      'fn g gg ld lf lg lk ll lm ln m mm n nd ng nn r rd rg rm rn rr sk st lt th',
    front:
      'Ash Avalanche Bear Berg Birch Black Boulder Broad Cairn Cliff Cloud Cold Crag Deep Drift Elk Ember Far Fir Fjord Floe Fog Frost Gale Glacier Gray Great Hail Hill Horn Ice Iron Lake Lightning Long Loud Mammoth Mist Moor Moss Mountain North Oak Peak Pine Rime River Rock Rumble Scree Sea Sky Sleet Slow Snow Stone Storm Summit Thunder Tide Tree Valley Whale White Wide Winter',
    back: 'arm back beard bearer bellow bender bone born breaker breath brow caller chest climber club crown crusher drum eater eye fall fist foot gaze hammer hand heart heel helm hide holder horn howl hurler jaw keeper knuckle mane mantle maul mover mug nose peak roar rumble shaker shepherd shield shoulder shout sleeper song sower splitter stomp stride strider thrower toe treader voice walker watcher',
    titles:
      'the Hill|the Small|the Slow|the Cloudheaded|the Bridgebreaker|the Shepherd of Mammoths|the Late Riser|the Avalanche|the Gentle|the Tidewader|the Last Mountain|the Unwoken|the Horizon|the Long Shadow|the Treepuller|the Weatherwise|the Thunderdeaf|the Snowblind|the Lake Drinker|the Second Tallest|the Footprint|the Frostbitten|the Heavy Sleeper|the Oldest Stone',
  },
  dragonkin: {
    label: 'Dragonkin',
    blurb: 'Scaled and ceremonial, all rasp, ember and long memory.',
    onsets:
      '- - ar b bh d dr dr f gh h i j k kh kr kr l m m n n ph qu r r rh s sh sk ss t th tr v v vr x y z zh',
    vowels: 'a a a a au e e i i o o u ai ua y',
    middles:
      'b dr d g gh gr h jh k kh kr kth l ll lk lth m mm mr n nd ndr ng nj nn nth r r rd rg rh rj rk rkh rr rth rv rx s sh shk sk ss st sth th thr v vr x xth z zr',
    endings:
      'a aar ac ach agon aj akar akh al alax an ann ar ara arax arr as asar ash asp ath athar ax azar ean ek eleth en era eris esh eth ex i idan ihr ika ilax in ion ir irax ireth is ishar ith ivash ix oghar ok on or orath ordan orin orix os oth oux ox uth uun ur uran urax us ush uth uvan yax yr ys yth yx zal',
    stops: 'k kh l ll n nn r rk rr rsh rx s sh ss sk th th x x z',
    front:
      'Amber Ash Blaze Brand Brass Bright Bronze Burn Char Cinder Claw Coal Copper Crest Crown Dawn Ember Ever Fang First Flame Flint Fume Furnace Gild Glass Gold Heat High Hoard Horn Iron Jade Kindle Lava Lightning Molten Oath Obsidian Old Pyre Red Ruby Sand Scale Scorch Sear Sky Slate Smoke Smolder Solar Soot Spark Steel Storm Sulfur Sun Talon Thunder Venom Vigil Wild Wing Wyrm',
    back: 'bane bearer blade blood born brand breaker breath brow claw coil crest crown eye fall fang fire flame flare forge fury gaze glide guard heart heir herald hide hoard horn jaw keeper kin lash light mantle maw oath plume pride rage reign rider roar scale scar scion screech seeker shard shield shroud smoke soar spine spire strike sworn tail talon throat tongue vault vow ward watcher wing wrath',
    titles:
      'the Unburnt|the Hoardless|the Last Ember|the Eggwarden|the Golden|the Ashen|the Oathscaled|the Wingless|the Firstclutch|the Old Flame|the Tribute|the Gatekeeper|the Coinblind|the Sunfed|the Molting|the Ninefold|the Kingswarden|the Smokeless|the Undying Coal|the Honourbound|the Skyfallen|the Coldblooded|the Unhatched|the Remembrancer',
  },
  infernal: {
    label: 'Infernal',
    blurb: 'Names signed in contracts, read twice and regretted once.',
    onsets:
      '- - - b b bh c d d g gr h j k kr l l m m m n p ph r r s s sk sl t th v v x z z',
    vowels: 'a a a e e e i i o o u ae ai au y eo',
    middles:
      'b bb br c ch d dr g gd gr k l l lb ld lch lg ll lm lph lz m m mb md mm mn mph n nd ndr ng nt ph phr r r rb rc rch rd rg rm rn rr rt s sm sp ss st sth t th thr v x z zm',
    endings:
      'a ach ael agor ai akos al alech ali am amon amos an ane anth ar aroth as ash asia ath atos aur az azar ea eal ech eel el elia elios em emon en eon er eros eth eus ezar i ia ial iax iel im ion ior ira iron is ista ius ix o obas och odeus oleth olas on or oras oriax os oth otis uel ul um ur urge us uth uz yas yr yx',
    stops: 'ch g l ll lm m n r rch rn s sk ss st th th x z lk',
    front:
      'Ash Bargain Bell Bitter Black Blood Bone Brand Brimstone Broken Burning Candle Chain Cinder Clause Coal Contract Crimson Crook Damned Debt Dire Dusk Ember Fallen False Fell Fever Final Fine Forked Gall Gilt Gold Grave Grief Grin Hell Hex Hollow Horn Inferno Ink Late Laughing Ledger Midnight Never Night Nine Oath Pale Pitch Price Pyre Raven Ruin Scarlet Seal Seventh Sin Smoke Sorrow Soul Sulfur Tar Velvet Vice Wither Woe',
    back: 'bane bargain bell binder blood brand breaker bringer broker brow candle chain charm claw clause cloak coil collector crown curse dancer debt eater eye feast fiddle fire flame flask gate gaze glove grin hand hoof horn hunger kiss knell lash ledger mark mask mirror mouth oath pact page price quill reaper ring rose scale seal seeker sigil signer smile song spark tail taker tax throne tongue vow wager whisper wing',
    titles:
      'the Notary|the Fine Print|the Collector|the Well-Dressed|the Ninth Clause|the Debt|the Charming|the Unsigned|the Hoofed|the Third Wish|the Overdue|the Laughing|the Unbaptised|the Tempter|the Fallen|the Creditor|the Generous|the Candle Snuffer|the Broken Seal|the Red Ledger|the Patient Creditor|the Last Offer|the Horned|the Uninvited Guest',
  },
  fae: {
    label: 'Fae',
    blurb: 'Pretty names. Do not give them yours in return.',
    onsets:
      '- - - b bl br c ch d f f fl fl g gl h j l l m m n n p ph pr qu r s sh sn sp t t tw tr v w w wh y z',
    vowels: 'a a e e i i i ia ie o oo u y y ee ai',
    middles:
      'b bb br d dd ddl dr f ff fl g ggl gl l l lb ld ll lk lv m mbl mm mp mr n n nd ndr nk nn p pp r r rk rl rr rs s sk sp ss st t th tt ttl v vv w x z',
    endings:
      'a abel adee ali amine andine ane ara aria awn ay belle bell drop ee eena el ella elle elly en era eria erie ess eth ette ia iana ibel ica ie ifer illa ille ily in inka ine io ippa ira is ist ith ix iska io lin low mina na nette o olie olyn ora orel ou ow uca ula una ut wick wing wyn y ya ybelle yl ylla yn yra ys',
    stops: 'b ff g ll m n nk p ps r rl ss sp th x zz ck lk sh',
    roots:
      'Al Amar Asp Aur Bel Bris Calend Caw Cel Cress Dapp Del Dew Dill Elf Elod Em Fenn Fern Fidd Fizz Flax Flick Flor Foll Friv Gliss Gwyll Haz Hyss Il Ir Ives Jess Jun Lark Laur Lav Lill Lum Lyss Mal Mall Mel Merr Mimm Mist Moth Nell Nett Niss Nyx Od Op Ow Pans Per Petr Pip Prim Quill Quiv Ros Row Saff Sall Sed Shimm Sor Syl Tans Thess Thist Tiff Till Tiss Trill Twill Umbr Vell Vesp Viol Whimm Will Wink Wisp Yarr Zeph Zinn',
    front:
      'Acorn Apple Bee Bell Berry Birch Blossom Bluebell Bramble Briar Butter Catkin Clover Cob Cricket Crow Daisy Dandelion Dew Dragonfly Ever Fern Fig Fire Fox Foxglove Frost Glimmer Gossamer Hare Hazel Heather Hemlock Holly Honey Ivy Juniper Larkspur Leaf Lichen Lily May Midsummer Milk Mist Moon Moss Moth Mushroom Nectar Nettle Nutmeg Oak Pansy Pebble Petal Poppy Primrose Puck Rain Reed Rose Sedge Snail Snow Sorrel Spider Star Summer Thimble Thistle Toadstool Twig Violet Wisp Wren Yarrow',
    back: 'bell berry bite bloom blossom bough breath briar brook bud cap charm child crown curl cup dance dancer dew down drift drop dust feather fern flicker flit flute fluff foot frost glade glass gleam glow grin hollow hop kiss lace lantern leaf light mantle moth nectar petal pipe pollen prank riddle ring root seed shade shimmer slipper snare song spark sprig stem step sting tangle thorn thread trick twist veil vine web whisker whisper whistle wing wink wish',
    titles:
      'the Uncounted|the Borrowed Child|the Midsummer Fool|the Seventh Dancer|the Truthful|the Thief of Spoons|the Barefoot Queen|the Mothlit|the Door in the Hedge|the Forgotten Hour|the Bargainer|the Small Mercy|the Dewdrunk|the Lost Button|the Mushroom King|the Untranslatable|the Milk Thief|the Half-Remembered|the Winter Guest|the Riddler|the Unkept Promise|the Crooked Ring|the Honeyed|the Never Quite There',
  },
  wastelander: {
    label: 'Wastelander',
    blurb:
      'Post-apocalyptic survivors: old names worn down, plus whatever was lying around.',
    onsets:
      '- - b b br c c ch cl cr d d dr f fl g gr h j j j k k l l m m n p qu r r s sh sk sl st t t tr tw v w z z',
    vowels: 'a a a a e e e i i i o o o u ay ee y',
    middles:
      'b bb br ck ck d dd dl g gg k k l l ll lt lv m mm n nn nd ndr nt p pp r r rd rk rl rr rs rt rv s ss sl st t tt v v x x z zz',
    endings:
      'a ace ah al an ane ara as ax ay ed ee el en ena er era es ett ex ey i ia ic ick ie ik ill in ine ira is it ix o ock ody on or os ow ox um us y ya yn ler ley lin low ly ma man mo na ner nie sen ser son ster ta ter ton va vin zer',
    stops:
      'b ck ck d dd g gg k l ll m mm n n nk nt p r rd rk rl rn rsh s sh ss sk t tch v x x z zz ff lt sp',
    front:
      'Ammo Ash Axle Barb Battery Black Blast Bolt Bone Brick Broken Burn Cable Can Chain Char Chrome Cinder Concrete Copper Crash Crater Crow Dead Diesel Ditch Dog Drift Dry Dust Ember Empty Exit Fallout Filter Flare Fuse Gas Glass Grave Grit Gun Hatch Hollow Iron Junk Last Lead Long Lost Mask Mud Night Oil Pipe Plate Radio Rail Rain Rat Red Road Rubble Rust Salt Salvage Sand Scrap Shell Siren Slag Smoke Soot Spark Static Steel Tank Tar Tin Tire Torch Trench Wire Wreck',
    back: 'bag barrel belt blade bolt bone boot box boy breaker burner cage can cap chain coat collar cutter dealer digger dog driver drop eater eye face field finder fire fist flat foot gate gauge girl glove gun hand head heart hook hound house jack jaw keeper key knife lamp light line lock lung man mark mask mile mouth nail patch pike pit plate rat rider road runner sack scar shot singer skin sleeper smith spike stack step tank teeth thread tooth tower track trader trap walker wall ward watch water welder wheel wire worth yard',
    titles:
      'the Last Dentist|the Radio Voice|the Water Merchant|the Immune|the Overpass King|the Unscavenged|the Quiet Generation|the Map Burner|the Seed Keeper|the Bunker Kid|the Second Winter|the One With the Truck|the Librarian|the Former Accountant|the Canned|the Geiger|the Unlisted|the Roadkill Chef|the Night Shift|the Bottle Counter|the Almost Doctor|the Toll Collector|the Sunburnt|the Before-Timer|the Generator|the Vending Machine Prophet|the Expired|the Last Bus Driver|the Dust Pilgrim|the Solar Thief|the Mall Survivor',
    given:
      'Abel Ada Amos Angel Arlo Asher Axel Bea Beck Billie Birdie Blue Boone Cal Cass Cassidy Chance Cleo Clem Cole Cora Cruz Dallas Dana Darby Dax Del Dell Denver Dex Dixie Dot Dusty Earl Echo Eddie Eli Ellis Emmett Enzo Etta Ezra Faye Felix Finch Flint Frankie Gale George Gideon Goldie Grady Gus Hank Harlan Harper Hattie Hazel Hector Hollis Huck Ida Ike Imani Indy Ines Iris Isaac Jack Jade Jax Jesse Jett Jo Joan Jonah Josie Jude June Juno Kai Kit Knox Lena Lenny Leon Levi Lola Lou Loretta Lucille Lupe Mack Mae Maddox Marlow Mars Mateo Mattie Max Mercy Micah Miles Milo Minnie Moe Moses Murphy Nadia Nell Nico Nina Nora Odell Odessa Olive Omar Opal Oscar Otis Pablo Patience Pearl Penny Percy Phoenix Pike Quincy Raf Ramona Ray Reese Reno Rey Rhea Riley Rita Roman Rosa Roscoe Roy Ruby Rufus Ruth Sal Sadie Sam Santiago Saul Scout Selma Shiloh Silas Sol Stella Tallulah Tate Teo Tess Theo Thelma Tomas Tucker Ty Vera Vern Vic Viola Walt Wanda Wendell Wes Willa Winnie Wyatt Xavi Yara Yusuf Zadie Zeke Zoe',
    salvage:
      'Alloy Ammo Antenna Asphalt Axle Bandage Battery Beacon Bolt Bracket Brick Buckle Bullet Cable Cactus Camber Canteen Carbon Chrome Cinder Clutch Cobalt Coil Compass Copper Cricket Decibel Detour Diesel Dynamo Exit Fender Ferro Flare Flicker Fuse Gasket Geiger Gravel Grit Halogen Hatch Hazard Helix Hinge Iodine Jackal Jerky Kelvin Kerosene Kevlar Ladder Lantern Lithium Magnet Magpie Matchstick Meter Mothball Neon Nickel Nitro Octane Orbit Patch Payphone Pepper Pigeon Piston Pixel Primer Quartz Radar Radio Ratchet Relay Ricochet Rivet Rubble Rust Salvage Scrap Sequel Shiv Shrapnel Signal Siren Sixgun Socket Solder Soot Spark Sprocket Static Stencil Tarmac Tarp Thermos Ticker Tinfoil Toaster Torch Transit Tread Trigger Tundra Turbine Tungsten Valve Velcro Volt Voltage Wick Winch Wrench Zinc Zipper',
    nicknames:
      'Aunt Bad Big Blind Captain Cousin Doc Dusty Father Good Granny Half Happy Hungry Judge Lady Little Long Lucky Mad Mama Mister Mother Nurse Old One-Eye Papa Poor Preacher Quiet Red Saint Sergeant Shaky Sister Skinny Slim Slow Sweet Tall Teacher Tiny Uncle Young',
    numbers:
      'Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Zero',
    places:
      'Exit|Sector|Bunker|Silo|Block|Mile|Tower|Shelter|Platform|Dam|Overpass|Substation|Pump|Camp|Hangar|Level',
  },
};

const words = (text) => text.trim().split(/\s+/);
const sounds = (text) => words(text).map((part) => (part === '-' ? '' : part));
const unique = (list) => new Set(list).size;

export const LINEAGE_KEYS = Object.keys(LINEAGES);

export const SOUNDS = Object.fromEntries(
  Object.entries(LINEAGES).map(([key, raw]) => {
    const onsets = sounds(raw.onsets);
    const vowels = sounds(raw.vowels);
    const middles = sounds(raw.middles);
    const endings = [...new Set(sounds(raw.endings))];
    const stops = sounds(raw.stops);
    const start = unique(onsets) * unique(vowels);
    return [
      key,
      {
        label: raw.label,
        blurb: raw.blurb,
        onsets,
        vowels,
        middles,
        endings,
        stops,
        front: [...new Set(words(raw.front))],
        back: [...new Set(words(raw.back))],
        titles: raw.titles.split('|'),
        // Openings of real old names, for peoples who need to sound familiar.
        roots: raw.roots && [...new Set(words(raw.roots))],
        // Only the wasteland has these: real names, found objects, nicknames.
        given: raw.given && words(raw.given),
        salvage: raw.salvage && words(raw.salvage),
        nicknames: raw.nicknames && words(raw.nicknames),
        numbers: raw.numbers && words(raw.numbers),
        places: raw.places?.split('|'),
        // First names of one and two beats; the long ones multiply this again.
        combinations:
          start * (unique(stops) + unique(middles) * endings.length),
      },
    ];
  }),
);
