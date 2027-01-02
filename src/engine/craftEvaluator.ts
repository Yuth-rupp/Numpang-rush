import {
  COMBO_SET_BONUS,
  DAILY_SPECIAL_BONUS,
  DELIVERY_FEE_BONUS,
  DISH_SPECS,
  FESTIVAL_BONUS,
  MILK_TARGET_LIGHT,
  MILK_TARGET_REGULAR,
  SYRUP_TARGET_LIGHT,
  SYRUP_TARGET_REGULAR,
  getDecorBonus,
  getDishMastery,
  getFreshMarketBonus,
  getFriendshipLevel,
  getPremiumIngredientBonus,
} from '../data/culinaryCatalog';
import type {
  ActiveCustomer,
  CraftEvaluation,
  CraftGrade,
  CustomerOrder,
  DishId,
  DrinkGlassState,
  FoodBoardState,
  GameMode,
  OrderModifier,
  SearAppearance,
} from '../types/game';

export interface OrderChecklistStep {
  key: string;
  label: string;
  done: boolean;
}

export interface OrderReadiness {
  steps: OrderChecklistStep[];
  /** True only when EVERY item on the order ticket is done and no forbidden modifier was violated. */
  isComplete: boolean;
  /** True when the dish's core main ingredients are present (eligible for two-tap "Serve anyway"). */
  hasMainIngredients: boolean;
  /** Exact human-readable missing items or modifier violations. */
  missingItems: string[];
  /** Matching board index when evaluating a food order across boards. */
  matchedBoardIdx?: number;
}

export function computeSingleSideScore(
  progress: number,
  window: [number, number]
): { score: number; appearance: SearAppearance } {
  const [min, max] = window;
  if (progress < 18) return { score: 0.12, appearance: 'raw' };
  if (progress < min) {
    const ratio = (progress - 18) / Math.max(1, min - 18);
    return { score: 0.28 + ratio * 0.56, appearance: 'under' };
  }
  if (progress <= max) {
    return { score: 1.0, appearance: 'golden' };
  }
  if (progress <= 120) {
    const ratio = (progress - max) / Math.max(1, 120 - max);
    return { score: 0.72 - ratio * 0.34, appearance: 'charred' };
  }
  return { score: 0.08, appearance: 'burnt' };
}

export function computePorkOverallSear(
  side1: number,
  side2: number,
  flipped: boolean,
  window: [number, number]
): { score: number; appearance: Exclude<SearAppearance, 'raw' | 'burnt'> } {
  const s1 = computeSingleSideScore(side1, window);
  const s2 = computeSingleSideScore(side2, window);
  const combined = flipped ? s1.score * 0.5 + s2.score * 0.5 : s1.score * 0.45 + 0.12;
  const clamped = Math.max(0.1, Math.min(1, combined));
  let appearance: Exclude<SearAppearance, 'raw' | 'burnt'> = 'under';
  if (s1.appearance === 'charred' || s2.appearance === 'charred' || side1 > 105 || side2 > 105) {
    appearance = 'charred';
  } else if (clamped >= 0.85) {
    appearance = 'golden';
  } else {
    appearance = 'under';
  }
  return { score: clamped, appearance };
}

interface LossItem {
  lostPts: number;
  reason: string;
}

export interface ServeEvalContext {
  mode?: GameMode;
  targetDishId?: DishId;
  targetModifiers?: OrderModifier[];
  isSpecialItem?: boolean;
  isFinishingCombo?: boolean;
  includeDeliveryFee?: boolean;
  orderCompleted?: boolean;
  freshCutBonus?: number;
  dishServes?: Record<string, number>;
}

function finalizeEvaluation(
  customer: ActiveCustomer,
  accuracy: number,
  thermal: number,
  technique: number,
  speed: number,
  notes: string[],
  losses: LossItem[],
  upgrades: Record<string, number>,
  currentStreak: number,
  ctx?: ServeEvalContext
): CraftEvaluation {
  const dishId = ctx?.targetDishId || customer.order.dishId;
  const totalPct = Math.round(Math.max(0, Math.min(100, accuracy + thermal + technique + speed)));
  const grade: CraftGrade =
    totalPct >= 90 ? 'S' : totalPct >= 75 ? 'A' : totalPct >= 55 ? 'B' : 'C';

  const basePrice = DISH_SPECS[dishId].basePrice;
  const premBonus = getPremiumIngredientBonus(dishId, upgrades);
  const masteryInfo = getDishMastery(ctx?.dishServes?.[dishId] || 0);
  const effectiveBase = basePrice + premBonus + masteryInfo.bonusCoins;
  const decorMult = getDecorBonus(upgrades);

  let basePay = effectiveBase;
  let tipPay = 0;
  let streakBonus = 0;
  const headline = '';

  if (grade === 'S') {
    basePay = effectiveBase;
    tipPay = Math.round((4 + (totalPct >= 96 ? 3 : 2)) * decorMult);
    streakBonus = Math.min(8, currentStreak + 1);
  } else if (grade === 'A') {
    basePay = effectiveBase;
    tipPay = Math.round(3 * decorMult);
    streakBonus = Math.min(6, Math.max(1, currentStreak));
  } else if (grade === 'B') {
    basePay = effectiveBase;
    tipPay = Math.round(1 * decorMult);
    streakBonus = 0;
  } else {
    basePay = Math.max(1, Math.round(effectiveBase * 0.85));
    tipPay = 0;
    streakBonus = 0;
  }

  // Low patience reduces tip first (base pay stays safe; Day 4+ Street Rush guests can leave if patience hits 0)
  const isCozy = ctx?.mode === 'cozy';
  if (!isCozy && tipPay > 0) {
    const remainingRatio = Math.max(0, 1 - customer.elapsedMs / Math.max(1, customer.patienceMs));
    if (remainingRatio < 0.12) {
      tipPay = 0;
    } else if (remainingRatio < 0.4) {
      const tipScale = 0.35 + ((remainingRatio - 0.12) / 0.28) * 0.65;
      tipPay = Math.round(tipPay * tipScale);
    }
  }

  // Never show messages blaming the player for being slow
  let topLossReason: string | undefined;
  if (losses.length > 0 && totalPct < 98) {
    const sorted = [...losses].sort((a, b) => b.lostPts - a.lostPts);
    topLossReason = sorted[0].reason;
  }

  const finalNotes = [...notes];
  const friendInfo = getFriendshipLevel(customer.visits);
  let friendshipTip = 0;
  if (friendInfo.level >= 1 && grade !== 'C') {
    friendshipTip =
      grade === 'B' ? Math.max(1, Math.floor(friendInfo.tipBonus / 2)) : friendInfo.tipBonus;
    tipPay += friendshipTip;
    finalNotes.unshift(`Friend Lv.${friendInfo.level} (+${friendshipTip}¢ tip)`);
  } else if (customer.visits >= 2 && customer.order.isUsual && (grade === 'S' || grade === 'A')) {
    tipPay += 2;
    finalNotes.unshift('★ Regular’s favorite (+2¢ VIP tip)!');
  }

  // Friendly Rush Hour +50% tip boost
  if (customer.order.isRushHour && tipPay > 0) {
    const rushExtra = Math.max(1, Math.ceil(tipPay * 0.5));
    tipPay += rushExtra;
    finalNotes.unshift(`Rush Hour (+${rushExtra}¢ tip)`);
  }

  // Daily Special bonus
  const specialBonus =
    ctx?.isSpecialItem && grade !== 'C'
      ? grade === 'B'
        ? Math.round(DAILY_SPECIAL_BONUS / 2)
        : DAILY_SPECIAL_BONUS
      : 0;
  if (specialBonus > 0) {
    finalNotes.unshift(`Daily Special (+${specialBonus}¢)`);
  }

  // Combo Set bonus when the second paired item finishes the order
  const comboBonus = ctx?.isFinishingCombo ? COMBO_SET_BONUS : 0;
  if (comboBonus > 0) {
    finalNotes.unshift(`Combo Set Bonus (+${comboBonus}¢)`);
  }

  // Tuk-tuk delivery fee when the pickup order is complete
  const deliveryBonus =
    ctx?.includeDeliveryFee && grade !== 'C'
      ? grade === 'B'
        ? Math.round(DELIVERY_FEE_BONUS / 2)
        : DELIVERY_FEE_BONUS
      : 0;
  if (deliveryBonus > 0) {
    finalNotes.unshift(`Tuk-Tuk Delivery (+${deliveryBonus}¢)`);
  }

  // Khmer New Year celebration bonus on festive orders
  const isFestivalOrder = Boolean(customer.order.isFestivalOrder);
  const festivalBonus =
    isFestivalOrder && (ctx?.orderCompleted ?? true) && grade !== 'C'
      ? grade === 'B'
        ? Math.round(FESTIVAL_BONUS / 2)
        : FESTIVAL_BONUS
      : 0;
  if (festivalBonus > 0) {
    finalNotes.unshift(`Khmer New Year (+${festivalBonus}¢)`);
  }

  // Fresh-Market bonus (+1¢ / +2¢ from Deep Mise-en-Place Pans on topped dishes)
  const freshCutBonus =
    ctx?.freshCutBonus && grade !== 'C' ? ctx.freshCutBonus : 0;
  if (freshCutBonus > 0) {
    tipPay += freshCutBonus;
    finalNotes.unshift(`Fresh-Market (+${freshCutBonus}¢)`);
  }

  return {
    totalPct,
    grade,
    accuracyPct: Math.round(accuracy),
    thermalPct: Math.round(thermal),
    techniquePct: Math.round(technique),
    speedPct: Math.round(speed),
    headline,
    notes: finalNotes.slice(0, 3),
    topLossReason,
    basePay,
    tipPay,
    streakBonus,
    comboBonus,
    specialBonus,
    deliveryBonus,
    festivalBonus,
    freshCutBonus,
    friendshipLevel: friendInfo.level,
    friendshipTip,
    totalCoins:
      basePay + tipPay + streakBonus + comboBonus + specialBonus + deliveryBonus + festivalBonus,
    orderCompleted: ctx?.orderCompleted ?? true,
    isDelivery: customer.order.isDelivery,
    isRushHour: customer.order.isRushHour,
    isFestivalOrder,
  };
}

