import type { DishId, DistrictId, GameMode, LanguageCode, SaveData } from '../types/game';

export const MAP_TOTAL_LEVELS = 30;
export const LEVELS_PER_DISTRICT = 6;

export interface DistrictSpec {
  id: DistrictId;
  levelRange: [number, number];
  starsRequired: number;
  nameEn: string;
  nameKm: string;
  khmerSign: string;
  signSub: string;
  subtitleEn: string;
  subtitleKm: string;
  accentColor: string;
  secondaryColor: string;
  backdropFilter: string;
  tintGradient: string;
  lanternColors: Array<'amber' | 'crimson' | 'jade' | 'gold'>;
  regularIds: string[];
  featuredDishes: DishId[];
}

export interface LevelSpec {
  level: number;
  districtId: DistrictId;
  districtIndex: number; // 1..6 inside the district (6 = Festival Rush Finale)
  titleEn: string;
  titleKm: string;
  featuredDish: DishId;
  goalEn: string;
  goalKm: string;
  signatureRegularIds: string[];
  isFestival?: boolean;
}

export interface ChefGoalSpec {
  id: string;
  titleEn: string;
  titleKm: string;
  descEn: string;
  descKm: string;
  rewardCoins: number;
  target: number;
}

export const CHEF_GOALS: ChefGoalSpec[] = [
  {
    id: 'serve_10',
    titleEn: 'Busy Cart',
    titleKm: 'រទេះមមាញឹក',
    descEn: 'Serve 10 guests',
    descKm: 'បម្រើភ្ញៀវ ១០ នាក់',
    rewardCoins: 25,
    target: 10,
  },
  {
    id: 'stars_10',
    titleEn: 'Market Star',
    titleKm: 'ផ្កាយផ្សារ',
    descEn: 'Earn 10 Map Stars',
    descKm: 'រកបានផ្កាយ ១០',
    rewardCoins: 40,
    target: 10,
  },
  {
    id: 'clear_d1',
    titleEn: 'Quay Champion',
    titleKm: 'ជើងឯកមាត់ទន្លេ',
    descEn: 'Finish Riverside Lv 6',
    descKm: 'បញ្ចប់មាត់ទន្លេ វគ្គ ៦',
    rewardCoins: 60,
    target: 1,
  },
];

