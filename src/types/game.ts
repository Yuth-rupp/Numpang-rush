export type GameMode = 'chef' | 'cozy';

export type LanguageCode = 'en' | 'km';

export type ScreenMode = 'title' | 'playing' | 'paused' | 'dayend';

export type ModalType =
  | 'recipes'
  | 'shop'
  | 'badges'
  | 'howto'
  | 'map'
  | 'saves'
  | 'newgame'
  | 'settings'
  | null;

export type SaveSlotId = 1 | 2 | 3;

export interface SaveSlotRecord {
  id: SaveSlotId;
  name: string;
  savedAt: number;
  data: SaveData;
}

export interface SaveStore {
  version: 3;
  activeSlotId: SaveSlotId | null;
  slots: Record<'1' | '2' | '3', SaveSlotRecord | null>;
}

export type DistrictId =
  | 'riverside'
  | 'central_market'
  | 'russian_market'
  | 'night_market'
  | 'bkk1_sunset';

export type StationTab = 'grill' | 'board' | 'drinks';

export type DishId =
  | 'num_pang'
  | 'coffee'
  | 'lime_tea'
  | 'sugarcane'
  | 'num_banh_chok'
  | 'mango_rice'
  | 'bai_sach_chrouk'
  | 'num_pang_special';

export type PrepIngredientId = 'pate' | 'pickles' | 'herbs' | 'chili' | 'mango';

export type ChoppableId = Exclude<PrepIngredientId, 'pate'>;

export type GrillItemType = 'pork' | 'baguette' | 'egg';

export type SearAppearance = 'raw' | 'under' | 'golden' | 'charred' | 'burnt';

export interface GrillSlotItem {
  uid: number;
  type: GrillItemType;
  /** 0..2 for charcoal grate slots, 3 for cast-iron egg skillet */
  slotIndex: number;
  side: 1 | 2;
  /** 0..150 progress; golden sear zone is 55..92 (widened with charcoal upgrade) */
  side1Progress: number;
  side2Progress: number;
  flipped: boolean;
  glazed?: boolean;
  flipAnimAt?: number;
  glazeAnimAt?: number;
  /** Milliseconds spent resting past golden sweet spot on Day 3+ Street Rush */
  overcookMs?: number;
  /** True during the 4.8s burn warning window before pork burns */
  burnWarned?: boolean;
  /** True once pork has burnt; tossing costs 0 coins */
  burnt?: boolean;
}

export interface RestingItem {
  uid: number;
  type: GrillItemType;
  searScore: number;
  /** 0..100 warmth; cools slowly over 35s on resting rack */
  temperature: number;
  appearance: Exclude<SearAppearance, 'raw' | 'burnt'>;
  glazed?: boolean;
}

export interface PrepBinState {
  id: PrepIngredientId;
  portions: number;
  maxPortions: number;
  freshCutLeft?: number;
}

export interface ChoppingTask {
  ingredientId: ChoppableId;
  cutsDone: number;
  cutsRequired: number;
  lastCutAt: number;
}

export interface CookedPorkSlice {
  searScore: number;
  appearance: Exclude<SearAppearance, 'raw' | 'burnt'>;
  temp: number;
  glazed?: boolean;
}

export interface FoodBoardState {
  slotIndex: number;
  base: 'baguette' | 'bowl' | 'plate' | 'noodle_bowl' | null;
  baseToasted: boolean;
  /** 0..1 toast crispness score */
  baseToastScore: number;
  isSplit: boolean;
  /** 0..100 liver pâté spread coverage */
  pateSpread: number;
  porkSlices: CookedPorkSlice[];
  hasEgg: boolean;
  eggScore: number;
  hasRice: boolean;
  riceWarmth: number;
  hasNoodles: boolean;
  noodleVegCount: number;
  gravyLadles: number;
  gravyWarmth: number;
  counts: Partial<Record<PrepIngredientId, number>>;
  freshCutCount?: number;
  coconutDrizzled: boolean;
  sauceDrizzled: boolean;
  isWrapped: boolean;
  wrappedAt?: number;
  lastActionAt: number;
  lastActionLabel?: string;
}

export type DrinkBaseKind = 'coffee' | 'tea' | 'sugarcane' | null;

export interface DrinkGlassState {
  hasGlass: boolean;
  /** 0..60 % volume sweetness base (condensed milk for coffee, palm-cane syrup for lime tea) */
  milkPct: number;
  isPouringMilk: boolean;
  hasIce: boolean;
  drinkBase: DrinkBaseKind;
  /** Number of espresso or red tea shots poured */
  espressoShots: number;
  /** Number of fresh Kampot lime wedges squeezed */
  limeSqueezes: number;
  /** 0..100 stir blend progress */
  stirPct: number;
  espressoWarmth: number;
  lastActionAt: number;
}

