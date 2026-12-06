// Static game data: customers, menu, upgrades.

export const TARGET_DOSE = 18;   // grams of ground coffee per puck
export const TARGET_YIELD = 36;  // grams of espresso out
export const SAVE_KEY = 'critter-grounds-save-v1';

export const SPECIES = {
  tortoise:  { label: 'Sulcata Tortoise', names: ['Shelby', 'Boulder', 'Mossy', 'Pebble', 'Dusty'], patience: 1.5, size: 1 },
  emu:       { label: 'Emu', names: ['Dash', 'Zoom', 'Gale', 'Rocket', 'Twiggy'], patience: 0.75 },
  bullfrog:  { label: 'African Bullfrog', names: ['Gulp', 'Bubba', 'Croaky', 'Lumpy', 'Puddles'], patience: 1.0 },
  macaw:     { label: 'Blue-and-Gold Macaw', names: ['Sunny', 'Azul', 'Mango', 'Banjo', 'Skye'], patience: 0.9 },
  crow:      { label: 'Crow', names: ['Onyx', 'Shiny', 'Corvin', 'Inky', 'Button'], patience: 1.0 },
  chinchilla:{ label: 'Chinchilla', names: ['Fluff', 'Puff', 'Velvet', 'Smudge', 'Cloud'], patience: 0.9 },
  rat:       { label: 'Rat', names: ['Nibbles', 'Whiskers', 'Biscuit', 'Squeak', 'Crumb'], patience: 1.0 },
  chicken:   { label: 'Chicken', names: ['Henny', 'Nugget', 'Clucky', 'Marigold', 'Peep'], patience: 0.85 },
  cow:       { label: 'Cow', names: ['Daisy', 'Clover', 'Buttercup', 'Moolinda', 'Patches'], patience: 1.2 },
  fox:       { label: 'Red Fox', names: ['Rusty', 'Ember', 'Scout', 'Juniper', 'Maple'], patience: 0.9 },
  snake:     { label: 'Ball Python', names: ['Noodle', 'Slinky', 'Sssam', 'Ziggy', 'Sprout'], patience: 1.3 },
  highland:  { label: 'Highland Cow', names: ['Angus', 'Fergus', 'Heather', 'Bonnie', 'Thistle'], patience: 1.2 },
  otter:     { label: 'Otter', names: ['Splash', 'River', 'Otis', 'Kelpie', 'Pebbles'], patience: 0.8 },
};

export const GREETINGS = [
  'Hi there!', 'Morning!', 'Hello!', 'Hey friend!', 'Howdy!', 'Oh, it smells amazing in here.',
  'Busy day?', 'Hiya!', 'Good to see you!',
];

export const DRINKS = {
  espresso:   { name: 'Espresso',    short: 'ESP', price: 3.00, milk: false, water: false, art: false, starter: true },
  americano:  { name: 'Americano',   short: 'AME', price: 3.50, milk: false, water: true,  art: false, starter: true },
  latte:      { name: 'Latte',       short: 'LAT', price: 4.75, milk: true,  foam: 0.25, art: true, starter: true },
  cappuccino: { name: 'Cappuccino',  short: 'CAP', price: 4.50, milk: true,  foam: 0.65, art: true, starter: true },
  flatwhite:  { name: 'Flat White',  short: 'FW',  price: 4.75, milk: true,  foam: 0.12, art: true, unlock: 'flatwhite' },
  cortado:    { name: 'Cortado',     short: 'COR', price: 4.25, milk: true,  foam: 0.18, art: false, unlock: 'cortado' },
  mocha:      { name: 'Mocha',       short: 'MOC', price: 5.25, milk: true,  foam: 0.25, art: true, sauce: 'mocha', unlock: 'mocha' },
};

export const FOAM_TARGETS = [
  { id: 'flatwhite', label: 'Flat white', foam: 0.12 },
  { id: 'latte', label: 'Latte', foam: 0.25 },
  { id: 'cappuccino', label: 'Cappuccino', foam: 0.65 },
];

export const MILKS = {
  whole:  { name: 'Whole milk', short: 'Whole', color: '#fbf6ec', starter: true },
  oat:    { name: 'Oat milk', short: 'Oat', color: '#efe2c4', unlock: 'oat', price: 0.6 },
  almond: { name: 'Almond milk', short: 'Almond', color: '#f3e7d6', unlock: 'almond', price: 0.6 },
};

export const SYRUPS = {
  mocha:    { name: 'Mocha sauce', color: '#4a2716', text: '#fff', unlock: 'mocha' },
  vanilla:  { name: 'Vanilla', color: '#efe0a8', unlock: 'vanilla' },
  caramel:  { name: 'Caramel', color: '#c27a2c', unlock: 'caramel' },
  hazelnut: { name: 'Hazelnut', color: '#a0683a', unlock: 'hazelnut' },
  lavender: { name: 'Lavender', color: '#b9a3e3', unlock: 'lavender' },
};

