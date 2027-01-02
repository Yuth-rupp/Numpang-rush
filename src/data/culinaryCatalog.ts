import type {
  DishId,
  OrderModifier,
  PrepIngredientId,
  RegularCharacter,
  SaveData,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'num_pang_rush_realistic_v2';

export const SEAR_WINDOW_BASE: [number, number] = [55, 92];
export const CHAR_LIMIT = 120;

export const MILK_TARGET_REGULAR: [number, number] = [22, 36];
export const MILK_TARGET_LIGHT: [number, number] = [10, 20];
export const SYRUP_TARGET_REGULAR: [number, number] = [18, 32];
export const SYRUP_TARGET_LIGHT: [number, number] = [10, 18];

export interface DishStepPictogram {
  iconKey:
    | 'kettle'
    | 'glass'
    | 'milk'
    | 'syrup'
    | 'ice'
    | 'espresso'
    | 'tea'
    | 'lime'
    | 'stir'
    | 'bread'
    | 'split'
    | 'pate'
    | 'pork'
    | 'egg'
    | 'toppings'
    | 'sauce'
    | 'wrap'
    | 'steamer'
    | 'bowl'
    | 'plate'
    | 'mango'
    | 'coconut'
    | 'noodle_bowl'
    | 'noodles'
    | 'nbc_veg'
    | 'gravy_pot';
  label: string;
}

export interface DishSpec {
  id: DishId;
  name: string;
  khmer: string;
  shortName: string;
  basePrice: number;
  unlockDay: number;
  stationHint: string;
  steps: string[];
  visualSteps: DishStepPictogram[];
  proTip: string;
  allowedMods: OrderModifier[];
}

export const DISH_SPECS: Record<DishId, DishSpec> = {
  num_pang: {
    id: 'num_pang',
    name: 'Classic Num Pang',
    khmer: 'នំប៉័ងសាច់ជ្រូក',
    shortName: 'Num Pang',
    basePrice: 12,
    unlockDay: 1,
    stationHint: 'Grill · Board',
    steps: [
      'Toast baguette on charcoal grill (or take raw bread)',
      'Tap bread to slice it open',
      'Spread pork liver pâté evenly',
      'Grill & glaze lemongrass pork on both sides',
      'Layer pickles, cucumber & herbs, and chili',
      'Drizzle tuk trey sauce & wrap in kraft paper',
    ],
    visualSteps: [
      { iconKey: 'bread', label: 'Toast Bread' },
      { iconKey: 'split', label: 'Slice & Pâté' },
      { iconKey: 'pork', label: 'Grill Pork' },
      { iconKey: 'toppings', label: 'Veg & Chili' },
      { iconKey: 'wrap', label: 'Sauce & Wrap' },
    ],
    proTip:
      'Toast the baguette golden, brush pork with honey glaze, and finish with house sauce for S-Rank.',
    allowedMods: ['no_chili', 'extra_pickles', 'double_pork', 'add_egg', 'extra_spicy'],
  },
  coffee: {
    id: 'coffee',
    name: 'Phnom Penh Iced Milk Coffee',
    khmer: 'កាហ្វេទឹកដោះគោទឹកកក',
    shortName: 'Iced Coffee',
    basePrice: 9,
    unlockDay: 1,
    stationHint: 'Drinks Bar',
    steps: [
      'Tap the brass kettle to brew dark roast',
      'Tap Glasses to set a tall glass',
      'Tap Milk to pour condensed milk',
      'Tap Ice to add crushed ice',
      'Tap Coffee to pour dark roast — ready to serve',
    ],
    visualSteps: [
      { iconKey: 'kettle', label: 'Brew Kettle' },
      { iconKey: 'milk', label: 'Add Milk' },
      { iconKey: 'ice', label: 'Crushed Ice' },
      { iconKey: 'espresso', label: 'Pour Coffee' },
    ],
    proTip:
      'One tap pours the exact milk the ticket asks for, and coffee blends automatically.',
    allowedMods: ['light_sweet', 'no_ice', 'double_shot'],
  },
  lime_tea: {
    id: 'lime_tea',
    name: 'Kampot Iced Lime Tea',
    khmer: 'តែក្រូចឆ្មារទឹកកក',
    shortName: 'Lime Tea',
    basePrice: 9,
    unlockDay: 1,
    stationHint: 'Drinks Bar',
    steps: [
      'Tap the brass kettle to steep amber red tea',
      'Tap Glasses to set a tall glass',
      'Tap Syrup to pour palm-cane syrup',
      'Tap Ice to add crushed ice',
      'Tap Red Tea to pour & squeeze Kampot lime',
    ],
    visualSteps: [
      { iconKey: 'syrup', label: 'Add Syrup' },
      { iconKey: 'ice', label: 'Crushed Ice' },
      { iconKey: 'tea', label: 'Pour Red Tea' },
      { iconKey: 'lime', label: 'Squeeze Lime' },
    ],
    proTip:
      'One tap pours the right sweetness, and Kampot lime tea blends automatically on pour.',
    allowedMods: ['light_sweet', 'no_ice', 'extra_lime'],
  },
  num_banh_chok: {
    id: 'num_banh_chok',
    name: 'Khmer Num Banh Chok',
    khmer: 'នំបញ្ចុក',
    shortName: 'Num Banh Chok',
    basePrice: 13,
    unlockDay: 2,
    stationHint: 'Gravy Pot · Board',
    steps: [
      'Set a stoneware noodle bowl on the board',
      'Add fresh coiled Khmer rice noodles',
      'Top with cucumber, bean sprouts, long beans, banana blossom & basil',
      'Ladle hot yellow-green lemongrass & turmeric fish curry gravy',
      'Serve piping hot (skip chili when asked No Chili)',
    ],
    visualSteps: [
      { iconKey: 'noodle_bowl', label: 'Bowl' },
      { iconKey: 'noodles', label: 'Rice Noodles' },
      { iconKey: 'nbc_veg', label: 'Fresh Herbs' },
      { iconKey: 'gravy_pot', label: 'Hot Gravy' },
    ],
    proTip:
      'Keep the fish curry gravy pot simmering hot — extra veg and extra gravy orders need two taps each.',
    allowedMods: ['extra_veg', 'extra_gravy', 'no_chili'],
  },
  mango_rice: {
    id: 'mango_rice',
    name: 'Kampot Mango Sticky Rice',
    khmer: 'បាយដំណើបស្វាយ',
    shortName: 'Mango Rice',
    basePrice: 11,
    unlockDay: 2,
    stationHint: 'Steamer · Board',
    steps: [
      'Steam pandan sticky rice in the bamboo basket',
      'Place a banana-leaf bowl on the board',
      'Scoop warm sticky rice into the bowl',
      'Add fresh chopped Kampot mango',
      'Drizzle salted coconut cream',
    ],
    visualSteps: [
      { iconKey: 'steamer', label: 'Steam Rice' },
      { iconKey: 'bowl', label: 'Leaf Bowl' },
      { iconKey: 'mango', label: 'Fresh Mango' },
      { iconKey: 'coconut', label: 'Coconut Cream' },
    ],
    proTip:
      'Keep the bamboo steamer hot so every scoop of sticky rice lands fragrant and warm.',
    allowedMods: ['extra_mango'],
  },
  bai_sach_chrouk: {
    id: 'bai_sach_chrouk',
    name: 'Grilled Pork & Egg Rice',
    khmer: 'បាយសាច់ជ្រូក',
    shortName: 'Pork & Egg Rice',
    basePrice: 15,
    unlockDay: 3,
    stationHint: 'Grill · Steamer · Board',
    steps: [
      'Place a ceramic plate & scoop steamed rice',
      'Grill & glaze lemongrass pork on both sides',
      'Fry a lacy crispy egg in the iron skillet',
      'Top with pickles, cucumber & herbs, and chili',
      'Finish with house tuk trey sauce drizzle',
    ],
    visualSteps: [
      { iconKey: 'plate', label: 'Plate & Rice' },
      { iconKey: 'pork', label: 'Grill Pork' },
      { iconKey: 'egg', label: 'Skillet Egg' },
      { iconKey: 'toppings', label: 'Pickles & Herbs' },
      { iconKey: 'sauce', label: 'Tuk Trey' },
    ],
    proTip:
      'Fry the skillet egg while the pork finishes side two so both plate piping hot together.',
    allowedMods: ['no_chili', 'extra_pickles', 'double_pork', 'extra_spicy'],
  },
  num_pang_special: {
    id: 'num_pang_special',
    name: 'Royal Special Num Pang',
    khmer: 'នំប៉័ងប៉ាតេពិសេស',
    shortName: 'Royal Special',
    basePrice: 18,
    unlockDay: 4,
    stationHint: 'Grill · Skillet · Board',
    steps: [
      'Toast, slice baguette & spread liver pâté',
      'Grill & glaze 2× lemongrass pork cutlets',
      'Fry a crispy egg in the cast-iron skillet',
      'Add pickles, cucumber & herbs, and chili',
      'Drizzle tuk trey sauce & wrap in kraft paper',
    ],
    visualSteps: [
      { iconKey: 'bread', label: 'Toast & Pâté' },
      { iconKey: 'pork', label: '2× Glazed Pork' },
      { iconKey: 'egg', label: 'Crispy Egg' },
      { iconKey: 'toppings', label: 'Veg & Chili' },
      { iconKey: 'wrap', label: 'Sauce & Wrap' },
    ],
    proTip:
      'Use the warming rack to keep both glazed pork cutlets hot while your egg crisps up.',
    allowedMods: ['no_chili', 'extra_pickles', 'extra_spicy'],
  },
};

export interface ModifierMeta {
  id: OrderModifier;
  badge: string;
  label: string;
  tone: 'warn' | 'herb' | 'gold' | 'cool';
}

export const MODIFIER_META: Record<OrderModifier, ModifierMeta> = {
  no_chili: { id: 'no_chili', badge: 'No Chili', label: 'No Chili', tone: 'warn' },
  extra_pickles: { id: 'extra_pickles', badge: '2× Pickle', label: 'Extra Pickles', tone: 'herb' },
  double_pork: { id: 'double_pork', badge: '2× Pork', label: 'Double Pork', tone: 'gold' },
  add_egg: { id: 'add_egg', badge: '+Egg', label: 'Add Crispy Egg', tone: 'gold' },
  light_sweet: { id: 'light_sweet', badge: 'Light Sweet', label: 'Light Sweet', tone: 'cool' },
  no_ice: { id: 'no_ice', badge: 'No Ice', label: 'No Ice', tone: 'cool' },
  extra_spicy: { id: 'extra_spicy', badge: '2× Chili', label: 'Extra Spicy', tone: 'warn' },
  double_shot: { id: 'double_shot', badge: '2× Shot', label: 'Double Shot', tone: 'gold' },
  extra_lime: { id: 'extra_lime', badge: '2× Lime', label: 'Extra Lime', tone: 'herb' },
  extra_mango: { id: 'extra_mango', badge: '2× Mango', label: 'Extra Mango', tone: 'gold' },
  extra_veg: { id: 'extra_veg', badge: '2× Veg', label: 'Extra Vegetables', tone: 'herb' },
  extra_gravy: { id: 'extra_gravy', badge: '2× Gravy', label: 'Extra Gravy', tone: 'gold' },
};

export interface PrepIngredientMeta {
  id: PrepIngredientId;
  label: string;
  short: string;
  unlockDay: number;
  unlimited?: boolean;
  accent: string;
}

export const PREP_INGREDIENTS: Record<PrepIngredientId, PrepIngredientMeta> = {
  pate: {
    id: 'pate',
    label: 'Pork Liver Pâté',
    short: 'Pâté',
    unlockDay: 1,
    unlimited: true,
    accent: '#b47462',
  },
  pickles: {
    id: 'pickles',
    label: 'Papaya Pickles',
    short: 'Pickles',
    unlockDay: 1,
    accent: '#ea7c2a',
  },
  herbs: {
    id: 'herbs',
    label: 'Cucumber & Herbs',
    short: 'Herbs',
    unlockDay: 1,
    accent: '#2E9E6B',
  },
  chili: {
    id: 'chili',
    label: "Bird's-Eye Chili",
    short: 'Chili',
    unlockDay: 1,
    accent: '#d63c34',
  },
  mango: {
    id: 'mango',
    label: 'Kampot Mango',
    short: 'Mango',
    unlockDay: 2,
    accent: '#F2B134',
  },
};

export type UpgradeIconKey =
  | 'charcoal_grade'
  | 'wide_grill'
  | 'damascus_cleaver'
  | 'brass_brewer'
  | 'double_board'
  | 'night_decor'
  | 'extra_seat'
  | 'speed_stations'
  | 'festive_decor'
  | 'helper_restock';

export interface UpgradeSpec {
  id: UpgradeIconKey;
  name: string;
  costs: number[];
  descs: string[];
}

export const UPGRADES: UpgradeSpec[] = [
  {
    id: 'charcoal_grade',
    name: 'Mangrove Hardwood Coals',
    costs: [25, 55],
    descs: [
      'Hotter steady embers (+20% sear speed) & wider golden zone.',
      'Master charcoal bed (+38% sear speed) & forgiving sear band.',
    ],
  },
  {
    id: 'wide_grill',
    name: '3rd Cast-Iron Grill Grate',
    costs: [45],
    descs: ['Adds a 3rd charcoal grate slot for simultaneous grilling & toasting.'],
  },
  {
    id: 'damascus_cleaver',
    name: 'Damascus Cleaver & Deep Pans',
    costs: [35, 75],
    descs: [
      'Chop produce in 2 swift cuts & expand ingredient pans to 7 portions.',
      'Deep stainless mise-en-place pans holding 9 portions each.',
    ],
  },
  {
    id: 'brass_brewer',
    name: 'Brass Double-Filter Pot',
    costs: [35, 70],
    descs: [
      'Faster cloth-sock brew (1.6s) & 4-shot kettle capacity.',
      'Rapid brew (1.1s) & 5-shot kettle keeping brew hot longer.',
    ],
  },
  {
    id: 'double_board',
    name: 'Wide Teak Prep Counter',
    costs: [60],
    descs: ['Unlocks a 2nd side-by-side teak board to prep two dishes at once.'],
  },
  {
    id: 'night_decor',
    name: 'Silk Lanterns & Signboard',
    costs: [30, 65, 110],
    descs: [
      'Extra silk lanterns & +15% tips and customer patience.',
      'Hand-painted wooden signboard & +30% tips and patience.',
      'Golden bell, festive lanterns & +45% tips and patience.',
    ],
  },
  {
    id: 'extra_seat',
    name: 'Extra Teak Counter Stool',
    costs: [40],
    descs: [
      'Adds an extra seat at the counter so up to 4 customers can order together.',
    ],
  },
  {
    id: 'speed_stations',
    name: 'Turbine Fan & Dual Burner',
    costs: [50, 95],
    descs: [
      'Brew, steam, and simmer 25% faster while keeping food warm longer.',
      'High-output burner: 45% faster stations & gentle warmth retention.',
    ],
  },
  {
    id: 'festive_decor',
    name: 'Marigold Garlands & Chimes',
    costs: [35, 70],
    descs: [
      'Hand-strung golden marigolds & brass chimes on your cart (+10% tips & patience).',
      'Full festival canopy with twinkling lights (+20% tips & patience).',
    ],
  },
  {
    id: 'helper_restock',
    name: 'Cart Apprentice (Restocker)',
    costs: [65, 115],
    descs: [
      'Friendly helper refills low ingredient pans (+2 scoops) every 10s automatically.',
      'Quick apprentice refills low pans (+3 scoops) every 6s and tops up empty pots.',
    ],
  },
];

export interface BadgeSpec {
  id: string;
  iconKey:
    | 'plate'
    | 'flame'
    | 'coffee'
    | 'citrus'
    | 'knife'
    | 'star'
    | 'receipt'
    | 'lantern'
    | 'egg'
    | 'crown';
  name: string;
  desc: string;
}

export const BADGES: BadgeSpec[] = [
  { id: 'first_service', iconKey: 'plate', name: 'First Street Plate', desc: 'Serve your very first dish.' },
  { id: 'golden_sear', iconKey: 'flame', name: 'Golden Sear', desc: 'Sear both sides of pork perfectly.' },
  { id: 'sweet_ratio', iconKey: 'coffee', name: 'Bullseye Ratio', desc: 'Pour sweet condensed milk or syrup cleanly.' },
  { id: 'citrus_brewer', iconKey: 'citrus', name: 'Kampot Tea Brewer', desc: 'Serve an S-Rank Kampot Iced Lime Tea.' },
  { id: 'prep_master', iconKey: 'knife', name: 'Fresh Mise-en-Place', desc: 'Chop 10 batches of fresh produce.' },
  { id: 'streak_five', iconKey: 'star', name: 'Hot Service Streak', desc: 'Reach a 5× S/A craft streak.' },
  { id: 'three_star_shift', iconKey: 'receipt', name: 'Three-Star Receipt', desc: 'Earn 3 stars on any shift.' },
  { id: 'cart_artisan', iconKey: 'lantern', name: 'Cart Artisan', desc: 'Buy 3 total equipment upgrades.' },
  { id: 'bai_master', iconKey: 'egg', name: 'Morning Market Pro', desc: 'Serve an S-Rank Bai Sach Chrouk.' },
  { id: 'royal_artisan', iconKey: 'crown', name: 'Royal Num Pang Chef', desc: 'Serve an S-Rank Royal Special Num Pang.' },
];

export const REGULARS: RegularCharacter[] = [
  {
    id: 'sovann',
    name: 'Sovann',
    role: 'Art Student',
    age: 'young',
    body: 'slim',
    faceShape: 'heart',
    skin: '#efc097',
    hair: '#1e1b2e',
    shirt: '#d97706',
    accent: '#334155',
    style: 'bob',
    acc: 'tote',
    favDish: 'coffee',
    favMod: 'no_ice',
    greetLines: ['Late studio draft!', 'Need real roast tonight.', 'Smells like charcoal heaven.'],
    returningLines: ['Back for my usual!', 'Same corner, best aroma.', 'Your cart saves my nights.'],
    impatientLines: ['Critique starts soon…', 'Any chance my brew’s close?'],
    praiseLines: ['Pure studio fuel!', 'That ratio is unreal.', 'Crispy perfection!'],
    critiqueLines: ['A bit off my usual…', 'Still nice, keep at it!'],
  },
  {
    id: 'sok',
    name: 'Grandpa Sok',
    role: 'Retired Teacher',
    age: 'elder',
    body: 'round',
    faceShape: 'mature',
    skin: '#d9a178',
    hair: '#cbd5e1',
    shirt: '#e2e8f0',
    accent: '#64748b',
    style: 'short',
    acc: 'glasses',
    favDish: 'num_pang',
    favMod: 'no_chili',
    greetLines: ['Good evening, chef.', 'Warm coals tonight.', 'The bread smells lovely.'],
    returningLines: ['Always a crisp crust here.', 'My evening walk stop.', 'Proper craft takes care.'],
    impatientLines: ['Patience is a virtue, child.', 'Warm bread waits for no one.'],
    praiseLines: ['Reminds me of youth!', 'Textbook sear, child.', 'Magnificent crunch!'],
    critiqueLines: ['Watch the seasoning next time.', 'A touch rushed tonight.'],
  },
  {
    id: 'dara',
    name: 'Dara',
    role: 'Tuk-Tuk Driver',
    age: 'adult',
    body: 'broad',
    faceShape: 'square',
    skin: '#c6885c',
    hair: '#18181b',
    shirt: '#0f766e',
    accent: '#f59e0b',
    style: 'cap',
    acc: 'towel',
    favDish: 'num_pang',
    favMod: 'extra_pickles',
    greetLines: ['Long loop downtown!', 'Traffic was wild tonight.', 'Fire up the grate, boss!'],
    returningLines: ['Parked right around back!', 'Best stall on the strip!', 'Always hits the spot!'],
    impatientLines: ['Got passengers waiting!', 'How’s the pork looking, boss?'],
    praiseLines: ['Smoky pork perfection!', 'That crunch hits hard!', 'Zero crumbs left!'],
    critiqueLines: ['Needs a little more love!', 'Still beats skipping dinner!'],
  },
  {
    id: 'maly',
    name: 'Maly',
    role: 'Architect',
    age: 'adult',
    body: 'slim',
    faceShape: 'oval',
    skin: '#e8b48e',
    hair: '#271e1b',
    shirt: '#be123c',
    accent: '#1e293b',
    style: 'ponytail',
    acc: 'blazer',
    favDish: 'coffee',
    favMod: 'light_sweet',
    greetLines: ['Just clocked out.', 'Ready for something cool.', 'Love those silk lanterns.'],
    returningLines: ['Back after site checks.', 'Silky brew time!', 'Your cart feels so calm.'],
    impatientLines: ['Long day on site…', 'Ready soon, chef?'],
    praiseLines: ['Balanced to the drop!', 'Instant mood lift!', 'Chef’s kiss!'],
    critiqueLines: ['Sweetness was slightly off.', 'Close, thank you!'],
  },
  {
    id: 'bora',
    name: 'Bora',
    role: 'Night Coder',
    age: 'young',
    body: 'slim',
    faceShape: 'round',
    skin: '#f2c7a4',
    hair: '#3b2416',
    shirt: '#3730a3',
    accent: '#e11d48',
    style: 'curly',
    acc: 'headphones',
    favDish: 'mango_rice',
    favMod: 'extra_mango',
    greetLines: ['Midnight snack run!', 'Shipped a patch, hungry.', 'What’s sizzling tonight?'],
    returningLines: ['Back between builds!', 'Refueling at the best stall.', 'Can smell that pandan!'],
    impatientLines: ['My stomach is timing out…', 'Almost compiled?'],
    praiseLines: ['S-tier street craft!', 'Unreal flavor!', '10/10 would queue again!'],
    critiqueLines: ['Bit scuffed, still edible!', 'We’ll patch it next order.'],
  },
  {
    id: 'sreymom',
    name: 'Auntie Sreymom',
    role: 'Flower Seller',
    age: 'elder',
    body: 'round',
    faceShape: 'mature',
    skin: '#d49a6f',
    hair: '#27211d',
    shirt: '#15803d',
    accent: '#f59e0b',
    style: 'bun',
    acc: 'krama',
    favDish: 'mango_rice',
    greetLines: ['Jasmine sold out early.', 'Hello, sweetheart.', 'Breeze feels nice tonight.'],
    returningLines: ['You keep your station neat.', 'Just like home cooking.', 'Saved my appetite for here!'],
    impatientLines: ['Careful with the coals, dear.', 'No rush, just hungry!'],
    praiseLines: ['Golden mango perfection!', 'Bless this kitchen!', 'So fragrant and warm!'],
    critiqueLines: ['Take your time, dear.', 'Good heart, keep practicing.'],
  },
  {
    id: 'rithy',
    name: 'Rithy',
    role: 'Moto Courier',
    age: 'adult',
    body: 'athletic',
    faceShape: 'square',
    skin: '#cf9266',
    hair: '#18181b',
    shirt: '#1d4ed8',
    accent: '#e2e8f0',
    style: 'cap',
    acc: 'shades',
    favDish: 'bai_sach_chrouk',
    favMod: 'double_pork',
    greetLines: ['Quick pit stop!', 'Helmet finally off.', 'Got room on the grill?'],
    returningLines: ['Midnight checkpoint!', 'Fastest craft in town.', 'Same stall, same magic.'],
    impatientLines: ['Next ping drops any sec!', 'Fueling up soon?'],
    praiseLines: ['Crisp egg, smoky pork!', 'Fire service!', 'Ready to ride!'],
    critiqueLines: ['Missed a detail there, chef.', 'Thanks anyway!'],
  },
  {
    id: 'lina',
    name: 'Lina',
    role: 'Market Baker',
    age: 'young',
    body: 'slim',
    faceShape: 'oval',
    skin: '#e9ba96',
    hair: '#451a03',
    shirt: '#047857',
    accent: '#fef3c7',
    style: 'braid',
    acc: 'apron',
    favDish: 'num_pang',
    greetLines: ['Just finished baking!', 'Love checking your crust.', 'Nice ember glow tonight.'],
    returningLines: ['Baker’s seal of approval!', 'Trading flour for dinner.', 'Always fresh herbs here!'],
    impatientLines: ['Careful not to toast too dark!', 'Getting hungry over here.'],
    praiseLines: ['That crust crackled!', 'Silky pâté spread!', 'Respect the craft!'],
    critiqueLines: ['A toast on the coals helps!', 'Warm effort!'],
  },
  {
    id: 'chenda',
    name: 'Chenda',
    role: 'Classical Dancer',
    age: 'young',
    body: 'slim',
    faceShape: 'heart',
    skin: '#ecc19c',
    hair: '#1c1917',
    shirt: '#831843',
    accent: '#fbbf24',
    style: 'floral_bun',
    acc: 'flower',
    favDish: 'lime_tea',
    favMod: 'light_sweet',
    greetLines: ['Evening rehearsal ended!', 'Craving fresh Kampot lime.', 'Your lantern glow is lovely.'],
    returningLines: ['Back for my cool lime tea!', 'Always refreshes my voice.', 'Nothing beats this corner.'],
    impatientLines: ['The tea kettle smells ready…', 'So thirsty after dancing!'],
    praiseLines: ['Bright, crisp & fragrant!', 'Graceful balance, chef!', 'Pure Kampot sunshine!'],
    critiqueLines: ['Could use brighter lime!', 'Still lovely, thank you!'],
  },
  {
    id: 'vannak',
    name: 'Dr. Vannak',
    role: 'Night ER Doctor',
    age: 'adult',
    body: 'broad',
    faceShape: 'square',
    skin: '#d29a70',
    hair: '#1e293b',
    shirt: '#0f172a',
    accent: '#38bdf8',
    style: 'parted',
    acc: 'stethoscope',
    favDish: 'num_pang_special',
    favMod: 'extra_spicy',
    greetLines: ['Just cleared a long shift!', 'Need something hearty tonight.', 'Double heat keeps me sharp.'],
    returningLines: ['Back on my dinner break!', 'Best medicine in Phnom Penh.', 'Smells like the Royal Special!'],
    impatientLines: ['My pager might buzz soon…', 'Ready when you are, chef.'],
    praiseLines: ['Best meal of my week!', 'Rich glaze & perfect egg!', 'Prescribed: more of this!'],
    critiqueLines: ['Could use extra care next shift.', 'Appreciate the hot meal!'],
  },
];

export function defaultSave(): SaveData {
  return {
    coins: 0,
    day: 1,
    bestDayProfit: 0,
    totalServed: 0,
    perfectDishes: 0,
    bestStreak: 0,
    choppedBatches: 0,
    mode: 'cozy',
    language: 'en',
    muted: false,
    volume: 0.72,
    ambienceVolume: 0.45,
    musicVolume: 0.42,
    hintsEnabled: true,
    upgrades: {
      charcoal_grade: 0,
      wide_grill: 0,
      damascus_cleaver: 0,
      brass_brewer: 0,
      double_board: 0,
      night_decor: 0,
      extra_seat: 0,
      speed_stations: 0,
      festive_decor: 0,
      helper_restock: 0,
    },
    badges: {},
    visits: {},
    seenDishes: {},
    introSeenDishes: {},
    tutorialSeen: false,
    activeShift: null,
  };
}

function sanitizeItemsSold(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out[key] = Math.floor(val);
    }
  }
  return out;
}