export function getChefGoalProgress(
  goal: ChefGoalSpec,
  save: SaveData,
  totalMapStars: number
): { current: number; pct: number; completed: boolean; claimed: boolean } {
  let current = 0;
  if (goal.id === 'serve_10') current = save.totalServed || 0;
  else if (goal.id === 'stars_10') current = totalMapStars;
  else if (goal.id === 'clear_d1') current = (save.levelStars?.['6'] || 0) >= 1 || save.day >= 7 ? 1 : 0;
  const completed = current >= goal.target;
  const claimed = Boolean(save.claimedGoals?.[goal.id]);
  return {
    current: Math.min(goal.target, current),
    pct: Math.min(100, Math.round((Math.min(goal.target, current) / Math.max(1, goal.target)) * 100)),
    completed,
    claimed,
  };
}

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'riverside',
    levelRange: [1, 6],
    starsRequired: 0,
    nameEn: 'Riverside',
    nameKm: 'មាត់ទន្លេ',
    khmerSign: 'មាត់ទន្លេ · ស៊ីសុវត្ថិ',
    signSub: 'RIVERSIDE QUAY',
    subtitleEn: 'Golden Mekong breeze & silk lanterns',
    subtitleKm: 'ខ្យល់ទន្លេមេគង្គ និងចង្កៀងសូត្រ',
    accentColor: '#f59e0b',
    secondaryColor: '#0e7490',
    backdropFilter: 'saturate(1.04) brightness(1.02)',
    tintGradient:
      'linear-gradient(180deg, rgba(14, 116, 144, 0.22) 0%, rgba(245, 158, 11, 0.14) 55%, rgba(254, 243, 199, 0.06) 100%)',
    lanternColors: ['amber', 'gold', 'jade', 'amber', 'crimson'],
    regularIds: ['sovann', 'sok', 'dara', 'chenda'],
    featuredDishes: ['coffee', 'num_pang', 'num_banh_chok', 'mango_rice', 'bai_sach_chrouk'],
  },
  {
    id: 'central_market',
    levelRange: [7, 12],
    starsRequired: 10,
    nameEn: 'Central Market',
    nameKm: 'ផ្សារធំថ្មី',
    khmerSign: 'ផ្សារធំថ្មី · ភ្នំពេញ',
    signSub: 'CENTRAL MARKET',
    subtitleEn: 'Art Deco golden dome & lively lunch rush',
    subtitleKm: 'ដំបូលមាសអាតដេកូ និងភ្ញៀវមមាញឹក',
    accentColor: '#eab308',
    secondaryColor: '#1d4ed8',
    backdropFilter: 'saturate(1.1) brightness(1.04) contrast(1.02)',
    tintGradient:
      'linear-gradient(180deg, rgba(234, 179, 8, 0.24) 0%, rgba(251, 191, 36, 0.12) 52%, rgba(29, 78, 216, 0.08) 100%)',
    lanternColors: ['gold', 'amber', 'gold', 'crimson', 'gold'],
    regularIds: ['maly', 'bora', 'lina', 'rithy'],
    featuredDishes: ['num_banh_chok', 'lime_tea', 'bai_sach_chrouk', 'num_pang_special', 'mango_rice'],
  },
  {
    id: 'russian_market',
    levelRange: [13, 18],
    starsRequired: 22,
    nameEn: 'Russian Market',
    nameKm: 'ផ្សារទួលទំពូង',
    khmerSign: 'ផ្សារទួលទំពូង · រាត្រី',
    signSub: 'RUSSIAN MARKET',
    subtitleEn: 'Terracotta awnings & vibrant night craft',
    subtitleKm: 'ដំបូលដីឥដ្ឋ និងសិល្បៈម្ហូបរាត្រី',
    accentColor: '#ea580c',
    secondaryColor: '#047857',
    backdropFilter: 'saturate(1.12) sepia(0.08) brightness(0.97)',
    tintGradient:
      'linear-gradient(180deg, rgba(154, 52, 18, 0.28) 0%, rgba(234, 88, 12, 0.16) 54%, rgba(4, 120, 87, 0.12) 100%)',
    lanternColors: ['crimson', 'amber', 'jade', 'crimson', 'gold'],
    regularIds: ['sreymom', 'vannak', 'dara', 'chenda'],
    featuredDishes: ['num_pang_special', 'num_banh_chok', 'bai_sach_chrouk', 'mango_rice', 'num_pang'],
  },
  {
    id: 'night_market',
    levelRange: [19, 24],
    starsRequired: 36,
    nameEn: 'Night Market',
    nameKm: 'ផ្សាររាត្រី',
    khmerSign: 'ផ្សាររាត្រី · ទឹកអំពៅ',
    signSub: 'NIGHT MARKET',
    subtitleEn: 'Neon lanterns & fresh pressed sugarcane',
    subtitleKm: 'ចង្កៀងរាត្រី និងទឹកអំពៅស្រស់',
    accentColor: '#84cc16',
    secondaryColor: '#7c3aed',
    backdropFilter: 'saturate(1.15) brightness(0.94) contrast(1.04)',
    tintGradient:
      'linear-gradient(180deg, rgba(88, 28, 135, 0.3) 0%, rgba(132, 204, 22, 0.16) 56%, rgba(245, 158, 11, 0.1) 100%)',
    lanternColors: ['jade', 'gold', 'crimson', 'jade', 'amber'],
    regularIds: ['chenda', 'rithy', 'maly', 'vannak'],
    featuredDishes: ['sugarcane', 'lime_tea', 'num_pang_special', 'mango_rice', 'bai_sach_chrouk'],
  },
  {
    id: 'bkk1_sunset',
    levelRange: [25, 30],
    starsRequired: 52,
    nameEn: 'BKK1 Sunset Strip',
    nameKm: 'បឹងកេងកង១ · ថ្ងៃលិច',
    khmerSign: 'បឹងកេងកង១ · ភ្នំពេញ',
    signSub: 'BKK1 SUNSET',
    subtitleEn: 'Golden skyline & grand chef finale',
    subtitleKm: 'ជើងមេឃមាស និងវគ្គផ្តាច់ព្រ័ត្រ',
    accentColor: '#f43f5e',
    secondaryColor: '#f59e0b',
    backdropFilter: 'saturate(1.14) contrast(1.03) brightness(0.98)',
    tintGradient:
      'linear-gradient(180deg, rgba(190, 24, 93, 0.26) 0%, rgba(245, 158, 11, 0.2) 55%, rgba(254, 215, 170, 0.1) 100%)',
    lanternColors: ['crimson', 'gold', 'amber', 'crimson', 'gold'],
    regularIds: ['vannak', 'lina', 'bora', 'sreymom'],
    featuredDishes: ['num_pang_special', 'sugarcane', 'mango_rice', 'coffee', 'num_banh_chok'],
  },
];