export const TOPPINGS = {
  cinnamon: { name: 'Cinnamon', icon: '🟤', unlock: 'cinnamon' },
  cocoa:    { name: 'Cocoa dust', icon: '🍫', unlock: 'cocoa' },
  whip:     { name: 'Whipped cream', icon: '☁️', unlock: 'whip' },
  drizzle:  { name: 'Caramel drizzle', icon: '🍯', unlock: 'drizzle' },
};

export const PASTRIES = {
  croissant: { name: 'Croissant', icon: '🥐', price: 3.50, bake: 18, unlock: 'oven' },
  muffin:    { name: 'Blueberry Muffin', icon: '🧁', price: 3.25, bake: 22, unlock: 'muffin' },
  cookie:    { name: 'Choc Chip Cookie', icon: '🍪', price: 2.50, bake: 14, unlock: 'cookie' },
  cinnroll:  { name: 'Cinnamon Roll', icon: '🌀', price: 4.25, bake: 26, unlock: 'cinnroll' },
};

export const ART = {
  heart:   { name: 'Heart', starter: true },
  tulip:   { name: 'Tulip', unlock: 'art_tulip' },
  paw:     { name: 'Paw Print', unlock: 'art_paw' },
  rosetta: { name: 'Rosetta', unlock: 'art_rosetta' },
  swan:    { name: 'Swan', unlock: 'art_swan' },
};

export const BEANS = [
  'Ethiopia Yirgacheffe', 'Colombia Huila', 'Guatemala Antigua', 'Kenya Nyeri', 'Brazil Cerrado',
  'Sumatra Mandheling', 'Costa Rica Tarrazú', 'Rwanda Huye', 'Honduras Marcala', 'Peru Cajamarca',
];