function sanitizeActiveShift(
  raw: SaveData['activeShift'] | undefined,
  savedDay: number
): SaveData['activeShift'] {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.day !== savedDay) return null;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const servedToday = num(raw.servedToday);
  const wasteCost = num(raw.wasteCost);
  if (servedToday === 0 && wasteCost === 0) return null;
  return {
    day: savedDay,
    servedToday,
    grossSales: num(raw.grossSales),
    craftTips: num(raw.craftTips),
    streakBonusTotal: num(raw.streakBonusTotal),
    wasteCost,
    streak: num(raw.streak),
    bestStreakToday: num(raw.bestStreakToday),
    perfectToday: num(raw.perfectToday),
    bestDishScore: num(raw.bestDishScore),
    bestDishLabel: typeof raw.bestDishLabel === 'string' ? raw.bestDishLabel : '',
    itemsSold: sanitizeItemsSold(raw.itemsSold),
    comboBonusTotal: num(raw.comboBonusTotal),
    specialBonusTotal: num(raw.specialBonusTotal),
    deliveryBonusTotal: num(raw.deliveryBonusTotal),
    rushTipsTotal: num(raw.rushTipsTotal),
    festivalBonusTotal: num(raw.festivalBonusTotal),
    freshCutBonusTotal: num(raw.freshCutBonusTotal),
    helperRestocks: num(raw.helperRestocks),
  };
}