function hasMod(mods: OrderModifier[], mod: OrderModifier): boolean {
  return mods.includes(mod);
}

export function isDrinkDish(dishId: DishId): boolean {
  return dishId === 'coffee' || dishId === 'lime_tea' || dishId === 'sugarcane';
}

export interface UnservedOrderItem {
  slot: 'primary' | 'secondary';
  dishId: DishId;
  modifiers: OrderModifier[];
  preferToasted: boolean;
}

/** Returns all items on an order ticket that still need to be served. */
export function getUnservedOrderItems(order: CustomerOrder): UnservedOrderItem[] {
  const items: UnservedOrderItem[] = [];
  if (!order.primaryServed) {
    items.push({
      slot: 'primary',
      dishId: order.dishId,
      modifiers: order.modifiers,
      preferToasted: order.preferToasted,
    });
  }
  if (order.secondaryItem && !order.secondaryItem.served) {
    items.push({
      slot: 'secondary',
      dishId: order.secondaryItem.dishId,
      modifiers: order.secondaryItem.modifiers,
      preferToasted: order.secondaryItem.preferToasted,
    });
  }
  return items;
}

export function boardMatchesDish(board: FoodBoardState, dishId: DishId): boolean {
  if (!board.base) return false;
  if (board.base === 'baguette') return dishId === 'num_pang' || dishId === 'num_pang_special';
  if (board.base === 'bowl') return dishId === 'mango_rice';
  if (board.base === 'noodle_bowl') return dishId === 'num_banh_chok';
  if (board.base === 'plate') return dishId === 'bai_sach_chrouk';
  return false;
}

export function inferDishFromBoard(board: FoodBoardState): DishId | null {
  if (board.base === 'baguette') {
    return board.porkSlices.length >= 2 && board.hasEgg ? 'num_pang_special' : 'num_pang';
  }
  if (board.base === 'bowl') return 'mango_rice';
  if (board.base === 'noodle_bowl') return 'num_banh_chok';
  if (board.base === 'plate') return 'bai_sach_chrouk';
  return null;
}

export function inferDrinkFromGlass(glass: DrinkGlassState): 'coffee' | 'lime_tea' | 'sugarcane' {
  if (glass.drinkBase === 'sugarcane') return 'sugarcane';
  return glass.drinkBase === 'tea' || glass.limeSqueezes > 0 ? 'lime_tea' : 'coffee';
}