// Upgrades. `req` = another upgrade id needed first.
export const UPGRADES = [
  // Equipment
  { id: 'grinder2', cat: 'equip', icon: '⚙️', name: 'Second Grinder', cost: 140, desc: 'Prep two pucks at once.' },
  { id: 'grinder3', cat: 'equip', icon: '⚙️', name: 'Third Grinder', cost: 320, req: 'grinder2', desc: 'Prep three pucks at once.' },
  { id: 'gbw', cat: 'equip', icon: '⚖️', name: 'Grind-by-Weight', cost: 380, desc: 'Grinders dose exactly 18.0g and dial themselves in. One tap!' },
  { id: 'tamper_cal', cat: 'equip', icon: '🔩', name: 'Calibrated Tamper', cost: 70, desc: 'Clicks at the right pressure — a much bigger sweet spot.' },
  { id: 'tamper_auto', cat: 'equip', icon: '🤖', name: 'Auto Tamper + Distributor', cost: 260, req: 'tamper_cal', desc: 'Distributes and tamps perfectly in one tap.' },
  { id: 'machine2', cat: 'equip', icon: '☕', name: 'Two-Group Machine', cost: 260, desc: 'Pull two shots at the same time.' },
  { id: 'machine3', cat: 'equip', icon: '☕', name: 'Three-Group Pro Machine', cost: 650, req: 'machine2', desc: 'A gleaming copper beast. Three shots at once.' },
  { id: 'volumetric', cat: 'equip', icon: '🎯', name: 'Volumetric Shots', cost: 360, desc: 'Machine stops every shot at exactly 36g.' },
  { id: 'wand2', cat: 'equip', icon: '🥛', name: 'Second Steam Wand', cost: 160, desc: 'Steam two pitchers at once (use two thumbs!).' },
  { id: 'autosteam', cat: 'equip', icon: '🌡️', name: 'Auto Milk Steamer', cost: 420, desc: 'Pick a texture, walk away. Perfect milk every time.' },
  { id: 'oven', cat: 'equip', icon: '🔥', name: 'Pastry Oven', cost: 200, desc: 'Bake croissants to sell with drinks. 2 trays.' },
  { id: 'oven_big', cat: 'equip', icon: '🔥', name: 'Double Deck Oven', cost: 360, req: 'oven', desc: '4 trays of baking.' },
  { id: 'dishwasher', cat: 'equip', icon: '🫧', name: 'Dishwasher', cost: 240, desc: 'Load every dirty dish and wash them all at once.' },
  { id: 'mugs1', cat: 'equip', icon: '☕', name: 'More Mugs (+3)', cost: 45, desc: 'Fewer trips to the sink.' },
  { id: 'mugs2', cat: 'equip', icon: '☕', name: 'Even More Mugs (+3)', cost: 90, req: 'mugs1', desc: 'A proper mug wall.' },
  { id: 'pitchers1', cat: 'equip', icon: '🫗', name: 'More Pitchers (+2)', cost: 50, desc: 'More milk pitchers in rotation.' },

  // Menu
  { id: 'vanilla', cat: 'menu', icon: '🌼', name: 'Vanilla Syrup', cost: 40, desc: 'Customers may ask for vanilla.' },
  { id: 'caramel', cat: 'menu', icon: '🍮', name: 'Caramel Syrup', cost: 50, desc: 'Sweet and buttery.' },
  { id: 'hazelnut', cat: 'menu', icon: '🌰', name: 'Hazelnut Syrup', cost: 60, desc: 'Nutty goodness.' },
  { id: 'lavender', cat: 'menu', icon: '💜', name: 'Lavender Syrup', cost: 80, req: 'vanilla', desc: 'Fancy floral lattes.' },
  { id: 'flatwhite', cat: 'menu', icon: '🥛', name: 'Flat White', cost: 70, desc: 'Silky microfoam, very little foam.' },
  { id: 'cortado', cat: 'menu', icon: '🥃', name: 'Cortado', cost: 70, desc: 'Equal-ish espresso and warm milk.' },
  { id: 'mocha', cat: 'menu', icon: '🍫', name: 'Mocha', cost: 90, desc: 'Chocolate sauce + espresso + milk.' },
  { id: 'oat', cat: 'menu', icon: '🌾', name: 'Oat Milk', cost: 60, desc: 'Alt milk (+$0.60).' },
  { id: 'almond', cat: 'menu', icon: '🌰', name: 'Almond Milk', cost: 60, desc: 'Alt milk (+$0.60).' },
  { id: 'cinnamon', cat: 'menu', icon: '🟤', name: 'Cinnamon Shaker', cost: 30, desc: 'A dusting on top.' },
  { id: 'cocoa', cat: 'menu', icon: '🍫', name: 'Cocoa Shaker', cost: 30, desc: 'A dusting on top.' },
  { id: 'whip', cat: 'menu', icon: '☁️', name: 'Whipped Cream', cost: 50, desc: 'Fluffy topping.' },
  { id: 'drizzle', cat: 'menu', icon: '🍯', name: 'Caramel Drizzle', cost: 50, desc: 'Criss-cross caramel.' },
  { id: 'muffin', cat: 'menu', icon: '🧁', name: 'Blueberry Muffins', cost: 60, req: 'oven', desc: 'Bake muffins too.' },
  { id: 'cookie', cat: 'menu', icon: '🍪', name: 'Cookies', cost: 60, req: 'oven', desc: 'Quick bakes, popular add-on.' },
  { id: 'cinnroll', cat: 'menu', icon: '🌀', name: 'Cinnamon Rolls', cost: 100, req: 'oven', desc: 'Pricey and beloved.' },

  // Latte art classes
  { id: 'art_tulip', cat: 'art', icon: '🌷', name: 'Tulip Class', cost: 80, desc: 'Learn the stacked tulip.' },
  { id: 'art_paw', cat: 'art', icon: '🐾', name: 'Paw Print Class', cost: 110, desc: 'Every critter wants one.' },
  { id: 'art_rosetta', cat: 'art', icon: '🌿', name: 'Rosetta Class', cost: 160, req: 'art_tulip', desc: 'The classic fern leaf.' },
  { id: 'art_swan', cat: 'art', icon: '🦢', name: 'Swan Class', cost: 260, req: 'art_rosetta', desc: 'Show-stopper art. Big tips.' },

  // Decor
  { id: 'decor1', cat: 'decor', icon: '🪴', name: 'Plants', cost: 90, desc: '+patience, +tips.' },
  { id: 'decor2', cat: 'decor', icon: '💡', name: 'Cozy Lighting', cost: 180, req: 'decor1', desc: '+patience, +tips.' },
  { id: 'decor3', cat: 'decor', icon: '🎨', name: 'Critter Mural', cost: 350, req: 'decor2', desc: '+patience, +tips, more customers.' },
  { id: 'decor4', cat: 'decor', icon: '🎶', name: 'Record Player', cost: 500, req: 'decor3', desc: 'Lo-fi beats. Everyone relaxes.' },
];

export const STAFF_TASKS = {
  none:    { name: 'Break', icon: '😴', desc: 'Not working.' },
  orders:  { name: 'Orders', icon: '🧾', desc: 'Takes customer orders at the register.' },
  dishes:  { name: 'Dishes', icon: '🧽', desc: 'Washes dirty mugs and pitchers.' },
  pucks:   { name: 'Puck Prep', icon: '⚙️', desc: 'Grinds, distributes and tamps pucks.' },
  shots:   { name: 'Shots', icon: '☕', desc: 'Loads pucks, pulls shots, and moves them to the tray. Nudges the grinder dial if shots run off.' },
  milk:    { name: 'Milk', icon: '🥛', desc: 'Steams milk for open tickets.' },
  baking:  { name: 'Baking', icon: '🥐', desc: 'Keeps the pastry case stocked.', req: 'oven' },
};

export const STAFF_SPECIES = ['otter', 'highland', 'fox', 'crow', 'rat', 'chinchilla', 'macaw', 'cow', 'chicken', 'tortoise', 'emu', 'bullfrog', 'snake'];