export function loadSave(): SaveData {
  const base = defaultSave();
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const savedDay =
      typeof parsed.day === 'number' && Number.isFinite(parsed.day) && parsed.day >= 1
        ? Math.floor(parsed.day)
        : base.day;
    return {
      ...base,
      ...parsed,
      day: savedDay,
      language: parsed.language === 'km' ? 'km' : 'en',
      hintsEnabled: typeof parsed.hintsEnabled === 'boolean' ? parsed.hintsEnabled : true,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      badges: { ...(parsed.badges || {}) },
      visits: { ...(parsed.visits || {}) },
      seenDishes: { ...(parsed.seenDishes || {}) },
      introSeenDishes: { ...(parsed.introSeenDishes || {}) },
      tutorialSeen:
        typeof parsed.tutorialSeen === 'boolean'
          ? parsed.tutorialSeen
          : savedDay > 1 || (typeof parsed.totalServed === 'number' && parsed.totalServed >= 3),
      mode: parsed.mode === 'chef' || parsed.mode === 'cozy' ? parsed.mode : base.mode,
      volume:
        typeof parsed.volume === 'number' && !Number.isNaN(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : base.volume,
      ambienceVolume:
        typeof parsed.ambienceVolume === 'number' && !Number.isNaN(parsed.ambienceVolume)
          ? Math.max(0, Math.min(1, parsed.ambienceVolume))
          : base.ambienceVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number' && !Number.isNaN(parsed.musicVolume)
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : base.musicVolume,
      activeShift: sanitizeActiveShift(parsed.activeShift, savedDay),
    };
  } catch {
    return base;
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in private sandboxes
  }
}