export const DISTRICT_BY_ID: Record<DistrictId, DistrictSpec> = {
  riverside: DISTRICTS[0],
  central_market: DISTRICTS[1],
  russian_market: DISTRICTS[2],
  night_market: DISTRICTS[3],
  bkk1_sunset: DISTRICTS[4],
};

function makeLevel(
  level: number,
  districtId: DistrictId,
  districtIndex: number,
  titleEn: string,
  titleKm: string,
  featuredDish: DishId,
  goalEn: string,
  goalKm: string,
  signatureRegularIds: string[]
): LevelSpec {
  return {
    level,
    districtId,
    districtIndex,
    titleEn,
    titleKm,
    featuredDish,
    goalEn,
    goalKm,
    signatureRegularIds,
    isFestival: districtIndex === LEVELS_PER_DISTRICT,
  };
}

export const LEVEL_SPECS: LevelSpec[] = [
  // District 1: Riverside (1–6)
  makeLevel(1, 'riverside', 1, 'First Lanterns', 'ចង្កៀងដំបូង', 'coffee', 'Serve 6 riverside guests', 'បម្រើភ្ញៀវ ៦ នាក់', ['sovann', 'sok', 'dara']),
  makeLevel(2, 'riverside', 2, 'Noodle Morning', 'ព្រឹកនំបញ្ចុក', 'num_banh_chok', 'Fresh herb noodle bowls', 'បម្រើនំបញ្ចុកស្រស់', ['sok', 'sreymom', 'chenda']),
  makeLevel(3, 'riverside', 3, 'Quay Grill', 'ចង្ក្រានមាត់ទន្លេ', 'bai_sach_chrouk', 'Sizzling pork & egg rice', 'ចម្អិនបាយសាច់ជ្រូក', ['dara', 'rithy', 'sovann']),
  makeLevel(4, 'riverside', 4, 'Monsoon Breeze', 'ភ្លៀងរលឹមមាត់ទន្លេ', 'num_pang_special', 'Rain shower tips +40%!', 'ភ្លៀងរលឹម ប្រាក់ធីប +40%!', ['vannak', 'chenda', 'dara']),
  makeLevel(5, 'riverside', 5, 'Golden Dusk', 'ថ្ងៃលិចមាស', 'mango_rice', 'Pair hot plates & mango', 'ឈុតបាយ និងស្វាយទុំ', ['chenda', 'sreymom', 'sovann']),
  makeLevel(6, 'riverside', 6, 'Mekong Festival', 'បុណ្យមាត់ទន្លេ', 'mango_rice', 'Festival Rush Finale!', 'ពិធីបុណ្យបញ្ចប់តំបន់!', ['chenda', 'sreymom', 'sovann']),

  // District 2: Central Market (7–12)
  makeLevel(7, 'central_market', 1, 'Golden Dome Open', 'បើកដំបូលមាស', 'num_banh_chok', 'Welcome the market crowd', 'ស្វាគមន៍ភ្ញៀវផ្សារធំថ្មី', ['maly', 'bora', 'lina']),
  makeLevel(8, 'central_market', 2, 'Citrus Arcade', 'ច្រកតែក្រូចឆ្មារ', 'lime_tea', 'Keep Kampot lime teas flowing', 'ឆុងតែក្រូចឆ្មារឱ្យលឿន', ['chenda', 'maly', 'rithy']),
  makeLevel(9, 'central_market', 3, 'Rainy Noon Rush', 'ម៉ោងភ្លៀងថ្ងៃត្រង់', 'bai_sach_chrouk', 'Monsoon rain +40% tips', 'ភ្លៀងរលឹម ប្រាក់ធីប +40%', ['rithy', 'dara', 'bora']),
  makeLevel(10, 'central_market', 4, 'Bakers Row', 'ជួរអ្នកដុតនំ', 'num_pang_special', 'Chain quick serves for 2×', 'បម្រើរហ័សយកកាក់ ២×', ['lina', 'maly', 'vannak']),
  makeLevel(11, 'central_market', 5, 'Vlogger Walk', 'ភ្ញៀវថតវីដេអូ', 'coffee', 'Impress VIP vloggers!', 'បម្រើភ្ញៀវ VIP ឱ្យលឿន!', ['bora', 'maly', 'chenda']),
  makeLevel(12, 'central_market', 6, 'Dome Celebration', 'ពិធីដំបូលមាស', 'num_pang_special', 'Festival Rush Finale!', 'ពិធីបុណ្យបញ្ចប់តំបន់!', ['bora', 'sreymom', 'maly']),

  // District 3: Russian Market (13–18)
  makeLevel(13, 'russian_market', 1, 'Terracotta Gate', 'ច្រកដំបូលដីឥដ្ឋ', 'num_pang', 'Open under terracotta arches', 'បើកតូបក្រោមដំបូលដីឥដ្ឋ', ['sreymom', 'dara', 'lina']),
  makeLevel(14, 'russian_market', 2, 'Stormy Herb Alley', 'ច្រកជីស្រស់ភ្លៀង', 'num_banh_chok', 'Monsoon rain +40% tips', 'ភ្លៀងរលឹម ប្រាក់ធីប +40%', ['sreymom', 'chenda', 'sok']),
  makeLevel(15, 'russian_market', 3, 'Charcoal Craft', 'ចង្ក្រានធ្យូងក្តៅ', 'bai_sach_chrouk', 'Balance pork, egg & rice', 'អាំងសាច់ និងពងទាន់ពេល', ['rithy', 'vannak', 'dara']),
  makeLevel(16, 'russian_market', 4, 'Sweet Mango Dusk', 'ល្ងាចស្វាយទុំ', 'mango_rice', 'Golden sweet combos', 'ឈុតស្វាយទុំផ្អែមឆ្ងាញ់', ['bora', 'sreymom', 'chenda']),
  makeLevel(17, 'russian_market', 5, 'Market Buzz', 'ផ្សារទួលទំពូងអ៊ូអរ', 'num_pang_special', 'Fast Fever chains!', 'បន្ត Tuk-Tuk Fever លឿន!', ['vannak', 'dara', 'lina']),
  makeLevel(18, 'russian_market', 6, 'Terracotta Festival', 'បុណ្យទួលទំពូង', 'num_banh_chok', 'Festival Rush Finale!', 'ពិធីបុណ្យបញ្ចប់តំបន់!', ['vannak', 'dara', 'chenda', 'sreymom']),

  // District 4: Night Market (19–24) — Sugarcane Juice featured!
  makeLevel(19, 'night_market', 1, 'Sugarcane Lanterns', 'ចង្កៀងទឹកអំពៅ', 'sugarcane', 'Press fresh Teuk Ompov!', 'កៀបទឹកអំពៅស្រស់!', ['chenda', 'rithy', 'maly']),
  makeLevel(20, 'night_market', 2, 'Neon Rain Shower', 'ភ្លៀងរាត្រីផ្សារ', 'sugarcane', 'Monsoon rain +40% tips', 'ភ្លៀងរលឹម ប្រាក់ធីប +40%', ['maly', 'vannak', 'sok']),
  makeLevel(21, 'night_market', 3, 'Citrus & Cane', 'ក្រូចឆ្មារ និងអំពៅ', 'lime_tea', 'Dual drinks rush!', 'ឆុងភេសជ្ជៈពីរកែវព្រមគ្នា!', ['chenda', 'lina', 'rithy']),
  makeLevel(22, 'night_market', 4, 'Night Grill Line', 'ជួរអាំងរាត្រី', 'bai_sach_chrouk', 'Hot plates & cold cane', 'បាយក្តៅ និងទឹកអំពៅត្រជាក់', ['rithy', 'dara', 'bora']),
  makeLevel(23, 'night_market', 5, 'Foodie Cameras', 'អ្នកថតម្ហូបរាត្រី', 'sugarcane', '2× VIP Vlogger rewards!', 'រង្វាន់ភ្ញៀវ VIP ២×!', ['vannak', 'chenda', 'sreymom']),
  makeLevel(24, 'night_market', 6, 'Night Market Finale', 'បុណ្យផ្សាររាត្រី', 'sugarcane', 'Festival Rush Finale!', 'ពិធីបុណ្យបញ្ចប់តំបន់!', ['chenda', 'vannak', 'maly', 'rithy']),

  // District 5: BKK1 Sunset Strip (25–30)
  makeLevel(25, 'bkk1_sunset', 1, 'Sunset Boulevard', 'វិថីថ្ងៃលិច', 'coffee', 'Open on BKK1 strip', 'បើកតូបលើវិថីបឹងកេងកង១', ['lina', 'bora', 'vannak']),
  makeLevel(26, 'bkk1_sunset', 2, 'Tropical Downpour', 'ភ្លៀងត្រូពិច', 'num_pang_special', 'Monsoon rain +40% tips', 'ភ្លៀងរលឹម ប្រាក់ធីប +40%', ['sreymom', 'dara', 'lina']),
  makeLevel(27, 'bkk1_sunset', 3, 'Skyline Bowls', 'ចាននំបញ្ចុកជើងមេឃ', 'num_banh_chok', 'Master every herb & sauce', 'គ្រប់ជី និងសម្លឈ្ងុយឆ្ងាញ់', ['maly', 'sok', 'chenda']),
  makeLevel(28, 'bkk1_sunset', 4, 'Golden Hour Sip', 'ភេសជ្ជៈម៉ោងមាស', 'sugarcane', 'Pair cane & royal bread', 'ទឹកអំពៅ និងនំប៉័ងពិសេស', ['chenda', 'bora', 'rithy']),
  makeLevel(29, 'bkk1_sunset', 5, 'Monsoon Spotlight', 'ពន្លឺភ្លៀងរាត្រី', 'mango_rice', 'Rain + VIP Vloggers!', 'ភ្លៀង និងភ្ញៀវ VIP!', ['vannak', 'sreymom', 'maly']),
  makeLevel(30, 'bkk1_sunset', 6, 'Grand Phnom Penh', 'ពិធីកំពូលភ្នំពេញ', 'num_pang_special', 'Grand Festival Finale!', 'ពិធីបុណ្យកំពូលភ្នំពេញ!', ['vannak', 'dara', 'chenda', 'sreymom']),
];