export function formatMissingItems(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * Returns required main ingredients missing from a cutting board dish.
 * - Num Pang / Royal Special: bread + a filling (pork, egg, pâté, or veggies)
 * - Mango Sticky Rice: sticky rice + mango
 * - Pork & Egg Rice: steamed rice + grilled pork
 */
export function getMissingBoardMainIngredients(
  board: FoodBoardState | undefined,
  targetDishId?: DishId
): string[] {
  if (!board || !board.base) {
    if (targetDishId === 'num_banh_chok') return ['noodles', 'hot gravy'];
    if (targetDishId === 'mango_rice') return ['rice', 'mango'];
    if (targetDishId === 'bai_sach_chrouk') return ['rice', 'pork'];
    return ['bread', 'a filling'];
  }

  if (targetDishId === 'num_banh_chok' || (!targetDishId && board.base === 'noodle_bowl')) {
    if (board.base !== 'noodle_bowl') return ['noodles', 'hot gravy'];
    const missing: string[] = [];
    if (!board.hasNoodles) missing.push('rice noodles');
    if (board.gravyLadles < 1) missing.push('hot gravy');
    return missing;
  }

  if (targetDishId === 'num_pang' || targetDishId === 'num_pang_special' || (!targetDishId && board.base === 'baguette')) {
    if (board.base !== 'baguette') return ['bread', 'a filling'];
    const hasFilling =
      board.porkSlices.length > 0 ||
      board.hasEgg ||
      board.pateSpread >= 30 ||
      (board.counts.pickles || 0) > 0 ||
      (board.counts.herbs || 0) > 0 ||
      (board.counts.chili || 0) > 0;
    return hasFilling ? [] : ['a filling'];
  }

  if (targetDishId === 'mango_rice' || (!targetDishId && board.base === 'bowl')) {
    if (board.base !== 'bowl') return ['rice', 'mango'];
    const missing: string[] = [];
    if (!board.hasRice) missing.push('rice');
    if ((board.counts.mango || 0) < 1) missing.push('mango');
    return missing;
  }

  if (targetDishId === 'bai_sach_chrouk' || (!targetDishId && board.base === 'plate')) {
    if (board.base !== 'plate') return ['rice', 'pork'];
    const missing: string[] = [];
    if (!board.hasRice) missing.push('rice');
    if (board.porkSlices.length < 1) missing.push('pork');
    return missing;
  }

  return ['main ingredients'];
}

/**
 * Returns required main ingredients missing from a drink glass.
 * - Iced Coffee: espresso
 * - Kampot Lime Tea: red tea
 */
export function getMissingDrinkMainIngredients(
  glass: DrinkGlassState,
  targetDishId?: 'coffee' | 'lime_tea' | 'sugarcane'
): string[] {
  if (targetDishId === 'coffee') {
    if (!glass.hasGlass || glass.drinkBase !== 'coffee' || glass.espressoShots < 1) {
      return ['espresso'];
    }
    return [];
  }

  if (targetDishId === 'lime_tea') {
    if (!glass.hasGlass || glass.drinkBase !== 'tea' || glass.espressoShots < 1) {
      return ['red tea'];
    }
    return [];
  }

  if (targetDishId === 'sugarcane') {
    if (!glass.hasGlass || glass.drinkBase !== 'sugarcane' || glass.espressoShots < 1) {
      return ['sugarcane juice'];
    }
    return [];
  }

  if (
    !glass.hasGlass ||
    glass.espressoShots < 1 ||
    (glass.drinkBase !== 'coffee' && glass.drinkBase !== 'tea' && glass.drinkBase !== 'sugarcane')
  ) {
    return glass.limeSqueezes > 0 ? ['red tea'] : ['espresso, tea, or sugarcane'];
  }
  return [];
}

export function canServeBoard(board: FoodBoardState): boolean {
  if (!board.base) return false;
  return getMissingBoardMainIngredients(board).length === 0;
}

export function canServeDrink(
  glass: DrinkGlassState,
  targetDishId?: 'coffee' | 'lime_tea' | 'sugarcane'
): boolean {
  if (!glass.hasGlass) return false;
  return getMissingDrinkMainIngredients(glass, targetDishId).length === 0;
}

function evaluateSingleBoardAgainstOrder(
  order: CustomerOrder,
  board: FoodBoardState | undefined,
  boardIdx?: number,
  mode: GameMode = 'chef'
): OrderReadiness {
  const { dishId, modifiers } = order;

  if (dishId === 'num_pang' || dishId === 'num_pang_special') {
    const isSpecial = dishId === 'num_pang_special';
    const isCozy = mode === 'cozy';
    const reqPork = isSpecial || modifiers.includes('double_pork') ? 2 : 1;
    const reqPickles = modifiers.includes('no_pickles')
      ? 0
      : modifiers.includes('extra_pickles')
      ? 2
      : 1;
    const reqHerbs = modifiers.includes('no_herbs') ? 0 : 1;
    const reqChili = modifiers.includes('no_chili') ? 0 : modifiers.includes('extra_spicy') ? 2 : 1;
    const reqEgg = isSpecial || modifiers.includes('add_egg');
    const b = board && board.base === 'baguette' ? board : undefined;

    const breadDone = Boolean(b?.isSplit);
    const pateDone = Boolean(b && b.pateSpread >= 85);
    const porkDone = Boolean(b && b.porkSlices.length >= reqPork);
    const eggDone = !reqEgg || Boolean(b?.hasEgg);
    const picklesVal = b ? b.counts.pickles || 0 : 0;
    const herbsVal = b ? b.counts.herbs || 0 : 0;
    const chiliVal = b ? b.counts.chili || 0 : 0;
    const forbiddenPickles = reqPickles === 0 && picklesVal > 0;
    const forbiddenHerbs = reqHerbs === 0 && herbsVal > 0;
    const forbiddenChili = reqChili === 0 && chiliVal > 0;
    const picklesOk = reqPickles === 0 ? !forbiddenPickles : picklesVal >= reqPickles;
    const herbsOk = reqHerbs === 0 ? !forbiddenHerbs : herbsVal >= reqHerbs;
    const chiliOk = reqChili === 0 ? !forbiddenChili : chiliVal >= reqChili;
    const anyVeggiesNeeded = reqPickles > 0 || reqHerbs > 0 || reqChili > 0;
    const vegDone = picklesOk && herbsOk && chiliOk;
    const sauceDone = Boolean(b?.sauceDrizzled);
    const wrapDone = Boolean(b?.isWrapped);

    const steps: OrderChecklistStep[] = [
      { key: 'bread', label: 'Bread', done: breadDone },
      { key: 'pate', label: 'Pâté', done: pateDone },
      { key: 'pork', label: reqPork > 1 ? '2× Pork' : 'Pork', done: porkDone },
    ];
    if (reqEgg) {
      steps.push({ key: 'egg', label: 'Egg', done: eggDone });
    }
    if (anyVeggiesNeeded || forbiddenPickles || forbiddenHerbs || forbiddenChili) {
      steps.push({
        key: isCozy ? 'veggies' : 'veg',
        label: isCozy ? 'Veggies' : 'Veg',
        done: vegDone,
      });
    }
    if (!isCozy) {
      steps.push({ key: 'sauce', label: 'Sauce', done: sauceDone });
      steps.push({ key: 'wrap', label: 'Wrap', done: wrapDone });
    }

    const missingItems: string[] = [];
    if (!breadDone) missingItems.push(b && !isCozy ? 'Slice Bread' : 'Bread');
    if (!pateDone) missingItems.push('Pâté');
    if (!porkDone) missingItems.push(reqPork > 1 ? '2× Pork' : 'Pork');
    if (reqEgg && !eggDone) missingItems.push('Egg');
    if (isCozy) {
      if (forbiddenPickles) missingItems.push('No Pickles');
      if (forbiddenHerbs) missingItems.push('No Herbs');
      if (forbiddenChili) missingItems.push('No Chili');
      if (!forbiddenPickles && !forbiddenHerbs && !forbiddenChili && !vegDone) {
        missingItems.push('Veggies');
      }
    } else {
      if (forbiddenPickles) missingItems.push('Remove Pickles');
      else if (!picklesOk) missingItems.push(reqPickles > 1 ? '2× Pickles' : 'Pickles');
      if (forbiddenHerbs) missingItems.push('Remove Herbs');
      else if (!herbsOk) missingItems.push('Herbs');
      if (forbiddenChili) missingItems.push('Remove Chili');
      else if (!chiliOk) missingItems.push(reqChili > 1 ? '2× Chili' : 'Chili');
      if (!sauceDone) missingItems.push('Sauce');
      if (!wrapDone) missingItems.push('Wrap');
    }

    const hasMainIngredients = Boolean(b && canServeBoard(b));
    const isComplete =
      hasMainIngredients &&
      steps.every((s) => s.done) &&
      !forbiddenPickles &&
      !forbiddenHerbs &&
      !forbiddenChili;
    return {
      steps,
      isComplete,
      hasMainIngredients,
      missingItems,
      matchedBoardIdx: b ? boardIdx : undefined,
    };
  }

  if (dishId === 'num_banh_chok') {
    const reqVeg = modifiers.includes('extra_veg') ? 2 : 1;
    const reqGravy = modifiers.includes('extra_gravy') ? 2 : 1;
    const wantNoChili = modifiers.includes('no_chili');
    const b = board && board.base === 'noodle_bowl' ? board : undefined;
    const bowlDone = Boolean(b);
    const noodlesDone = Boolean(b?.hasNoodles);
    const vegDone = Boolean(b && b.noodleVegCount >= reqVeg);
    const gravyDone = Boolean(b && b.gravyLadles >= reqGravy);
    const forbiddenChili = Boolean(b && wantNoChili && (b.counts.chili || 0) > 0);

    const steps: OrderChecklistStep[] = [
      { key: 'bowl', label: 'Bowl', done: bowlDone },
      { key: 'noodles', label: 'Noodles', done: noodlesDone },
      { key: 'veg', label: reqVeg > 1 ? '2× Veg' : 'Veg', done: vegDone },
      { key: 'gravy', label: reqGravy > 1 ? '2× Gravy' : 'Gravy', done: gravyDone },
    ];
    const missingItems: string[] = [];
    if (!bowlDone) missingItems.push('Bowl');
    if (!noodlesDone) missingItems.push('Rice Noodles');
    if (!vegDone) missingItems.push(reqVeg > 1 ? '2× Veg & Herbs' : 'Veg & Herbs');
    if (!gravyDone) missingItems.push(reqGravy > 1 ? '2× Hot Gravy' : 'Hot Gravy');
    if (forbiddenChili) missingItems.push('Remove Chili (asked No Chili)');

    const hasMainIngredients = Boolean(b && canServeBoard(b));
    const isComplete = hasMainIngredients && steps.every((s) => s.done) && !forbiddenChili;
    return {
      steps,
      isComplete,
      hasMainIngredients,
      missingItems,
      matchedBoardIdx: b ? boardIdx : undefined,
    };
  }

  if (dishId === 'mango_rice') {
    const reqMango = modifiers.includes('extra_mango') ? 2 : 1;
    const b = board && board.base === 'bowl' ? board : undefined;
    const bowlDone = Boolean(b);
    const riceDone = Boolean(b?.hasRice);
    const mangoDone = Boolean(b && (b.counts.mango || 0) >= reqMango);
    const cocoDone = Boolean(b?.coconutDrizzled);

    const steps: OrderChecklistStep[] = [
      { key: 'bowl', label: 'Bowl', done: bowlDone },
      { key: 'rice', label: 'Rice', done: riceDone },
      { key: 'mango', label: reqMango > 1 ? '2× Mango' : 'Mango', done: mangoDone },
      { key: 'coco', label: 'Cream', done: cocoDone },
    ];
    const missingItems: string[] = [];
    if (!bowlDone) missingItems.push('Bowl');
    if (!riceDone) missingItems.push('Rice');
    if (!mangoDone) missingItems.push(reqMango > 1 ? '2× Mango' : 'Mango');
    if (!cocoDone) missingItems.push('Coconut Cream');

    const hasMainIngredients = Boolean(b && canServeBoard(b));
    const isComplete = hasMainIngredients && steps.every((s) => s.done);
    return {
      steps,
      isComplete,
      hasMainIngredients,
      missingItems,
      matchedBoardIdx: b ? boardIdx : undefined,
    };
  }

  // bai_sach_chrouk (Pork & Egg Rice)
  const reqPork = modifiers.includes('double_pork') ? 2 : 1;
  const reqPickles = modifiers.includes('no_pickles')
    ? 0
    : modifiers.includes('extra_pickles')
    ? 2
    : 1;
  const reqHerbs = modifiers.includes('no_herbs') ? 0 : 1;
  const reqChili = modifiers.includes('no_chili') ? 0 : modifiers.includes('extra_spicy') ? 2 : 1;
  const b = board && board.base === 'plate' ? board : undefined;

  const riceDone = Boolean(b?.hasRice);
  const porkDone = Boolean(b && b.porkSlices.length >= reqPork);
  const eggDone = Boolean(b?.hasEgg);
  const picklesVal = b ? b.counts.pickles || 0 : 0;
  const herbsVal = b ? b.counts.herbs || 0 : 0;
  const chiliVal = b ? b.counts.chili || 0 : 0;
  const forbiddenPickles = reqPickles === 0 && picklesVal > 0;
  const forbiddenHerbs = reqHerbs === 0 && herbsVal > 0;
  const forbiddenChili = reqChili === 0 && chiliVal > 0;
  const picklesOk = reqPickles === 0 ? !forbiddenPickles : picklesVal >= reqPickles;
  const herbsOk = reqHerbs === 0 ? !forbiddenHerbs : herbsVal >= reqHerbs;
  const chiliOk = reqChili === 0 ? !forbiddenChili : chiliVal >= reqChili;
  const vegDone = picklesOk && herbsOk && chiliOk;
  const sauceDone = Boolean(b?.sauceDrizzled);

  const steps: OrderChecklistStep[] = [
    { key: 'rice', label: 'Rice', done: riceDone },
    { key: 'pork', label: reqPork > 1 ? '2× Pork' : 'Pork', done: porkDone },
    { key: 'egg', label: 'Egg', done: eggDone },
    { key: 'veg', label: 'Veg', done: vegDone },
    { key: 'sauce', label: 'Sauce', done: sauceDone },
  ];

  const missingItems: string[] = [];
  if (!riceDone) missingItems.push('Rice');
  if (!porkDone) missingItems.push(reqPork > 1 ? '2× Pork' : 'Pork');
  if (!eggDone) missingItems.push('Egg');
  if (forbiddenPickles) missingItems.push('Remove Pickles');
  else if (!picklesOk) missingItems.push(reqPickles > 1 ? '2× Pickles' : 'Pickles');
  if (forbiddenHerbs) missingItems.push('Remove Herbs');
  else if (!herbsOk) missingItems.push('Herbs');
  if (forbiddenChili) missingItems.push('Remove Chili');
  else if (!chiliOk) missingItems.push(reqChili > 1 ? '2× Chili' : 'Chili');
  if (!sauceDone) missingItems.push('Sauce');

  const hasMainIngredients = Boolean(b && canServeBoard(b));
  const isComplete =
    hasMainIngredients &&
    steps.every((s) => s.done) &&
    !forbiddenPickles &&
    !forbiddenHerbs &&
    !forbiddenChili;
  return {
    steps,
    isComplete,
    hasMainIngredients,
    missingItems,
    matchedBoardIdx: b ? boardIdx : undefined,
  };
}

/**
 * Unified single source of truth for an order ticket's live checklist, full completion
 * (required for green Serve & one-tap customer serving), main-ingredient readiness
 * (required for neutral two-tap "Serve anyway"), and exact missing items.
 */
export function evaluateSingleItemReadiness(
  dishId: DishId,
  modifiers: OrderModifier[],
  boards: FoodBoardState[],
  glass: DrinkGlassState,
  specificBoard?: { board: FoodBoardState; idx: number },
  mode: GameMode = 'chef'
): OrderReadiness {
  const syntheticOrder: CustomerOrder = {
    dishId,
    modifiers,
    preferToasted: dishId === 'num_pang' || dishId === 'num_pang_special',
    ticketNumber: 0,
  };

  if (dishId === 'sugarcane') {
    const wantNoIce = modifiers.includes('no_ice');
    const wrongDrinkBase =
      glass.hasGlass && glass.drinkBase !== null && glass.drinkBase !== 'sugarcane';
    const matchesGlass = glass.hasGlass && !wrongDrinkBase;
    const forbiddenIce = Boolean(matchesGlass && wantNoIce && glass.hasIce);
    const caneDone = matchesGlass && glass.drinkBase === 'sugarcane' && glass.espressoShots >= 1;
    const iceDone = wantNoIce ? !forbiddenIce : matchesGlass && glass.hasIce;

    const steps: OrderChecklistStep[] = [{ key: 'cane', label: 'Cane Juice', done: caneDone }];
    if (!wantNoIce) steps.push({ key: 'ice', label: 'Ice', done: iceDone });

    const missingItems: string[] = [];
    if (!caneDone) missingItems.push('Cane Juice');
    if (!wantNoIce && !iceDone) missingItems.push('Ice');
    if (forbiddenIce) missingItems.push('No Ice (remake)');

    const hasMainIngredients = canServeDrink(glass, 'sugarcane');
    const isComplete =
      hasMainIngredients && steps.every((s) => s.done) && !forbiddenIce && !wrongDrinkBase;
    return { steps, isComplete, hasMainIngredients, missingItems };
  }

  if (dishId === 'coffee' || dishId === 'lime_tea') {
    const isTea = dishId === 'lime_tea';
    const wantNoIce = modifiers.includes('no_ice');
    const wantLight = modifiers.includes('light_sweet');
    const reqShots = !isTea && modifiers.includes('double_shot') ? 2 : 1;
    const reqLime = isTea ? (modifiers.includes('extra_lime') ? 2 : 1) : 0;
    const minSweet = isTea
      ? wantLight
        ? SYRUP_TARGET_LIGHT[0]
        : SYRUP_TARGET_REGULAR[0]
      : wantLight
      ? MILK_TARGET_LIGHT[0]
      : MILK_TARGET_REGULAR[0];

    const wrongDrinkBase =
      glass.hasGlass &&
      (glass.drinkBase === 'sugarcane' ||
        (isTea && glass.drinkBase === 'coffee') ||
        (!isTea && (glass.drinkBase === 'tea' || glass.limeSqueezes > 0)));
    const matchesGlass = glass.hasGlass && !wrongDrinkBase;
    const forbiddenIce = Boolean(matchesGlass && wantNoIce && glass.hasIce);

    const sweetDone = matchesGlass && glass.milkPct >= minSweet;
    const iceDone = wantNoIce ? !forbiddenIce : matchesGlass && glass.hasIce;
    const brewDone =
      matchesGlass &&
      (isTea ? glass.drinkBase === 'tea' : glass.drinkBase === 'coffee') &&
      glass.espressoShots >= reqShots;
    const limeDone = !isTea || (matchesGlass && glass.limeSqueezes >= reqLime);

    const steps: OrderChecklistStep[] = [
      { key: 'sweet', label: isTea ? 'Syrup' : 'Milk', done: sweetDone },
    ];
    if (!wantNoIce) {
      steps.push({ key: 'ice', label: 'Ice', done: iceDone });
    }
    steps.push({
      key: 'brew',
      label: isTea ? 'Red Tea' : reqShots > 1 ? '2× Coffee' : 'Coffee',
      done: brewDone,
    });
    if (isTea) {
      steps.push({
        key: 'lime',
        label: reqLime > 1 ? '2× Lime' : 'Lime',
        done: limeDone,
      });
    }

    const missingItems: string[] = [];
    if (!sweetDone) missingItems.push(isTea ? 'Syrup' : 'Milk');
    if (!wantNoIce && !iceDone) missingItems.push('Ice');
    if (forbiddenIce) missingItems.push('No Ice (remake)');
    if (!brewDone) missingItems.push(isTea ? 'Red Tea' : reqShots > 1 ? '2× Coffee' : 'Coffee');
    if (isTea && !limeDone) missingItems.push(reqLime > 1 ? '2× Lime' : 'Lime');
    if (!isTea && glass.limeSqueezes > 0) missingItems.push('No Lime');

    const hasMainIngredients = canServeDrink(glass, dishId);
    const isComplete =
      hasMainIngredients && steps.every((s) => s.done) && !forbiddenIce && !wrongDrinkBase;

    return { steps, isComplete, hasMainIngredients, missingItems };
  }

  if (specificBoard) {
    return evaluateSingleBoardAgainstOrder(
      syntheticOrder,
      specificBoard.board,
      specificBoard.idx,
      mode
    );
  }

  // Evaluate across all matching boards (important when Double Cutting Board upgrade is active)
  let best: OrderReadiness | null = null;
  let bestRank = -1;
  boards.forEach((b, idx) => {
    if (!boardMatchesDish(b, dishId)) return;
    const res = evaluateSingleBoardAgainstOrder(syntheticOrder, b, idx, mode);
    const doneCount = res.steps.filter((s) => s.done).length;
    const rank = (res.isComplete ? 1000 : 0) + (res.hasMainIngredients ? 100 : 0) + doneCount;
    if (rank > bestRank) {
      bestRank = rank;
      best = res;
    }
  });

  return best || evaluateSingleBoardAgainstOrder(syntheticOrder, undefined, undefined, mode);
}

/**
 * Unified single source of truth for an order ticket's live checklist, full completion
 * (required for green Serve & one-tap customer serving), main-ingredient readiness
 * (required for neutral two-tap "Serve anyway"), and exact missing items.
 * For 2-item combo orders, surfaces the ready item first or the furthest-along unserved item.
 */
export function evaluateOrderReadiness(
  order: CustomerOrder,
  boards: FoodBoardState[],
  glass: DrinkGlassState,
  specificBoard?: { board: FoodBoardState; idx: number },
  mode: GameMode = 'chef'
): OrderReadiness {
  const unserved = getUnservedOrderItems(order);
  if (unserved.length === 0) {
    return { steps: [], isComplete: true, hasMainIngredients: true, missingItems: [] };
  }
  if (unserved.length === 1) {
    return evaluateSingleItemReadiness(
      unserved[0].dishId,
      unserved[0].modifiers,
      boards,
      glass,
      specificBoard,
      mode
    );
  }
  // 2 unserved items (combo): prefer whichever is complete, else main-ready, else most steps done
  let bestRes: OrderReadiness | null = null;
  let bestScore = -1;
  for (const item of unserved) {
    const res = evaluateSingleItemReadiness(
      item.dishId,
      item.modifiers,
      boards,
      glass,
      specificBoard,
      mode
    );
    const doneCount = res.steps.filter((s) => s.done).length;
    const score = (res.isComplete ? 1000 : 0) + (res.hasMainIngredients ? 100 : 0) + doneCount;
    if (score > bestScore) {
      bestScore = score;
      bestRes = res;
    }
  }
  return bestRes!;
}

/**
 * Evaluates a specific cutting board against currently waiting customers so the board's
 * Serve control shows green "Serve" only when a waiting order is 100% complete, and
 * neutral two-tap "Serve anyway" (with exact missing list) when only main ingredients are done.
 */
export function evaluateBoardReadinessForCustomers(
  board: FoodBoardState,
  boardIdx: number,
  customers: ActiveCustomer[],
  mode: GameMode = 'chef'
): {
  isComplete: boolean;
  hasMainIngredients: boolean;
  missingItems: string[];
  targetCustomer: ActiveCustomer | null;
} {
  const hasMain = canServeBoard(board);
  const candidates: Array<{ cust: ActiveCustomer; item: UnservedOrderItem }> = [];
  for (const c of customers) {
    if (c.status !== 'waiting') continue;
    for (const item of getUnservedOrderItems(c.order)) {
      if (boardMatchesDish(board, item.dishId)) {
        candidates.push({ cust: c, item });
      }
    }
  }

  if (candidates.length > 0) {
    let best = candidates[0];
    let bestRes = evaluateSingleItemReadiness(
      best.item.dishId,
      best.item.modifiers,
      [board],
      {
        hasGlass: false,
        milkPct: 0,
        isPouringMilk: false,
        hasIce: false,
        drinkBase: null,
        espressoShots: 0,
        limeSqueezes: 0,
        stirPct: 0,
        espressoWarmth: 0,
        lastActionAt: 0,
      },
      { board, idx: boardIdx },
      mode
    );
    let bestScore = (bestRes.isComplete ? 1000 : 0) - bestRes.missingItems.length;

    for (let i = 1; i < candidates.length; i++) {
      const cand = candidates[i];
      const res = evaluateSingleBoardAgainstOrder(
        {
          dishId: cand.item.dishId,
          modifiers: cand.item.modifiers,
          preferToasted: cand.item.preferToasted,
          ticketNumber: cand.cust.order.ticketNumber,
        },
        board,
        boardIdx,
        mode
      );
      const score = (res.isComplete ? 1000 : 0) - res.missingItems.length;
      if (score > bestScore) {
        bestScore = score;
        best = cand;
        bestRes = res;
      }
    }

    return {
      isComplete: bestRes.isComplete,
      hasMainIngredients: bestRes.hasMainIngredients,
      missingItems: bestRes.missingItems,
      targetCustomer: best.cust,
    };
  }

  // Fallback when no waiting customer matches this dish yet
  const inferred = inferDishFromBoard(board);
  if (!inferred) {
    return { isComplete: false, hasMainIngredients: false, missingItems: [], targetCustomer: null };
  }
  const fallbackOrder: CustomerOrder = {
    dishId: inferred,
    modifiers: [],
    preferToasted: inferred === 'num_pang' || inferred === 'num_pang_special',
    ticketNumber: 0,
    isUsual: false,
  };
  const res = evaluateSingleBoardAgainstOrder(fallbackOrder, board, boardIdx, mode);
  return {
    isComplete: false,
    hasMainIngredients: hasMain,
    missingItems: res.missingItems.length > 0 ? res.missingItems : ['No matching order'],
    targetCustomer: null,
  };
}

/**
 * Evaluates the live drink glass against currently waiting customers (including 2-item combos).
 */
export function evaluateDrinkReadinessForCustomers(
  glass: DrinkGlassState,
  customers: ActiveCustomer[]
): {
  isComplete: boolean;
  hasMainIngredients: boolean;
  missingItems: string[];
  targetCustomer: ActiveCustomer | null;
} {
  if (!glass.hasGlass) {
    return { isComplete: false, hasMainIngredients: false, missingItems: [], targetCustomer: null };
  }

  const drinkKind = inferDrinkFromGlass(glass);
  const allDrinkItems: Array<{ cust: ActiveCustomer; item: UnservedOrderItem }> = [];
  for (const c of customers) {
    if (c.status !== 'waiting') continue;
    for (const item of getUnservedOrderItems(c.order)) {
      if (isDrinkDish(item.dishId)) {
        allDrinkItems.push({ cust: c, item });
      }
    }
  }
  const exactMatches = allDrinkItems.filter((x) => x.item.dishId === drinkKind);
  const candidates = exactMatches.length > 0 ? exactMatches : allDrinkItems;

  if (candidates.length > 0) {
    let best = candidates[0];
    let bestRes = evaluateSingleItemReadiness(best.item.dishId, best.item.modifiers, [], glass);
    let bestScore = (bestRes.isComplete ? 1000 : 0) - bestRes.missingItems.length;

    for (let i = 1; i < candidates.length; i++) {
      const cand = candidates[i];
      const res = evaluateSingleItemReadiness(cand.item.dishId, cand.item.modifiers, [], glass);
      const score = (res.isComplete ? 1000 : 0) - res.missingItems.length;
      if (score > bestScore) {
        bestScore = score;
        best = cand;
        bestRes = res;
      }
    }

    return {
      isComplete: bestRes.isComplete,
      hasMainIngredients: bestRes.hasMainIngredients,
      missingItems: bestRes.missingItems,
      targetCustomer: best.cust,
    };
  }

  const fallbackOrder: CustomerOrder = {
    dishId: drinkKind,
    modifiers: [],
    preferToasted: false,
    ticketNumber: 0,
    isUsual: false,
  };
  const res = evaluateSingleItemReadiness(fallbackOrder.dishId, [], [], glass);
  return {
    isComplete: false,
    hasMainIngredients: canServeDrink(glass, drinkKind),
    missingItems: res.missingItems.length > 0 ? res.missingItems : ['No matching drink order'],
    targetCustomer: null,
  };
}

export function evaluateServedFood(
  board: FoodBoardState,
  customer: ActiveCustomer,
  upgrades: Record<string, number>,
  currentStreak: number,
  ctx?: ServeEvalContext
): CraftEvaluation {
  const dishId = ctx?.targetDishId || customer.order.dishId;
  const mods = ctx?.targetModifiers || customer.order.modifiers;
  const order = { ...customer.order, dishId, modifiers: mods };
  const notes: string[] = [];
  const losses: LossItem[] = [];
  const addLoss = (lostPts: number, reason: string) => {
    notes.push(reason);
    if (lostPts > 0) losses.push({ lostPts, reason });
  };
  const speedRatio = Math.max(0.2, 1 - customer.elapsedMs / Math.max(1, customer.patienceMs));
  const speedPts = 15 * speedRatio;

  if (!boardMatchesDish(board, order.dishId)) {
    const wrongMsg = `Ordered ${DISH_SPECS[order.dishId].shortName}!`;
    notes.push(wrongMsg);
    return {
      totalPct: 22,
      grade: 'C',
      accuracyPct: 5,
      thermalPct: 8,
      techniquePct: 2,
      speedPct: Math.round(speedPts * 0.45),
      headline: '',
      notes,
      topLossReason: wrongMsg,
      basePay: Math.max(4, Math.round(DISH_SPECS[order.dishId].basePrice * 0.5)),
      tipPay: 0,
      streakBonus: 0,
      totalCoins: Math.max(4, Math.round(DISH_SPECS[order.dishId].basePrice * 0.5)),
      orderCompleted: ctx?.orderCompleted ?? true,
    };
  }

  let accuracy = 40;
  let thermal = 30;
  let technique = 15;

  if (order.dishId === 'num_pang' || order.dishId === 'num_pang_special') {
    const isSpecial = order.dishId === 'num_pang_special';
    const reqPork = isSpecial || hasMod(mods, 'double_pork') ? 2 : 1;
    const reqPickles = hasMod(mods, 'no_pickles')
      ? 0
      : hasMod(mods, 'extra_pickles')
      ? 2
      : 1;
    const reqHerbs = hasMod(mods, 'no_herbs') ? 0 : 1;
    const reqChili = hasMod(mods, 'no_chili') ? 0 : hasMod(mods, 'extra_spicy') ? 2 : 1;
    const reqEgg = isSpecial || hasMod(mods, 'add_egg');

    if (!board.isSplit) {
      accuracy -= 10;
      addLoss(10, "Bread wasn't split open");
    }
    if (board.pateSpread < 45) {
      accuracy -= 8;
      addLoss(8, 'Missing pork liver pâté');
    }
    if (board.porkSlices.length < reqPork) {
      const pen = reqPork === 2 ? 10 : 14;
      accuracy -= pen;
      addLoss(pen, reqPork === 2 ? 'Needed 2× grilled pork' : 'Missing grilled pork');
    } else if (board.porkSlices.length > reqPork) {
      accuracy -= 3;
      addLoss(3, 'Extra pork not requested');
    }

    const pickles = board.counts.pickles || 0;
    if (reqPickles === 0 && pickles > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no pickles');
    } else if (pickles < reqPickles) {
      const pen = reqPickles === 2 ? 4 : 5;
      accuracy -= pen;
      addLoss(pen, reqPickles === 2 ? 'Wanted 2× pickles' : 'Missing pickles');
    }

    const herbs = board.counts.herbs || 0;
    if (reqHerbs === 0 && herbs > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no herbs');
    } else if (herbs < reqHerbs) {
      accuracy -= 5;
      addLoss(5, 'Missing cucumber & herbs');
    }

    const chili = board.counts.chili || 0;
    if (reqChili === 0 && chili > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no chili');
    } else if (reqChili === 2 && chili < 2) {
      accuracy -= 4;
      addLoss(4, 'Wanted 2× chili');
    } else if (reqChili === 1 && chili < 1) {
      accuracy -= 4;
      addLoss(4, 'Missing chili');
    }

    if (reqEgg && !board.hasEgg) {
      accuracy -= 10;
      addLoss(10, isSpecial ? 'Royal Special needs crispy egg' : 'Requested a crispy egg');
    }

    // Thermal & Sear precision (30 pts + glaze aroma boost)
    if (board.porkSlices.length > 0) {
      const avgSear =
        board.porkSlices.reduce((sum, p) => sum + p.searScore, 0) / board.porkSlices.length;
      const avgTemp =
        board.porkSlices.reduce((sum, p) => sum + p.temp, 0) / board.porkSlices.length;
      const hasGlazedPork = board.porkSlices.some((p) => p.glazed);
      const glazeBoost = hasGlazedPork ? 1.5 : 0;
      const porkThermal = avgSear * 18.5 + (avgTemp / 100) * 4.5 + glazeBoost;
      const toastPts = board.baseToasted ? 6 * Math.max(0.45, board.baseToastScore) : 1.5;
      thermal = Math.min(30, porkThermal + toastPts);

      if (board.porkSlices.some((p) => p.appearance === 'charred')) {
        addLoss(Math.max(4, (1 - avgSear) * 18.5), 'Pork slightly charred');
      } else if (board.porkSlices.some((p) => p.appearance === 'under')) {
        addLoss(Math.max(4, (1 - avgSear) * 18.5), 'Pork under-seared');
      } else if (!board.baseToasted) {
        addLoss(4.5, 'Untoasted baguette');
      } else if (!hasGlazedPork) {
        addLoss(1.5, 'Forgot honey glaze on pork');
      }
      if (avgTemp < 55) {
        addLoss(3, 'Pork cooled while resting');
      }
    } else {
      thermal = board.baseToasted ? 10 : 4;
      addLoss(board.baseToasted ? 14 : 20, 'No hot grilled pork');
    }

    // Technique (15 pts — pâté spread + kraft wrap + bonus polish for house sauce drizzle)
    const isCozyServe = ctx?.mode === 'cozy';
    const effectiveWrapped = board.isWrapped || isCozyServe;
    const effectiveSauce = board.sauceDrizzled || isCozyServe;
    const patePts = Math.min(1, board.pateSpread / 85) * 8;
    const wrapPts = effectiveWrapped ? 5 : 3;
    const saucePts = effectiveSauce ? 2 : 0.8;
    technique = Math.min(15, patePts + wrapPts + saucePts);
    if (board.pateSpread >= 45 && board.pateSpread < 80) {
      addLoss(8 - patePts, 'Pâté spread unevenly');
    }
    if (!effectiveSauce) {
      addLoss(1.2, 'Missing house Tuk Trey sauce');
    }
    if (!effectiveWrapped) {
      addLoss(2, 'Not wrapped in kraft paper');
    }
  } else if (order.dishId === 'num_banh_chok') {
    const reqVeg = hasMod(mods, 'extra_veg') ? 2 : 1;
    const reqGravy = hasMod(mods, 'extra_gravy') ? 2 : 1;
    const wantNoChili = hasMod(mods, 'no_chili');
    const chili = board.counts.chili || 0;

    if (!board.hasNoodles) {
      accuracy -= 20;
      addLoss(20, 'Missing fermented rice noodles');
    }
    if (board.noodleVegCount < reqVeg) {
      const pen = reqVeg === 2 ? 9 : 14;
      accuracy -= pen;
      addLoss(
        pen,
        reqVeg === 2 ? 'Wanted 2× fresh herbs & veg' : 'Missing cucumber, sprouts & herbs'
      );
    }
    if (board.gravyLadles < reqGravy) {
      const pen = reqGravy === 2 ? 10 : 18;
      accuracy -= pen;
      addLoss(pen, reqGravy === 2 ? 'Wanted 2× fish curry gravy' : 'Missing hot fish curry gravy');
    }
    if (wantNoChili && chili > 0) {
      accuracy -= 12;
      addLoss(12, 'Asked for NO chili');
    }

    thermal = board.gravyLadles > 0 ? 15 + (board.gravyWarmth / 100) * 15 : 6;
    if (board.gravyLadles > 0 && board.gravyWarmth < 62) {
      addLoss(((100 - board.gravyWarmth) / 100) * 15, 'Fish curry gravy cooled down');
    }

    const coreDone = board.hasNoodles && board.noodleVegCount > 0 && board.gravyLadles > 0;
    technique = coreDone ? (board.gravyLadles >= reqGravy ? 15 : 11) : 7;
  } else if (order.dishId === 'mango_rice') {
    const reqMango = hasMod(mods, 'extra_mango') ? 2 : 1;
    if (!board.hasRice) {
      accuracy -= 20;
      addLoss(20, 'Missing pandan sticky rice');
    }
    const mangoCount = board.counts.mango || 0;
    if (mangoCount < reqMango) {
      const pen = reqMango === 2 ? 10 : 18;
      accuracy -= pen;
      addLoss(pen, reqMango === 2 ? 'Wanted 2× Kampot mango' : 'Missing fresh Kampot mango');
    }
    thermal = board.hasRice ? 16 + (board.riceWarmth / 100) * 14 : 6;
    if (board.hasRice && board.riceWarmth < 60) {
      addLoss(((100 - board.riceWarmth) / 100) * 14, 'Sticky rice cooled down');
    }
    technique = board.coconutDrizzled ? 15 : 4;
    if (!board.coconutDrizzled) {
      addLoss(11, 'Missing coconut cream drizzle');
    }
  } else if (order.dishId === 'bai_sach_chrouk') {
    const reqPork = hasMod(mods, 'double_pork') ? 2 : 1;
    const reqPickles = hasMod(mods, 'no_pickles')
      ? 0
      : hasMod(mods, 'extra_pickles')
      ? 2
      : 1;
    const reqHerbs = hasMod(mods, 'no_herbs') ? 0 : 1;
    const reqChili = hasMod(mods, 'no_chili') ? 0 : hasMod(mods, 'extra_spicy') ? 2 : 1;

    if (!board.hasRice) {
      accuracy -= 14;
      addLoss(14, 'Missing steamed rice');
    }
    if (board.porkSlices.length < reqPork) {
      accuracy -= 14;
      addLoss(14, reqPork === 2 ? 'Asked for 2× grilled pork' : 'Missing grilled pork');
    }
    if (!board.hasEgg) {
      accuracy -= 11;
      addLoss(11, 'Missing crispy fried egg');
    }
    const pickles = board.counts.pickles || 0;
    if (reqPickles === 0 && pickles > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no pickles');
    } else if (pickles < reqPickles) {
      accuracy -= 4;
      addLoss(4, reqPickles === 2 ? 'Wanted 2× pickles' : 'Missing pickles');
    }
    const herbs = board.counts.herbs || 0;
    if (reqHerbs === 0 && herbs > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no herbs');
    } else if (herbs < reqHerbs) {
      accuracy -= 4;
      addLoss(4, 'Missing cucumber & herbs');
    }
    const chili = board.counts.chili || 0;
    if (reqChili === 0 && chili > 0) {
      accuracy -= 6;
      addLoss(6, 'Asked for no chili');
    } else if (reqChili === 2 && chili < 2) {
      accuracy -= 4;
      addLoss(4, 'Wanted 2× chili');
    } else if (reqChili === 1 && chili < 1) {
      accuracy -= 4;
      addLoss(4, 'Missing chili');
    }

    const avgSear =
      board.porkSlices.length > 0
        ? board.porkSlices.reduce((sum, p) => sum + p.searScore, 0) / board.porkSlices.length
        : 0;
    const hasGlazedPork = board.porkSlices.some((p) => p.glazed);
    const ricePts = board.hasRice ? (board.riceWarmth / 100) * 9.5 : 0;
    const eggPts = board.hasEgg ? board.eggScore * 8 : 0;
    thermal = Math.min(30, avgSear * 11.5 + ricePts + eggPts + (hasGlazedPork ? 1.5 : 0));
    const coreComplete = board.hasEgg && board.hasRice && board.porkSlices.length > 0;
    technique = Math.min(15, (coreComplete ? 13 : 8.5) + (board.sauceDrizzled ? 2 : 0.8));

    if (board.porkSlices.some((p) => p.appearance === 'charred')) {
      addLoss(Math.max(4, (1 - avgSear) * 11.5), 'Pork slightly charred');
    } else if (board.porkSlices.some((p) => p.appearance === 'under')) {
      addLoss(Math.max(4, (1 - avgSear) * 11.5), 'Pork needed more sear');
    }
    if (!board.sauceDrizzled) {
      addLoss(1.2, 'Missing tuk trey sauce drizzle');
    }
  }

  const hasToppings =
    (board.counts.pickles || 0) > 0 ||
    (board.counts.herbs || 0) > 0 ||
    (board.counts.chili || 0) > 0 ||
    (board.counts.mango || 0) > 0 ||
    board.noodleVegCount > 0;
  const autoFreshBonus = hasToppings ? getFreshMarketBonus(upgrades) : 0;
  return finalizeEvaluation(
    customer,
    Math.max(0, accuracy),
    Math.max(0, thermal),
    Math.max(0, technique),
    speedPts,
    notes,
    losses,
    upgrades,
    currentStreak,
    {
      ...ctx,
      freshCutBonus:
        ctx?.freshCutBonus ??
        (autoFreshBonus > 0 ? autoFreshBonus : (board.freshCutCount || 0) > 0 ? 2 : 0),
    }
  );
}

export function evaluateServedDrink(
  glass: DrinkGlassState,
  customer: ActiveCustomer,
  upgrades: Record<string, number>,
  currentStreak: number,
  ctx?: ServeEvalContext
): CraftEvaluation {
  const dishId = ctx?.targetDishId || customer.order.dishId;
  const mods = ctx?.targetModifiers || customer.order.modifiers;
  const order = { ...customer.order, dishId, modifiers: mods };
  const notes: string[] = [];
  const losses: LossItem[] = [];
  const addLoss = (lostPts: number, reason: string) => {
    notes.push(reason);
    if (lostPts > 0) losses.push({ lostPts, reason });
  };
  const speedRatio = Math.max(0.2, 1 - customer.elapsedMs / Math.max(1, customer.patienceMs));
  const speedPts = 15 * speedRatio;

  if (!isDrinkDish(order.dishId)) {
    const wrongMsg = `Ordered ${DISH_SPECS[order.dishId].shortName}!`;
    notes.push(wrongMsg);
    return {
      totalPct: 20,
      grade: 'C',
      accuracyPct: 4,
      thermalPct: 8,
      techniquePct: 2,
      speedPct: Math.round(speedPts * 0.4),
      headline: '',
      notes,
      topLossReason: wrongMsg,
      basePay: 4,
      tipPay: 0,
      streakBonus: 0,
      totalCoins: 4,
    };
  }

  const glassKind = inferDrinkFromGlass(glass);
  if (glass.espressoShots > 0 && glassKind !== order.dishId) {
    const wrongMsg = `Ordered ${DISH_SPECS[order.dishId].shortName}!`;
    notes.push(wrongMsg);
    return {
      totalPct: 24,
      grade: 'C',
      accuracyPct: 6,
      thermalPct: 10,
      techniquePct: 3,
      speedPct: Math.round(speedPts * 0.45),
      headline: '',
      notes,
      topLossReason: wrongMsg,
      basePay: 4,
      tipPay: 0,
      streakBonus: 0,
      totalCoins: 4,
    };
  }

  let accuracy = 40;
  let thermal = 30;
  let technique = 15;

  const wantNoIce = hasMod(mods, 'no_ice');
  const wantLight = hasMod(mods, 'light_sweet');

  if (order.dishId === 'sugarcane') {
    if (glass.drinkBase !== 'sugarcane' || glass.espressoShots < 1) {
      accuracy -= 28;
      addLoss(28, 'Missing fresh sugarcane juice');
    }
    if (wantNoIce && glass.hasIce) {
      accuracy -= 14;
      addLoss(14, 'Asked for NO ice');
    } else if (!wantNoIce && !glass.hasIce) {
      accuracy -= 12;
      addLoss(12, 'Missing crushed ice');
    }
    thermal = wantNoIce || glass.hasIce ? 30 : 22;
    technique = glass.drinkBase === 'sugarcane' ? 15 : 6;
  } else if (order.dishId === 'coffee') {
    const [minMilk, maxMilk] = wantLight ? MILK_TARGET_LIGHT : MILK_TARGET_REGULAR;
    const reqShots = hasMod(mods, 'double_shot') ? 2 : 1;

    if (glass.espressoShots < reqShots) {
      const pen = reqShots === 2 ? 12 : 24;
      accuracy -= pen;
      addLoss(pen, reqShots === 2 ? 'Asked for 2× espresso shot' : 'Missing espresso shot');
    }
    if (glass.milkPct < 4) {
      accuracy -= 16;
      addLoss(16, 'Missing condensed milk');
    }
    if (glass.limeSqueezes > 0) {
      accuracy -= 12;
      addLoss(12, 'No lime in milk coffee');
    }
    if (wantNoIce && glass.hasIce) {
      accuracy -= 14;
      addLoss(14, 'Asked for NO ice');
    } else if (!wantNoIce && !glass.hasIce) {
      accuracy -= 12;
      addLoss(12, 'Missing crushed ice');
    }

    const brewPts = glass.espressoShots > 0 ? 14 + (glass.espressoWarmth / 100) * 10 : 6;
    const chillPts = wantNoIce ? 6 : glass.hasIce ? 6 : 1;
    thermal = Math.min(30, brewPts + chillPts);

    let ratioPts = 9;
    if (glass.milkPct < minMilk) {
      const diff = minMilk - glass.milkPct;
      ratioPts = Math.max(0, 9 - diff * 0.45);
      addLoss(9 - ratioPts, 'Not enough condensed milk');
    } else if (glass.milkPct > maxMilk) {
      const diff = glass.milkPct - maxMilk;
      ratioPts = Math.max(0, 9 - diff * 0.42);
      addLoss(9 - ratioPts, wantLight ? 'Too sweet — asked Light' : 'Too much condensed milk');
    }

    const blendPts = glass.espressoShots > 0 ? 6 : 0;
    technique = ratioPts + blendPts;
  } else {
    // Kampot Iced Lime Tea
    const [minSyrup, maxSyrup] = wantLight ? SYRUP_TARGET_LIGHT : SYRUP_TARGET_REGULAR;
    const reqLime = hasMod(mods, 'extra_lime') ? 2 : 1;

    if (glass.drinkBase !== 'tea' || glass.espressoShots < 1) {
      accuracy -= 20;
      addLoss(20, 'Missing amber red tea');
    }
    if (glass.milkPct < 4) {
      accuracy -= 12;
      addLoss(12, 'Missing palm-cane syrup');
    }
    if (glass.limeSqueezes < reqLime) {
      const pen = reqLime === 2 ? 10 : 16;
      accuracy -= pen;
      addLoss(pen, reqLime === 2 ? 'Asked for 2× Kampot lime' : 'Missing fresh Kampot lime');
    }
    if (wantNoIce && glass.hasIce) {
      accuracy -= 14;
      addLoss(14, 'Asked for NO ice');
    } else if (!wantNoIce && !glass.hasIce) {
      accuracy -= 12;
      addLoss(12, 'Missing crushed ice');
    }

    const brewPts = glass.drinkBase === 'tea' && glass.espressoShots > 0 ? 14 + (glass.espressoWarmth / 100) * 10 : 6;
    const chillPts = wantNoIce ? 6 : glass.hasIce ? 6 : 1;
    thermal = Math.min(30, brewPts + chillPts);

    let ratioPts = 9;
    if (glass.milkPct < minSyrup) {
      const diff = minSyrup - glass.milkPct;
      ratioPts = Math.max(0, 9 - diff * 0.45);
      addLoss(9 - ratioPts, 'Not enough cane syrup');
    } else if (glass.milkPct > maxSyrup) {
      const diff = glass.milkPct - maxSyrup;
      ratioPts = Math.max(0, 9 - diff * 0.42);
      addLoss(9 - ratioPts, wantLight ? 'Too sweet — asked Light' : 'Too much cane syrup');
    }

    const blendPts = glass.drinkBase === 'tea' && glass.espressoShots > 0 ? 6 : 0;
    technique = ratioPts + blendPts;
  }

  return finalizeEvaluation(
    customer,
    Math.max(0, accuracy),
    Math.max(0, thermal),
    Math.max(0, technique),
    speedPts,
    notes,
    losses,
    upgrades,
    currentStreak,
    ctx
  );
}