export function getUnlockedDishes(day: number, mode?: 'cozy' | 'chef'): DishId[] {
  if (mode === 'cozy') {
    if (day <= 1) return ['coffee', 'num_pang'];
    if (day === 2) return ['coffee', 'num_pang', 'num_banh_chok'];
    if (day === 3) return ['coffee', 'num_pang', 'num_banh_chok', 'bai_sach_chrouk'];
  }
  return (Object.keys(DISH_SPECS) as DishId[]).filter((id) => DISH_SPECS[id].unlockDay <= day);
}

export interface UnlockedCounterFeatures {
  dishes: DishId[];
  hasEggSkillet: boolean;
  hasNumBanhChok: boolean;
  hasMangoRice: boolean;
  hasRicePlate: boolean;
  hasSteamer: boolean;
  hasLimeTea: boolean;
}

export function getUnlockedCounterFeatures(
  day: number,
  mode?: 'cozy' | 'chef',
  activeOrders?: Array<{ dishId: DishId; modifiers: OrderModifier[]; secondaryItem?: { dishId: DishId; modifiers: OrderModifier[] } }>
): UnlockedCounterFeatures {
  const dishes = getUnlockedDishes(day, mode);
  const dishSet = new Set<DishId>(dishes);
  let orderNeedsEgg = false;
  if (activeOrders) {
    for (const o of activeOrders) {
      dishSet.add(o.dishId);
      if (o.modifiers.includes('add_egg')) orderNeedsEgg = true;
      if (o.secondaryItem) {
        dishSet.add(o.secondaryItem.dishId);
        if (o.secondaryItem.modifiers.includes('add_egg')) orderNeedsEgg = true;
      }
    }
  }
  const hasNumBanhChok = dishSet.has('num_banh_chok');
  const hasMangoRice = dishSet.has('mango_rice');
  const hasRicePlate = dishSet.has('bai_sach_chrouk');
  const hasEggSkillet =
    hasRicePlate || dishSet.has('num_pang_special') || orderNeedsEgg;
  const hasSteamer = hasMangoRice || hasRicePlate;
  const hasLimeTea = dishSet.has('lime_tea');
  return {
    dishes,
    hasEggSkillet,
    hasNumBanhChok,
    hasMangoRice,
    hasRicePlate,
    hasSteamer,
    hasLimeTea,
  };
}