export interface BrewerState {
  status: 'idle' | 'brewing' | 'ready';
  elapsed: number;
  duration: number;
  shotsRemaining: number;
  maxShots: number;
  warmth: number;
}

export interface SteamerState {
  status: 'idle' | 'steaming' | 'ready';
  elapsed: number;
  duration: number;
  portionsRemaining: number;
  maxPortions: number;
  warmth: number;
}

export interface GravyPotState {
  status: 'idle' | 'simmering' | 'ready';
  elapsed: number;
  duration: number;
  ladlesRemaining: number;
  maxLadles: number;
  warmth: number;
}

export type OrderModifier =
  | 'no_chili'
  | 'no_pickles'
  | 'no_herbs'
  | 'extra_pickles'
  | 'double_pork'
  | 'add_egg'
  | 'light_sweet'
  | 'no_ice'
  | 'extra_spicy'
  | 'double_shot'
  | 'extra_lime'
  | 'extra_mango'
  | 'extra_veg'
  | 'extra_gravy';

export interface SecondaryOrderItem {
  dishId: DishId;
  modifiers: OrderModifier[];
  preferToasted: boolean;
  served?: boolean;
}

export interface CustomerOrder {
  dishId: DishId;
  modifiers: OrderModifier[];
  preferToasted: boolean;
  ticketNumber: number;
  isUsual?: boolean;
  /** Optional 2nd paired item (food + drink combo) paying a set bonus when both are served */
  secondaryItem?: SecondaryOrderItem;
  primaryServed?: boolean;
  /** Tuk-tuk delivery pickup order unlocked from Day 4 */
  isDelivery?: boolean;
  /** True when the customer ordered this shift's Daily Special */
  isSpecialOrder?: boolean;
  /** True when spawned during the friendly Rush Hour window */
  isRushHour?: boolean;
  /** True when ordered on Khmer New Year / District Finale festival day */
  isFestivalOrder?: boolean;
  /** True for Phnom Penh Food Vlogger VIP guest (camera badge; patience > 50% -> 2× coins & +50% Fever) */
  isVlogger?: boolean;
}

export type CustomerStatus = 'walking_in' | 'waiting' | 'serving' | 'walking_out';

export interface ActiveCustomer {
  uid: number;
  seatIndex: 0 | 1 | 2 | 3;
  charId: string;
  order: CustomerOrder;
  elapsedMs: number;
  patienceMs: number;
  status: CustomerStatus;
  walkProgress: number;
  walkDir: 'left' | 'right';
  serveElapsedMs: number;
  greetRemainingMs: number;
  dialogue: string;
  reactionLine?: string;
  arrivalSeed: number;
  isReturning: boolean;
  reactionKind?: 'praise' | 'critique';
  reactionSeed?: number;
  servedDishId?: DishId;
  receivedDishVisible?: boolean;
  pendingCoinCount?: number;
  pendingCoinOriginX?: number;
  pendingCoinOriginY?: number;
  pendingReactionPositive?: boolean;
  pendingGrade?: CraftGrade;
  pendingStreak?: number;
  pendingFloatBadge?: string;
  pendingFloatTone?: 'gold' | 'combo';
  pendingFloatTags?: ServeFloatTag[];
  greetUntil: number;
  visits: number;
  lastGrade?: CraftEvaluation;
  /** True when a customer left due to patience running out (Day 4+ Street Rush) */
  leftEarly?: boolean;
}

export interface QueuedCustomer {
  uid: number;
  charId: string;
  slotIndex: number;
  prevSlotIndex: number;
  stepProgress: number;
  isJoining: boolean;
}

export type CraftGrade = 'S' | 'A' | 'B' | 'C';

export interface CraftEvaluation {
  totalPct: number;
  grade: CraftGrade;
  accuracyPct: number;
  thermalPct: number;
  techniquePct: number;
  speedPct: number;
  headline: string;
  notes: string[];
  topLossReason?: string;
  basePay: number;
  tipPay: number;
  streakBonus: number;
  comboBonus?: number;
  specialBonus?: number;
  deliveryBonus?: number;
  festivalBonus?: number;
  freshCutBonus?: number;
  friendshipLevel?: number;
  friendshipTip?: number;
  totalCoins: number;
  /** True when this served dish finishes the entire order (or solo order) */
  orderCompleted?: boolean;
  isDelivery?: boolean;
  isRushHour?: boolean;
  isFestivalOrder?: boolean;
}

export interface ActiveShiftSave {
  day: number;
  servedToday: number;
  grossSales: number;
  craftTips: number;
  streakBonusTotal: number;
  wasteCost: number;
  streak: number;
  bestStreakToday: number;
  perfectToday: number;
  bestDishScore: number;
  bestDishLabel: string;
  itemsSold?: Record<string, number>;
  comboBonusTotal?: number;
  specialBonusTotal?: number;
  deliveryBonusTotal?: number;
  rushTipsTotal?: number;
  festivalBonusTotal?: number;
  freshCutBonusTotal?: number;
  helperRestocks?: number;
  missedCount?: number;
}