export const MONSOON_LEVELS = new Set([4, 9, 14, 20, 26, 29]);

export function isMonsoonLevel(day: number): boolean {
  return MONSOON_LEVELS.has(clampMapLevel(day));
}

export function isDistrictUnlocked(
  district: DistrictSpec,
  totalMapStars: number,
  unlockedLevel: number
): boolean {
  if (district.starsRequired <= 0) return true;
  return totalMapStars >= district.starsRequired || district.levelRange[0] <= unlockedLevel;
}

export function isEndlessUnlocked(save: SaveData): boolean {
  return (save.levelStars?.['6'] || 0) >= 1 || (save.unlockedLevel || 1) >= 7 || save.day >= 7;
}

export function clampMapLevel(day: number): number {
  if (!Number.isFinite(day) || day < 1) return 1;
  return Math.min(MAP_TOTAL_LEVELS, Math.floor(day));
}

export function getLevelSpec(day: number): LevelSpec {
  const clamped = clampMapLevel(day);
  return LEVEL_SPECS[clamped - 1] || LEVEL_SPECS[0];
}

export function getDistrictForLevel(day: number): DistrictSpec {
  const spec = getLevelSpec(day);
  return DISTRICT_BY_ID[spec.districtId];
}

export function getLevelsInDistrict(districtId: DistrictId): LevelSpec[] {
  return LEVEL_SPECS.filter((l) => l.districtId === districtId);
}