export function getMaxConcurrentCustomers(
  day: number,
  upgrades?: Record<string, number>,
  mode?: 'cozy' | 'chef'
): number {
  if (mode === 'cozy') {
    if (day <= 1) return 1;
    if (day <= 3) return 2;
  }
  const base = day <= 1 ? 1 : day === 2 ? 2 : 3;
  const bonus = (upgrades?.extra_seat || 0) >= 1 ? 1 : 0;
  return Math.min(4, base + bonus);
}

export const COMBO_SET_BONUS = 5;
export const DAILY_SPECIAL_BONUS = 4;
export const DELIVERY_FEE_BONUS = 4;
export const FESTIVAL_BONUS = 5;
export const COZY_DAILY_REWARD = 5;

/** Khmer New Year (Choul Chnam Thmey) celebration happens on Day 5 and every 5th day after. */
export function isKhmerNewYearDay(day: number): boolean {
  return day >= 5 && day % 5 === 0;
}

export const FESTIVAL_DISH_POOL: DishId[] = [
  'num_banh_chok',
  'mango_rice',
  'num_pang_special',
  'lime_tea',
];

export interface FriendshipInfo {
  level: 0 | 1 | 2 | 3 | 4;
  tipBonus: number;
  prevAt: number;
  nextAt: number | null;
  progressPct: number;
}