export interface SaveData {
  coins: number;
  day: number;
  bestDayProfit: number;
  totalServed: number;
  perfectDishes: number;
  bestStreak: number;
  choppedBatches: number;
  mode: GameMode;
  language: LanguageCode;
  muted: boolean;
  volume: number;
  ambienceVolume: number;
  musicVolume: number;
  hintsEnabled: boolean;
  upgrades: Record<string, number>;
  badges: Record<string, boolean>;
  visits: Record<string, number>;
  seenDishes: Record<string, boolean>;
  introSeenDishes: Record<string, boolean>;
  tutorialSeen?: boolean;
  failedAttempts?: Record<string, number>;
  extraPatienceDays?: Record<string, boolean>;
  levelStars?: Record<string, 1 | 2 | 3>;
  unlockedLevel?: number;
  bestQuickCombo?: number;
  dishServes?: Record<string, number>;
  claimedGoals?: Record<string, boolean>;
  bestEndlessCoins?: number;
  bestEndlessStreak?: number;
  reducedMotion?: boolean;
  activeShift: ActiveShiftSave | null;
}

export interface DayShiftStats {
  completedDay: number;
  districtId?: DistrictId;
  ordersTarget: number;
  servedCount: number;
  missedCount?: number;
  itemsSoldTotal: number;
  bestSellerDishId?: DishId;
  bestSellerCount: number;
  grossSales: number;
  craftTips: number;
  streakBonus: number;
  comboBonus: number;
  specialBonus: number;
  deliveryBonus: number;
  festivalBonus?: number;
  freshCutBonus?: number;
  dailyReward?: number;
  isFestivalDay?: boolean;
  isMonsoonDay?: boolean;
  isEndless?: boolean;
  wasteCost: number;
  netProfit: number;
  perfectCount: number;
  bestStreak: number;
  quickComboBest?: number;
  feverCount?: number;
  stars: 0 | 1 | 2 | 3;
  passed?: boolean;
  oneStarGoal?: number;
  isNewBest: boolean;
  unlockNote: string;
  headline: string;
  bestMoment: string;
}

export type CustomerMood = 'greeting' | 'calm' | 'impatient' | 'happy' | 'critique';

export interface RegularCharacter {
  id: string;
  name: string;
  role: string;
  age: 'young' | 'adult' | 'elder';
  body: 'slim' | 'round' | 'broad' | 'athletic';
  faceShape?: 'oval' | 'round' | 'square' | 'heart' | 'mature';
  skin: string;
  hair: string;
  shirt: string;
  accent: string;
  style:
    | 'bob'
    | 'short'
    | 'cap'
    | 'ponytail'
    | 'curly'
    | 'bun'
    | 'braid'
    | 'floral_bun'
    | 'parted';
  acc:
    | 'tote'
    | 'glasses'
    | 'towel'
    | 'blazer'
    | 'headphones'
    | 'krama'
    | 'shades'
    | 'apron'
    | 'flower'
    | 'stethoscope';
  favDish: DishId;
  favMod?: OrderModifier;
  greetLines: string[];
  returningLines: string[];
  impatientLines?: string[];
  praiseLines: string[];
  critiqueLines: string[];
}

export interface DragPayload {
  kind: 'grill' | 'resting' | 'board' | 'drink';
  slotIndex?: number;
  uid?: number;
  label: string;
  sublabel?: string;
}

export interface NextStepHint {
  targetId: string;
  station: StationTab | 'counter';
  instruction: string;
  urgent?: boolean;
  customerUid?: number;
}

export interface FlyingCoin {
  id: number;
  fromX: number;
  fromY: number;
  dx: number;
  dy: number;
  delayMs: number;
}

export interface ServedDishFlight {
  id: number;
  dishId: DishId;
  fromX: number;
  fromY: number;
  dx: number;
  dy: number;
}

export interface ServeFloatTag {
  label: string;
  tone: 'gold' | 'combo' | 'fresh' | 'special';
}

export interface ServeCoinFloat {
  id: number;
  amount: number;
  x: number;
  y: number;
  badge?: string;
  badgeTone?: 'gold' | 'combo';
  tags?: ServeFloatTag[];
}

export interface CounterCoinPile {
  id: number;
  seatIndex: 0 | 1 | 2 | 3;
  amount: number;
  createdAt: number;
  collecting?: boolean;
}

export interface FlyingIngredient {
  id: number;
  imgSrc: string;
  fromX: number;
  fromY: number;
  dx: number;
  dy: number;
}