export function getNextLevelUnlockPreview(
  completedLevel: number,
  mode: GameMode,
  lang: LanguageCode
): string {
  const nextLevel = completedLevel + 1;
  if (nextLevel > MAP_TOTAL_LEVELS) {
    return lang === 'km'
      ? 'អ្នកបានបើកគ្រប់ទាំង ៣០ វគ្គក្នុងក្រុងភ្នំពេញហើយ!'
      : 'All 30 Phnom Penh levels unlocked — replay anytime for 3 stars!';
  }
  const nextSpec = getLevelSpec(nextLevel);
  const prevDistrict = getDistrictForLevel(completedLevel);
  const nextDistrict = getDistrictForLevel(nextLevel);
  if (nextDistrict.id !== prevDistrict.id) {
    return lang === 'km'
      ? `បន្ទាប់៖ តំបន់ ${nextDistrict.nameKm} (${nextDistrict.starsRequired}★)`
      : `Next District: ${nextDistrict.nameEn} (${nextDistrict.starsRequired}★)`;
  }
  if (mode === 'cozy' && completedLevel === 1) {
    return lang === 'km'
      ? 'បន្ទាប់៖ នំបញ្ចុក និងមាត់ទន្លេវគ្គ ២'
      : 'Next: Num Banh Chok · Level 2';
  }
  return lang === 'km'
    ? `បន្ទាប់៖ វគ្គ ${nextLevel} · ${nextSpec.titleKm}`
    : `Next: Level ${nextLevel} · ${nextSpec.titleEn}`;
}