export function getFriendshipLevel(visits: number): FriendshipInfo {
  const v = Math.max(0, Math.floor(visits));
  if (v >= 10) return { level: 4, tipBonus: 4, prevAt: 10, nextAt: null, progressPct: 100 };
  if (v >= 6) {
    return { level: 3, tipBonus: 3, prevAt: 6, nextAt: 10, progressPct: Math.round(((v - 6) / 4) * 100) };
  }
  if (v >= 3) {
    return { level: 2, tipBonus: 2, prevAt: 3, nextAt: 6, progressPct: Math.round(((v - 3) / 3) * 100) };
  }
  if (v >= 1) {
    return { level: 1, tipBonus: 1, prevAt: 1, nextAt: 3, progressPct: Math.round(((v - 1) / 2) * 100) };
  }
  return { level: 0, tipBonus: 0, prevAt: 0, nextAt: 1, progressPct: 0 };
}

export function getOrdersForDay(day: number): number {
  if (day <= 1) return 6;
  if (day === 2) return 8;
  if (day === 3) return 10;
  if (day === 4) return 12;
  return Math.min(18, 12 + (day - 4) * 2);
}

/** Deterministic daily special rotating across dishes unlocked by that day. */
export function getDailySpecial(day: number, mode?: 'cozy' | 'chef'): DishId {
  if (day <= 1) return 'num_pang';
  if (day === 2) return 'num_banh_chok';
  if (day === 3) return 'bai_sach_chrouk';
  const unlocked = getUnlockedDishes(day, mode);
  return unlocked[(day - 1) % unlocked.length] || 'num_pang';
}

/** Friendly rush hour window (disabled before Day 4 in Cozy mode). */
export function getRushHourWindow(day: number, mode?: 'cozy' | 'chef'): [number, number] | null {
  if (mode === 'cozy' && day < 4) return null;
  if (day < 2) return null;
  const target = getOrdersForDay(day);
  const start = Math.max(2, Math.floor(target * 0.38));
  const end = Math.min(target - 1, Math.ceil(target * 0.72));
  return end >= start ? [start, end] : null;
}

export function isOrderInRushHour(
  day: number,
  orderZeroIndex: number,
  mode?: 'cozy' | 'chef'
): boolean {
  const win = getRushHourWindow(day, mode);
  if (!win) return false;
  return orderZeroIndex >= win[0] && orderZeroIndex <= win[1];
}

export function getDayStarTargets(day: number): {
  ordersTarget: number;
  twoStarCoins: number;
  threeStarCoins: number;
} {
  const ordersTarget = getOrdersForDay(day);
  const expectedPerOrder = day <= 1 ? 18 : day === 2 ? 21 : day === 3 ? 23 : 25;
  const expectedMax = ordersTarget * expectedPerOrder;
  return {
    ordersTarget,
    twoStarCoins: Math.round(expectedMax * 0.45),
    threeStarCoins: Math.round(expectedMax * 0.72),
  };
}

export function getNextDayUnlockNote(completedDay: number, mode?: 'cozy' | 'chef'): string {
  if (mode === 'cozy') {
    if (completedDay === 1) return 'Tomorrow: Num Banh Chok (Rice Noodles)';
    if (completedDay === 2) return 'Tomorrow: Bai Sach Chrouk (Pork & Egg Rice)';
    if (completedDay === 3) {
      return 'Tomorrow: Lime Tea, Mango Rice, Special Num Pang, Combos & Tuk-Tuk Delivery!';
    }
    if (isKhmerNewYearDay(completedDay + 1)) {
      return 'Tomorrow: Khmer New Year Festival Day! Festive decor & +5¢ special orders!';
    }
    return '';
  }
  if (completedDay === 1) {
    return 'Tomorrow: Num Banh Chok, Mango Rice, 2-Item Combos & Rush Hour!';
  }
  if (completedDay === 2) {
    return 'Tomorrow: Bai Sach Chrouk (Pork & Egg Rice) & Cast-Iron Skillet';
  }
  if (completedDay === 3) {
    return 'Tomorrow: Royal Special Num Pang & Tuk-Tuk Delivery Orders!';
  }
  if (isKhmerNewYearDay(completedDay + 1)) {
    return 'Tomorrow: Khmer New Year Festival Day! Festive decor & +5¢ special orders!';
  }
  return '';
}

export function getSearWindow(upgrades: Record<string, number>): [number, number] {
  const lvl = upgrades.charcoal_grade || 0;
  if (lvl >= 2) return [46, 100];
  if (lvl === 1) return [50, 96];
  return [SEAR_WINDOW_BASE[0], SEAR_WINDOW_BASE[1]];
}

export function getGrillSpeedMultiplier(upgrades: Record<string, number>): number {
  const lvl = upgrades.charcoal_grade || 0;
  if (lvl >= 2) return 1.38;
  if (lvl === 1) return 1.2;
  return 1.0;
}

export function getGrillSlotCount(upgrades: Record<string, number>): number {
  return (upgrades.wide_grill || 0) >= 1 ? 3 : 2;
}

export function getBoardCount(upgrades: Record<string, number>): number {
  return (upgrades.double_board || 0) >= 1 ? 2 : 1;
}

export function getCutsRequired(upgrades: Record<string, number>): number {
  return (upgrades.damascus_cleaver || 0) >= 1 ? 2 : 3;
}

export function getPanCapacity(upgrades: Record<string, number>): number {
  const lvl = upgrades.damascus_cleaver || 0;
  if (lvl >= 2) return 9;
  if (lvl === 1) return 7;
  return 5;
}

export function getBrewerSpecs(upgrades: Record<string, number>): {
  durationMs: number;
  maxShots: number;
} {
  const lvl = upgrades.brass_brewer || 0;
  if (lvl >= 2) return { durationMs: 1100, maxShots: 5 };
  if (lvl === 1) return { durationMs: 1600, maxShots: 4 };
  return { durationMs: 2400, maxShots: 3 };
}

export function getDecorBonus(upgrades: Record<string, number>): number {
  const lanternLvl = upgrades.night_decor || 0;
  const festiveLvl = upgrades.festive_decor || 0;
  return 1 + lanternLvl * 0.15 + festiveLvl * 0.1;
}

export function getStationSpeedMultiplier(upgrades: Record<string, number>): number {
  const lvl = upgrades.speed_stations || 0;
  if (lvl >= 2) return 1.45;
  if (lvl === 1) return 1.25;
  return 1.0;
}

export function getWarmthDecayMultiplier(upgrades: Record<string, number>): number {
  const lvl = upgrades.speed_stations || 0;
  if (lvl >= 2) return 0.6;
  if (lvl === 1) return 0.8;
  return 1.0;
}

export function getHelperRestockIntervalMs(upgrades: Record<string, number>): number {
  const lvl = upgrades.helper_restock || 0;
  if (lvl >= 2) return 6000;
  if (lvl === 1) return 10000;
  return 0;
}
