import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  COZY_DAILY_REWARD,
  DISH_SPECS,
  FESTIVAL_DISH_POOL,
  REGULARS,
  getBasePatienceMs,
  getDailySpecial,
  getDayStarTargets,
  getDecorBonus,
  getFriendshipLevel,
  getNextDayUnlockNote,
  getOrdersForDay,
  getTipJarMultiplier,
  getUnlockedDishes,
  isKhmerNewYearDay,
  isOrderInRushHour,
} from '../data/culinaryCatalog';
import { getUi } from '../data/i18n';
import {
  MAP_TOTAL_LEVELS,
  getDistrictForLevel,
  getLevelSpec,
  getNextLevelUnlockPreview,
  isMonsoonLevel,
} from '../data/phnomPenhMap';
import {
  boardMatchesDish,
  canServeBoard,
  canServeDrink,
  evaluateOrderReadiness,
  evaluateServedDrink,
  evaluateServedFood,
  evaluateSingleItemReadiness,
  formatMissingItems,
  getMissingBoardMainIngredients,
  getMissingDrinkMainIngredients,
  getUnservedOrderItems,
  inferDishFromBoard,
  inferDrinkFromGlass,
  isDrinkDish,
} from '../engine/craftEvaluator';
import type {
  ActiveCustomer,
  ActiveShiftSave,
  CounterCoinPile,
  DayShiftStats,
  DishId,
  DrinkGlassState,
  FlyingCoin,
  FoodBoardState,
  OrderModifier,
  QueuedCustomer,
  RegularCharacter,
  SaveData,
  ScreenMode,
  SecondaryOrderItem,
  ServeCoinFloat,
  ServeFloatTag,
  ServedDishFlight,
} from '../types/game';

interface PendingShiftFinish {
  served: number;
  gross: number;
  tips: number;
  streakBonus: number;
  perfect: number;
  bestStreak: number;
  itemsSold: Record<string, number>;
  comboBonus: number;
  specialBonus: number;
  deliveryBonus: number;
  festivalBonus: number;
  freshCutBonus: number;
}

interface UseCustomersOptions {
  saveRef: React.MutableRefObject<SaveData>;
  nextUidRef: React.MutableRefObject<number>;
  boards: FoodBoardState[];
  glassRef: React.MutableRefObject<DrinkGlassState>;
  glassesRef?: React.MutableRefObject<DrinkGlassState[]>;
  clearBoardSlot: (idx: number) => void;
  clearGlass: () => void;
  clearGlassAt?: (idx: 0 | 1) => void;
  updateSave: (mutator: (prev: SaveData) => SaveData) => void;
  unlockBadge: (id: string) => void;
  showToast: (msg: string, ms?: number) => void;
  setScreen: React.Dispatch<React.SetStateAction<ScreenMode>>;
  onDishIntroduced?: (dishId: DishId) => void;
  isEndlessRef?: React.MutableRefObject<boolean>;
  isMonsoonRef?: React.MutableRefObject<boolean>;
}

const MAX_STREET_QUEUE = 3;

function prefersReducedMotion(saveReduced?: boolean): boolean {
  if (saveReduced) return true;
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useCustomers({
  saveRef,
  nextUidRef,
  boards,
  glassRef,
  glassesRef,
  clearBoardSlot,
  clearGlass,
  clearGlassAt,
  updateSave,
  unlockBadge,
  showToast,
  setScreen,
  onDishIntroduced,
  isEndlessRef,
  isMonsoonRef,
}: UseCustomersOptions) {
  const [customers, setCustomers] = useState<ActiveCustomer[]>([]);
  const [streetQueue, setStreetQueue] = useState<QueuedCustomer[]>([]);
  const [spawnedToday, setSpawnedToday] = useState(0);
  const [servedToday, setServedToday] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreakToday, setBestStreakToday] = useState(0);
  const [perfectToday, setPerfectToday] = useState(0);
  const [grossSales, setGrossSales] = useState(0);
  const [craftTips, setCraftTips] = useState(0);
  const [streakBonusTotal, setStreakBonusTotal] = useState(0);
  const [wasteCost, setWasteCost] = useState(0);
  const [itemsSold, setItemsSold] = useState<Record<string, number>>({});
  const [comboBonusTotal, setComboBonusTotal] = useState(0);
  const [specialBonusTotal, setSpecialBonusTotal] = useState(0);
  const [deliveryBonusTotal, setDeliveryBonusTotal] = useState(0);
  const [rushTipsTotal, setRushTipsTotal] = useState(0);
  const [festivalBonusTotal, setFestivalBonusTotal] = useState(0);
  const [freshCutBonusTotal, setFreshCutBonusTotal] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [shiftStats, setShiftStats] = useState<DayShiftStats | null>(null);
  const [bellRinging, setBellRinging] = useState(false);
  const [flyingCoins, setFlyingCoins] = useState<FlyingCoin[]>([]);
  const [dishFlights, setDishFlights] = useState<ServedDishFlight[]>([]);
  const [hudCoinsPopping, setHudCoinsPopping] = useState(false);
  const [serveCoinFloats, setServeCoinFloats] = useState<ServeCoinFloat[]>([]);
  const [counterCoins, setCounterCoins] = useState<CounterCoinPile[]>([]);
  const [quickCombo, setQuickCombo] = useState(0);
  const [bestQuickComboToday, setBestQuickComboToday] = useState(0);
  const [feverMeter, setFeverMeter] = useState(0);
  const [feverRemainingMs, setFeverRemainingMs] = useState(0);
  const [feverCountToday, setFeverCountToday] = useState(0);

  const customersRef = useRef(customers);
  customersRef.current = customers;
  const counterCoinsRef = useRef(counterCoins);
  counterCoinsRef.current = counterCoins;
  const coinAutoTimersRef = useRef<Map<number, number>>(new Map());
  const streetQueueRef = useRef(streetQueue);
  streetQueueRef.current = streetQueue;
  const spawnedRef = useRef(spawnedToday);
  spawnedRef.current = spawnedToday;
  const servedRef = useRef(servedToday);
  servedRef.current = servedToday;
  const missedRef = useRef(missedCount);
  missedRef.current = missedCount;
  const grossSalesRef = useRef(grossSales);
  grossSalesRef.current = grossSales;
  const craftTipsRef = useRef(craftTips);
  craftTipsRef.current = craftTips;
  const streakBonusRef = useRef(streakBonusTotal);
  streakBonusRef.current = streakBonusTotal;
  const perfectTodayRef = useRef(perfectToday);
  perfectTodayRef.current = perfectToday;
  const bestStreakTodayRef = useRef(bestStreakToday);
  bestStreakTodayRef.current = bestStreakToday;
  const wasteCostRef = useRef(wasteCost);
  wasteCostRef.current = wasteCost;
  const itemsSoldRef = useRef(itemsSold);
  itemsSoldRef.current = itemsSold;
  const comboBonusRef = useRef(comboBonusTotal);
  comboBonusRef.current = comboBonusTotal;
  const specialBonusRef = useRef(specialBonusTotal);
  specialBonusRef.current = specialBonusTotal;
  const deliveryBonusRef = useRef(deliveryBonusTotal);
  deliveryBonusRef.current = deliveryBonusTotal;
  const rushTipsRef = useRef(rushTipsTotal);
  rushTipsRef.current = rushTipsTotal;
  const festivalBonusRef = useRef(festivalBonusTotal);
  festivalBonusRef.current = festivalBonusTotal;
  const freshCutBonusRef = useRef(freshCutBonusTotal);
  freshCutBonusRef.current = freshCutBonusTotal;
  const quickComboRef = useRef(quickCombo);
  quickComboRef.current = quickCombo;
  const bestQuickComboRef = useRef(bestQuickComboToday);
  bestQuickComboRef.current = bestQuickComboToday;
  const feverMeterRef = useRef(feverMeter);
  feverMeterRef.current = feverMeter;
  const feverRemainingRef = useRef(feverRemainingMs);
  feverRemainingRef.current = feverRemainingMs;
  const feverCountRef = useRef(feverCountToday);
  feverCountRef.current = feverCountToday;

  const ticketCounterRef = useRef(1);
  const spawnCooldownRef = useRef(700);
  const lastCharIdRef = useRef<string | null>(null);
  const bestDishMomentRef = useRef<{ score: number; label: string }>({ score: 0, label: '' });
  const pendingShiftFinishRef = useRef<PendingShiftFinish | null>(null);
  const shiftFinishedRef = useRef(false);

  const pickDistinctRegular = useCallback(
    (excludeIds: Set<string>, preferredDish?: DishId): RegularCharacter => {
      let candidates = REGULARS.filter(
        (r) => !excludeIds.has(r.id) && r.id !== lastCharIdRef.current
      );
      if (candidates.length === 0) candidates = REGULARS.filter((r) => !excludeIds.has(r.id));
      if (candidates.length === 0) candidates = REGULARS;

      const district = getDistrictForLevel(saveRef.current.day);
      const districtFans = candidates.filter((r) => district.regularIds.includes(r.id));
      const matchingFans = preferredDish
        ? candidates.filter((r) => r.favDish === preferredDish)
        : [];
      const pool =
        matchingFans.length > 0 && Math.random() < 0.72
          ? matchingFans
          : districtFans.length > 0 && Math.random() < 0.62
          ? districtFans
          : candidates;
      const chosen = pool[Math.floor(Math.random() * pool.length)] || REGULARS[0];
      lastCharIdRef.current = chosen.id;
      return chosen;
    },
    [saveRef]
  );

  const buildInitialQueue = useCallback(
    (day: number, alreadySpawned: number): QueuedCustomer[] => {
      const target = getOrdersForDay(day);
      const remaining = Math.max(0, target - alreadySpawned);
      const count = Math.min(MAX_STREET_QUEUE, remaining);
      const isCozy = saveRef.current.mode === 'cozy';
      const exclude = new Set<string>();
      const queue: QueuedCustomer[] = [];
      for (let i = 0; i < count; i++) {
        const idx = alreadySpawned + i;
        let preferredDish: DishId | undefined;
        if (day === 1) {
          if (isCozy) {
            preferredDish = idx % 2 === 0 ? 'coffee' : 'num_pang';
          } else {
            if (idx === 0) preferredDish = 'coffee';
            else if (idx === 1) preferredDish = 'lime_tea';
            else if (idx === 2) preferredDish = 'num_pang';
          }
        } else if (day === 2) {
          if (idx === 0) preferredDish = 'num_banh_chok';
          else if (!isCozy && idx === 1) preferredDish = 'mango_rice';
        } else if (idx === 0) {
          if (day === 3) preferredDish = 'bai_sach_chrouk';
          else if (day === 4) preferredDish = 'num_pang_special';
        }
        const reg = pickDistinctRegular(exclude, preferredDish);
        exclude.add(reg.id);
        queue.push({
          uid: nextUidRef.current++,
          charId: reg.id,
          slotIndex: i,
          prevSlotIndex: i,
          stepProgress: 1,
          isJoining: false,
        });
      }
      return queue;
    },
    [nextUidRef, pickDistinctRegular, saveRef]
  );

  const resetShiftCustomers = useCallback(() => {
    const day = saveRef.current.day;
    ticketCounterRef.current = 1;
    spawnCooldownRef.current = 700;
    bestDishMomentRef.current = { score: 0, label: '' };
    pendingShiftFinishRef.current = null;
    shiftFinishedRef.current = false;
    spawnedRef.current = 0;
    servedRef.current = 0;
    missedRef.current = 0;
    wasteCostRef.current = 0;
    itemsSoldRef.current = {};
    comboBonusRef.current = 0;
    specialBonusRef.current = 0;
    deliveryBonusRef.current = 0;
    rushTipsRef.current = 0;
    festivalBonusRef.current = 0;
    freshCutBonusRef.current = 0;
    customersRef.current = [];
    const initialQueue = buildInitialQueue(day, 0);
    streetQueueRef.current = initialQueue;
    setCustomers([]);
    setStreetQueue(initialQueue);
    setSpawnedToday(0);
    setServedToday(0);
    setMissedCount(0);
    setStreak(0);
    setBestStreakToday(0);
    setPerfectToday(0);
    setGrossSales(0);
    setCraftTips(0);
    setStreakBonusTotal(0);
    setWasteCost(0);
    setItemsSold({});
    setComboBonusTotal(0);
    setSpecialBonusTotal(0);
    setDeliveryBonusTotal(0);
    setRushTipsTotal(0);
    setFestivalBonusTotal(0);
    setFreshCutBonusTotal(0);
    setShiftStats(null);
    setServeCoinFloats([]);
    setFlyingCoins([]);
    setDishFlights([]);
    setHudCoinsPopping(false);
    coinAutoTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    coinAutoTimersRef.current.clear();
    counterCoinsRef.current = [];
    setCounterCoins([]);
    quickComboRef.current = 0;
    bestQuickComboRef.current = 0;
    feverMeterRef.current = 0;
    feverRemainingRef.current = 0;
    feverCountRef.current = 0;
    setQuickCombo(0);
    setBestQuickComboToday(0);
    setFeverMeter(0);
    setFeverRemainingMs(0);
    setFeverCountToday(0);
    soundEngine.setFeverMode(false);
  }, [buildInitialQueue, saveRef]);

  const restoreShiftCustomers = useCallback(
    (shift: ActiveShiftSave) => {
      ticketCounterRef.current = shift.servedToday + 1;
      spawnCooldownRef.current = 700;
      bestDishMomentRef.current = {
        score: shift.bestDishScore,
        label: shift.bestDishLabel,
      };
      pendingShiftFinishRef.current = null;
      shiftFinishedRef.current = false;
      const restoredMissed = shift.missedCount || 0;
      spawnedRef.current = shift.servedToday + restoredMissed;
      servedRef.current = shift.servedToday;
      missedRef.current = restoredMissed;
      wasteCostRef.current = shift.wasteCost;
      const restoredSold = shift.itemsSold ? { ...shift.itemsSold } : {};
      const restoredCombo = shift.comboBonusTotal || 0;
      const restoredSpecial = shift.specialBonusTotal || 0;
      const restoredDelivery = shift.deliveryBonusTotal || 0;
      const restoredRush = shift.rushTipsTotal || 0;
      const restoredFestival = shift.festivalBonusTotal || 0;
      const restoredFreshCut = shift.freshCutBonusTotal || 0;
      itemsSoldRef.current = restoredSold;
      comboBonusRef.current = restoredCombo;
      specialBonusRef.current = restoredSpecial;
      deliveryBonusRef.current = restoredDelivery;
      rushTipsRef.current = restoredRush;
      festivalBonusRef.current = restoredFestival;
      freshCutBonusRef.current = restoredFreshCut;
      customersRef.current = [];
      const initialQueue = buildInitialQueue(shift.day, shift.servedToday + restoredMissed);
      streetQueueRef.current = initialQueue;
      setCustomers([]);
      setStreetQueue(initialQueue);
      setSpawnedToday(shift.servedToday + restoredMissed);
      setServedToday(shift.servedToday);
      setMissedCount(restoredMissed);
      setStreak(shift.streak);
      setBestStreakToday(shift.bestStreakToday);
      setPerfectToday(shift.perfectToday);
      setGrossSales(shift.grossSales);
      setCraftTips(shift.craftTips);
      setStreakBonusTotal(shift.streakBonusTotal);
      setWasteCost(shift.wasteCost);
      setItemsSold(restoredSold);
      setComboBonusTotal(restoredCombo);
      setSpecialBonusTotal(restoredSpecial);
      setDeliveryBonusTotal(restoredDelivery);
      setRushTipsTotal(restoredRush);
      setFestivalBonusTotal(restoredFestival);
      setFreshCutBonusTotal(restoredFreshCut);
      setShiftStats(null);
      setServeCoinFloats([]);
      setFlyingCoins([]);
      setDishFlights([]);
      setHudCoinsPopping(false);
      coinAutoTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      coinAutoTimersRef.current.clear();
      counterCoinsRef.current = [];
      setCounterCoins([]);
      quickComboRef.current = 0;
      bestQuickComboRef.current = 0;
      feverMeterRef.current = 0;
      feverRemainingRef.current = 0;
      feverCountRef.current = 0;
      setQuickCombo(0);
      setBestQuickComboToday(0);
      setFeverMeter(0);
      setFeverRemainingMs(0);
      setFeverCountToday(0);
      soundEngine.setFeverMode(false);
    },
    [buildInitialQueue]
  );

  // Trigger Dish Intro modal cleanly once a walking-in customer stops at the counter and orders
  useEffect(() => {
    if (!onDishIntroduced) return;
    for (const c of customers) {
      if (c.status !== 'waiting') continue;
      const unserved = getUnservedOrderItems(c.order);
      const unseen = unserved.find((item) => !saveRef.current.introSeenDishes?.[item.dishId]);
      if (unseen) {
        onDishIntroduced(unseen.dishId);
        return;
      }
    }
  }, [customers, onDishIntroduced, saveRef]);

  const recordWaste = useCallback(
    (amount: number) => {
      if (saveRef.current.mode === 'cozy') return;
      const nextWaste = wasteCostRef.current + amount;
      wasteCostRef.current = nextWaste;
      setWasteCost(nextWaste);
      updateSave((prev) => {
        const cur =
          prev.activeShift && prev.activeShift.day === prev.day
            ? prev.activeShift
            : {
                day: prev.day,
                servedToday: servedRef.current,
                grossSales,
                craftTips,
                streakBonusTotal,
                wasteCost: 0,
                streak,
                bestStreakToday,
                perfectToday,
                bestDishScore: bestDishMomentRef.current.score,
                bestDishLabel: bestDishMomentRef.current.label,
                itemsSold: itemsSoldRef.current,
                comboBonusTotal: comboBonusRef.current,
                specialBonusTotal: specialBonusRef.current,
                deliveryBonusTotal: deliveryBonusRef.current,
                rushTipsTotal: rushTipsRef.current,
                festivalBonusTotal: festivalBonusRef.current,
                freshCutBonusTotal: freshCutBonusRef.current,
              };
        return {
          ...prev,
          activeShift: {
            ...cur,
            wasteCost: nextWaste,
          },
        };
      });
    },
    [bestStreakToday, craftTips, grossSales, perfectToday, saveRef, streak, streakBonusTotal, updateSave]
  );

  const spawnCustomer = useCallback(
    (seatIndex: 0 | 1 | 2 | 3, forceDish?: DishId) => {
      // Never allow two customers to overlap in the same seat (even while walking in/out)
      if (customersRef.current.some((c) => c.seatIndex === seatIndex)) return;

      const day = saveRef.current.day;
      const endless = Boolean(isEndlessRef?.current);
      const targetOrders = getOrdersForDay(day);
      if (!endless && spawnedRef.current >= targetOrders) return;

      const mode = saveRef.current.mode;
      const isCozy = mode === 'cozy';
      const unlocked = getUnlockedDishes(day, mode, saveRef.current.upgrades);
      const reduced = prefersReducedMotion(saveRef.current.reducedMotion);

      // Gentle Day 1 scripted orders (Cozy: alternating Coffee & Num Pang only; Chef: Coffee, Lime Tea, Num Pang)
      let chosenForce = forceDish && unlocked.includes(forceDish) ? forceDish : undefined;
      if (!chosenForce && day === 1) {
        const idx = spawnedRef.current;
        if (isCozy) {
          chosenForce = idx % 2 === 0 ? 'coffee' : 'num_pang';
        } else {
          if (idx === 0) chosenForce = 'coffee';
          else if (idx === 1) chosenForce = 'lime_tea';
          else if (idx === 2) chosenForce = 'num_pang';
        }
      }

      // First customer on Day 2/3/4 showcases the newly unlocked dish!
      if (!chosenForce) {
        if (day === 2) {
          if (spawnedRef.current === 0 && unlocked.includes('num_banh_chok')) {
            chosenForce = 'num_banh_chok';
          } else if (!isCozy && spawnedRef.current === 1 && unlocked.includes('mango_rice')) {
            chosenForce = 'mango_rice';
          }
        } else if (spawnedRef.current === 0) {
          if (day === 3 && unlocked.includes('bai_sach_chrouk')) chosenForce = 'bai_sach_chrouk';
          if (day === 4 && unlocked.includes('num_pang_special')) chosenForce = 'num_pang_special';
        }
      }

      // Pop the front regular from the street queue so the person waiting in line steps forward!
      const currentQueue = streetQueueRef.current;
      let char: RegularCharacter;
      let nextQueue: QueuedCustomer[];

      if (currentQueue.length > 0) {
        const [front, ...rest] = currentQueue;
        char = REGULARS.find((r) => r.id === front.charId) || REGULARS[0];

        // Remaining queued customers step forward one spot
        nextQueue = rest.map((q, newIdx) => ({
          ...q,
          prevSlotIndex: q.slotIndex,
          slotIndex: newIdx,
          stepProgress: reduced ? 1 : 0,
          isJoining: false,
        }));
      } else {
        const seatedIds = new Set(customersRef.current.map((c) => c.charId));
        char = pickDistinctRegular(seatedIds, chosenForce);
        nextQueue = [];
      }

      const nextSpawnedCount = spawnedRef.current + 1;

      // If more orders remain after the people currently in queue, a new regular joins the back!
      const totalCommitted = nextSpawnedCount + nextQueue.length;
      if (totalCommitted < targetOrders && nextQueue.length < MAX_STREET_QUEUE) {
        const busyIds = new Set<string>([
          char.id,
          ...customersRef.current.map((c) => c.charId),
          ...nextQueue.map((q) => q.charId),
        ]);
        const newcomer = pickDistinctRegular(busyIds);
        nextQueue.push({
          uid: nextUidRef.current++,
          charId: newcomer.id,
          slotIndex: nextQueue.length,
          prevSlotIndex: nextQueue.length + 1,
          stepProgress: reduced ? 1 : 0,
          isJoining: true,
        });
      }

      streetQueueRef.current = nextQueue;
      setStreetQueue(nextQueue);

      const isFestivalDay = isKhmerNewYearDay(day);
      let dishId: DishId;
      if (chosenForce) {
        dishId = chosenForce;
      } else if (isFestivalDay && Math.random() < 0.72) {
        const festPool = FESTIVAL_DISH_POOL.filter((d) => unlocked.includes(d));
        dishId =
          festPool.length > 0
            ? festPool[Math.floor(Math.random() * festPool.length)]
            : unlocked[Math.floor(Math.random() * unlocked.length)];
      } else if (unlocked.includes(char.favDish) && Math.random() < 0.6) {
        dishId = char.favDish;
      } else {
        dishId = unlocked[Math.floor(Math.random() * unlocked.length)];
      }

      const isUsual = dishId === char.favDish;
      const modifiers: OrderModifier[] = [];
      if (day >= 2) {
        const allowed = DISH_SPECS[dishId].allowedMods;
        const skipMods: OrderModifier[] = (['no_chili', 'no_pickles', 'no_herbs'] as OrderModifier[]).filter((m) =>
          allowed.includes(m)
        );
        // Regulars keep consistent favorite tastes whenever they order their usual dish
        if (isUsual && char.favMod && allowed.includes(char.favMod)) {
          modifiers.push(char.favMod);
        } else if (skipMods.length > 0) {
          // Most customers want everything (~60% all, ~28% skip 1, ~12% skip 2)
          const roll = Math.random();
          if (roll >= 0.6) {
            const skipCount = roll >= 0.88 && skipMods.length >= 2 ? 2 : 1;
            const pool = [...skipMods];
            for (let k = 0; k < skipCount && pool.length > 0; k++) {
              const pickIdx = Math.floor(Math.random() * pool.length);
              modifiers.push(pool.splice(pickIdx, 1)[0]);
            }
          } else if ((!isCozy || day >= 4) && Math.random() < 0.28) {
            const extras = allowed.filter(
              (m) =>
                !skipMods.includes(m) &&
                (day === 2
                  ? m === 'no_ice' ||
                    m === 'light_sweet' ||
                    m === 'extra_lime' ||
                    m === 'extra_veg' ||
                    m === 'extra_gravy'
                  : true)
            );
            if (extras.length > 0) {
              modifiers.push(extras[Math.floor(Math.random() * extras.length)]);
            }
          }
        } else if ((!isCozy || day >= 4) && allowed.length > 0) {
          const gentle = allowed.filter((m) =>
            day === 2
              ? m === 'no_chili' ||
                m === 'no_ice' ||
                m === 'light_sweet' ||
                m === 'extra_lime' ||
                m === 'extra_veg' ||
                m === 'extra_gravy'
              : true
          );
          if (gentle.length > 0 && Math.random() < (day === 2 ? 0.35 : 0.5)) {
            modifiers.push(gentle[Math.floor(Math.random() * gentle.length)]);
          }
        }
      }

      const orderZeroIdx = spawnedRef.current;
      const isRushHour = isOrderInRushHour(day, orderZeroIdx, mode);
      const dailySpecial = getDailySpecial(day, mode);

      // Pair 1 food + 1 drink into 2-item combo orders (Day 4+ in Cozy mode, Day 2+ in Chef mode)
      let secondaryItem: SecondaryOrderItem | undefined;
      const comboEligible =
        !forceDish &&
        (!isCozy || day >= 4) &&
        ((day === 2 && orderZeroIdx >= 2) || (day >= 3 && orderZeroIdx >= 1));
      const comboChance = day === 2 ? 0.32 : day === 3 ? 0.38 : 0.44;
      if (comboEligible && Math.random() < comboChance) {
        if (isDrinkDish(dishId)) {
          const foodPool = unlocked.filter((d) => !isDrinkDish(d));
          const pairedFood = foodPool[Math.floor(Math.random() * foodPool.length)];
          if (pairedFood) {
            const pairMods: OrderModifier[] = [];
            if (day >= 3 && Math.random() < 0.35) {
              const gentleFood = DISH_SPECS[pairedFood].allowedMods.filter(
                (m) =>
                  m === 'no_chili' ||
                  m === 'extra_pickles' ||
                  m === 'extra_veg' ||
                  m === 'extra_gravy' ||
                  m === 'extra_mango'
              );
              if (gentleFood.length > 0) {
                pairMods.push(gentleFood[Math.floor(Math.random() * gentleFood.length)]);
              }
            }
            secondaryItem = {
              dishId: pairedFood,
              modifiers: pairMods,
              preferToasted: pairedFood === 'num_pang' || pairedFood === 'num_pang_special',
              served: false,
            };
          }
        } else {
          const drinkPool = unlocked.filter((d) => isDrinkDish(d));
          const pairedDrink = drinkPool[Math.floor(Math.random() * drinkPool.length)];
          if (pairedDrink) {
            const pairMods: OrderModifier[] = [];
            if (day >= 3 && Math.random() < 0.35) {
              const gentleDrink = DISH_SPECS[pairedDrink].allowedMods.filter(
                (m) => m === 'no_ice' || m === 'light_sweet' || m === 'extra_lime'
              );
              if (gentleDrink.length > 0) {
                pairMods.push(gentleDrink[Math.floor(Math.random() * gentleDrink.length)]);
              }
            }
            secondaryItem = {
              dishId: pairedDrink,
              modifiers: pairMods,
              preferToasted: false,
              served: false,
            };
          }
        }
      }

      // Tuk-Tuk delivery pickup orders start on Day 4 (food or food+drink combos)
      const hasFoodInOrder = !isDrinkDish(dishId) || Boolean(secondaryItem && !isDrinkDish(secondaryItem.dishId));
      const isDelivery =
        day >= 4 && orderZeroIdx >= 1 && hasFoodInOrder && Math.random() < 0.28;

      const isSpecialOrder =
        dishId === dailySpecial || secondaryItem?.dishId === dailySpecial;
      const isFestivalOrder = isFestivalDay;
      const isVlogger =
        !isCozy &&
        (endless ? orderZeroIdx >= 1 && Math.random() < 0.24 : day >= 2 && orderZeroIdx >= 1 && Math.random() < 0.18);

      const visits = saveRef.current.visits[char.id] || 0;
      const friendLevel = getFriendshipLevel(visits).level;
      const decorMult = getDecorBonus(saveRef.current.upgrades);
      const hasExtraPatience = Boolean(saveRef.current.extraPatienceDays?.[String(day)]);
      const basePatience =
        getBasePatienceMs(day, saveRef.current.mode, hasExtraPatience) +
        (secondaryItem ? 10000 : 0) +
        (isDelivery ? 6000 : 0) +
        (friendLevel >= 2 ? 4000 : 0);
      const patienceMs = Math.round(basePatience * decorMult);
      const isReturning = visits >= 2;
      const arrivalSeed = Math.floor(Math.random() * 100);
      const dialogue = isReturning
        ? char.returningLines[arrivalSeed % char.returningLines.length]
        : char.greetLines[arrivalSeed % char.greetLines.length];
      const custUid = nextUidRef.current++;

      const walkDir: 'left' | 'right' =
        seatIndex === 0 ? 'left' : seatIndex >= 2 ? 'right' : custUid % 2 === 0 ? 'right' : 'left';

      const newCust: ActiveCustomer = {
        uid: custUid,
        seatIndex,
        charId: char.id,
        order: {
          dishId,
          modifiers,
          preferToasted: dishId === 'num_pang' || dishId === 'num_pang_special',
          ticketNumber: ticketCounterRef.current++,
          isUsual,
          primaryServed: false,
          secondaryItem,
          isDelivery,
          isSpecialOrder,
          isRushHour,
          isFestivalOrder,
          isVlogger,
        },
        elapsedMs: 0,
        patienceMs,
        status: reduced ? 'waiting' : 'walking_in',
        walkProgress: reduced ? 1 : 0,
        walkDir,
        serveElapsedMs: 0,
        greetRemainingMs: reduced ? 3400 : 0,
        dialogue,
        arrivalSeed,
        isReturning,
        greetUntil: reduced ? performance.now() + 3400 : 0,
        visits,
      };

      spawnedRef.current = nextSpawnedCount;
      customersRef.current = [...customersRef.current, newCust];
      setCustomers(customersRef.current);
      setSpawnedToday(nextSpawnedCount);
    },
    [nextUidRef, pickDistinctRegular, saveRef]
  );

  const finishShift = useCallback(
    (
      finalServed: number,
      finalGross: number,
      finalTips: number,
      finalStreakBonus: number,
      finalWaste: number,
      finalPerfect: number,
      finalBestStreak: number,
      finalItemsSold?: Record<string, number>,
      finalComboBonus = 0,
      finalSpecialBonus = 0,
      finalDeliveryBonus = 0,
      finalFestivalBonus = 0,
      finalFreshCutBonus = 0
    ) => {
      if (shiftFinishedRef.current) return;
      shiftFinishedRef.current = true;
      pendingShiftFinishRef.current = null;
      coinAutoTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      coinAutoTimersRef.current.clear();
      counterCoinsRef.current = [];
      setCounterCoins([]);
      feverRemainingRef.current = 0;
      setFeverRemainingMs(0);
      soundEngine.setFeverMode(false);
      soundEngine.setGrillSizzleIntensity(0);
      soundEngine.playDayEnd();
      const completedDay = saveRef.current.day;
      const mode = saveRef.current.mode;
      const isCozy = mode === 'cozy';
      const endless = Boolean(isEndlessRef?.current);
      const monsoon = Boolean(isMonsoonRef?.current) || (!endless && isMonsoonLevel(completedDay));
      const dailyReward = isCozy && !endless ? COZY_DAILY_REWARD : 0;
      const isFestivalDay = !endless && isKhmerNewYearDay(completedDay);
      const { ordersTarget: target, oneStarCoins, twoStarCoins, threeStarCoins } =
        getDayStarTargets(completedDay);
      const finalMissed = missedRef.current;
      const netProfit = Math.max(
        0,
        finalGross +
          finalTips +
          finalStreakBonus +
          finalComboBonus +
          finalSpecialBonus +
          finalDeliveryBonus +
          finalFestivalBonus +
          finalFreshCutBonus +
          dailyReward -
          finalWaste
      );
      const minServedToPass = Math.max(1, Math.ceil(target * 0.6));
      const canFail = !endless && !isCozy && completedDay >= 4;
      const passed = endless ? true : !canFail || (netProfit >= oneStarCoins && finalServed >= minServedToPass);
      const stars: 0 | 1 | 2 | 3 = endless
        ? 3
        : !passed
        ? 0
        : netProfit >= threeStarCoins
        ? 3
        : netProfit >= twoStarCoins
        ? 2
        : 1;
      const isNewBest = endless
        ? netProfit > (saveRef.current.bestEndlessCoins || 0)
        : passed && netProfit > saveRef.current.bestDayProfit;
      const ui = getUi(saveRef.current.language);
      const headline = endless
        ? 'Night Shift Complete!'
        : !passed
        ? ui.soCloseHeadline
        : stars === 3
        ? 'Peak Phnom Penh street craft!'
        : stars === 2
        ? 'Warm, steady evening service.'
        : 'Coals lit — great shift!';

      const soldMap = finalItemsSold || itemsSoldRef.current;
      let itemsSoldTotal = 0;
      let bestSellerDishId: DishId | undefined;
      let bestSellerCount = 0;
      for (const [key, count] of Object.entries(soldMap)) {
        if (count <= 0) continue;
        itemsSoldTotal += count;
        if (count > bestSellerCount && key in DISH_SPECS) {
          bestSellerCount = count;
          bestSellerDishId = key as DishId;
        }
      }
      if (itemsSoldTotal < finalServed) {
        itemsSoldTotal = finalServed;
      }

      let bestMoment = 'Every guest enjoyed warm hospitality';
      if (finalBestStreak >= 3) {
        bestMoment = `${finalBestStreak}× golden craft streak in a row`;
      } else if (bestDishMomentRef.current.label) {
        bestMoment = bestDishMomentRef.current.label;
      } else if (finalWaste === 0) {
        bestMoment = 'Zero food wasted all evening';
      }

      const levelSpec = getLevelSpec(completedDay);
      const nextUnlockText = passed
        ? getNextLevelUnlockPreview(completedDay, mode, saveRef.current.language) ||
          getNextDayUnlockNote(completedDay, mode)
        : '';

      setShiftStats({
        completedDay,
        districtId: levelSpec.districtId,
        ordersTarget: target,
        servedCount: finalServed,
        missedCount: finalMissed,
        grossSales: finalGross,
        craftTips: finalTips,
        streakBonus: finalStreakBonus,
        wasteCost: finalWaste,
        netProfit,
        perfectCount: finalPerfect,
        bestStreak: finalBestStreak,
        quickComboBest: bestQuickComboRef.current,
        feverCount: feverCountRef.current,
        stars,
        passed,
        oneStarGoal: oneStarCoins,
        isNewBest,
        unlockNote: nextUnlockText,
        headline,
        bestMoment,
        itemsSoldTotal,
        bestSellerDishId,
        bestSellerCount,
        comboBonus: finalComboBonus,
        specialBonus: finalSpecialBonus,
        deliveryBonus: finalDeliveryBonus,
        festivalBonus: finalFestivalBonus,
        freshCutBonus: finalFreshCutBonus,
        dailyReward,
        isFestivalDay,
        isMonsoonDay: monsoon,
        isEndless: endless,
      });

      const dayKey = String(completedDay);
      updateSave((prev) => {
        if (endless) {
          return {
            ...prev,
            coins: prev.coins,
            bestEndlessCoins: Math.max(prev.bestEndlessCoins || 0, netProfit),
            bestEndlessStreak: Math.max(prev.bestEndlessStreak || 0, finalBestStreak),
            bestQuickCombo: Math.max(prev.bestQuickCombo || 0, bestQuickComboRef.current),
            activeShift: null,
          };
        }
        const prevFails = prev.failedAttempts || {};
        const nextFails = passed
          ? { ...prevFails, [dayKey]: 0 }
          : { ...prevFails, [dayKey]: (prevFails[dayKey] || 0) + 1 };
        const prevStars = prev.levelStars || {};
        const existingStar = prevStars[dayKey] || 0;
        const nextStars =
          passed && stars >= 1
            ? {
                ...prevStars,
                [dayKey]: Math.max(existingStar, stars) as 1 | 2 | 3,
              }
            : prevStars;
        const prevUnlocked = Math.min(MAP_TOTAL_LEVELS, Math.max(prev.unlockedLevel || 1, prev.day));
        const nextUnlocked = passed
          ? Math.min(MAP_TOTAL_LEVELS, Math.max(prevUnlocked, completedDay + 1))
          : prevUnlocked;
        return {
          ...prev,
          coins: prev.coins + dailyReward,
          day: passed ? Math.min(MAP_TOTAL_LEVELS, completedDay + 1) : completedDay,
          unlockedLevel: nextUnlocked,
          levelStars: nextStars,
          bestQuickCombo: Math.max(prev.bestQuickCombo || 0, bestQuickComboRef.current),
          bestDayProfit: Math.max(prev.bestDayProfit, netProfit),
          failedAttempts: nextFails,
          activeShift: null,
        };
      });

      if (!endless && passed && stars === 3) {
        unlockBadge('three_star_shift');
      }
      setScreen('dayend');
    },
    [saveRef, setScreen, unlockBadge, updateSave]
  );

  const launchCoinsToHud = useCallback(
    (originX: number, originY: number, count: number) => {
      if (prefersReducedMotion(saveRef.current.reducedMotion)) return;
      const hudRect = document.querySelector('.hud-coins')?.getBoundingClientRect();
      const targetX = hudRect ? hudRect.left + hudRect.width * 0.5 : window.innerWidth - 130;
      const targetY = hudRect ? hudRect.top + hudRect.height * 0.5 : 24;
      const coinCount = Math.min(6, Math.max(2, Math.round(count / 4)));
      const batch: FlyingCoin[] = Array.from({ length: coinCount }, (_, i) => {
        const spreadX = (i - (coinCount - 1) / 2) * 14;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 6;
        const sx = originX + spreadX;
        const sy = originY + spreadY;
        return {
          id: nextUidRef.current++,
          fromX: sx,
          fromY: sy,
          dx: targetX - sx,
          dy: targetY - sy,
          delayMs: i * 65,
        };
      });
      setFlyingCoins((prev) => [...prev, ...batch]);
      window.setTimeout(() => {
        setHudCoinsPopping(true);
        window.setTimeout(() => setHudCoinsPopping(false), 360);
      }, 540);
      window.setTimeout(() => {
        const ids = new Set(batch.map((c) => c.id));
        setFlyingCoins((prev) => prev.filter((c) => !ids.has(c.id)));
      }, 1050);
    },
    [nextUidRef]
  );

  const launchServeCoinFloat = useCallback(
    (
      originX: number,
      originY: number,
      amount: number,
      tags?: ServeFloatTag[]
    ) => {
      if (amount <= 0) return;
      const safeX = Math.max(76, Math.min(window.innerWidth - 76, originX));
      const safeY = Math.max(76, Math.min(window.innerHeight - 66, originY));
      const id = nextUidRef.current++;
      setServeCoinFloats((prev) => [
        ...prev,
        { id, amount, x: safeX, y: safeY, tags },
      ]);
      window.setTimeout(() => {
        setServeCoinFloats((prev) => prev.filter((f) => f.id !== id));
      }, 960);
    },
    [nextUidRef]
  );

  // Clean up any pending counter-coin auto-collect timers and fever audio on unmount
  useEffect(() => {
    const timers = coinAutoTimersRef.current;
    return () => {
      timers.forEach((tid) => window.clearTimeout(tid));
      timers.clear();
      soundEngine.setFeverMode(false);
    };
  }, []);

  const collectCounterCoin = useCallback(
    (pileId: number, clickX?: number, clickY?: number) => {
      const existing = counterCoinsRef.current.find((c) => c.id === pileId);
      if (!existing) return;

      const timer = coinAutoTimersRef.current.get(pileId);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        coinAutoTimersRef.current.delete(pileId);
      }

      const nextList = counterCoinsRef.current.filter((c) => c.id !== pileId);
      counterCoinsRef.current = nextList;
      setCounterCoins(nextList);

      let originX = clickX;
      let originY = clickY;
      if (originX === undefined || originY === undefined) {
        const el = document.querySelector(`[data-coin-pile="${pileId}"]`);
        const rect = el?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          originX = rect.left + rect.width * 0.5;
          originY = rect.top + rect.height * 0.4;
        } else {
          originX = window.innerWidth * (0.2 + existing.seatIndex * 0.22);
          originY = window.innerHeight * 0.42;
        }
      }

      soundEngine.playCoinReward('A', 0);
      launchCoinsToHud(originX, originY, existing.amount);
    },
    [launchCoinsToHud]
  );

  const spawnCounterCoinPile = useCallback(
    (seatIndex: 0 | 1 | 2 | 3, amount: number) => {
      if (amount <= 0) return;
      const id = nextUidRef.current++;
      const pile: CounterCoinPile = {
        id,
        seatIndex,
        amount,
        createdAt: performance.now(),
      };
      const nextList = [...counterCoinsRef.current, pile];
      counterCoinsRef.current = nextList;
      setCounterCoins(nextList);

      const tid = window.setTimeout(() => {
        coinAutoTimersRef.current.delete(id);
        collectCounterCoin(id);
      }, 2000);
      coinAutoTimersRef.current.set(id, tid);
    },
    [collectCounterCoin, nextUidRef]
  );

  /** Called by useGameLoop the exact simulation tick when the sliding dish arrives at a customer */
  const handleServeDeliveryImpact = useCallback(
    (cust: ActiveCustomer) => {
      soundEngine.playCustomerReaction(true);
      soundEngine.playCoinReward(cust.pendingGrade || 'A', cust.pendingStreak || 0);
      if (
        cust.pendingCoinOriginX !== undefined &&
        cust.pendingCoinOriginY !== undefined &&
        cust.pendingCoinCount !== undefined
      ) {
        launchServeCoinFloat(
          cust.pendingCoinOriginX,
          cust.pendingCoinOriginY,
          cust.pendingCoinCount,
          cust.pendingFloatTags
        );
        spawnCounterCoinPile(cust.seatIndex, cust.pendingCoinCount);
      }
    },
    [launchServeCoinFloat, spawnCounterCoinPile]
  );

  /** Called by useGameLoop when patience runs out on Day 4+ Street Rush */
  const handleCustomerPatienceExpired = useCallback(
    (cust: ActiveCustomer) => {
      const nextMissed = missedRef.current + 1;
      missedRef.current = nextMissed;
      setMissedCount(nextMissed);
      setStreak(0);
      quickComboRef.current = 0;
      setQuickCombo(0);
      const reg = REGULARS.find((r) => r.id === cust.charId);
      const ui = getUi(saveRef.current.language);
      showToast(ui.guestLeftToast(reg?.name || 'Guest'), 2600);

      updateSave((prev) =>
        prev.activeShift
          ? {
              ...prev,
              activeShift: {
                ...prev.activeShift,
                streak: 0,
                missedCount: nextMissed,
              },
            }
          : prev
      );

      const endless = Boolean(isEndlessRef?.current);
      const targetOrders = getOrdersForDay(saveRef.current.day);
      if (endless ? nextMissed >= 3 : servedRef.current + nextMissed >= targetOrders) {
        pendingShiftFinishRef.current = {
          served: servedRef.current,
          gross: grossSalesRef.current,
          tips: craftTipsRef.current,
          streakBonus: streakBonusRef.current,
          perfect: perfectTodayRef.current,
          bestStreak: bestStreakTodayRef.current,
          itemsSold: itemsSoldRef.current,
          comboBonus: comboBonusRef.current,
          specialBonus: specialBonusRef.current,
          deliveryBonus: deliveryBonusRef.current,
          festivalBonus: festivalBonusRef.current,
          freshCutBonus: freshCutBonusRef.current,
        };
      }
    },
    [saveRef, showToast, updateSave]
  );

  /** Called by useGameLoop once a walking-out customer exits off the street edge */
  const handleCustomerWalkedOut = useCallback(
    (remainingCount: number) => {
      spawnCooldownRef.current = Math.min(spawnCooldownRef.current, 320);
      const pending = pendingShiftFinishRef.current;
      if (pending && remainingCount === 0) {
        finishShift(
          pending.served,
          pending.gross,
          pending.tips,
          pending.streakBonus,
          wasteCostRef.current,
          pending.perfect,
          pending.bestStreak,
          pending.itemsSold,
          pending.comboBonus,
          pending.specialBonus,
          pending.deliveryBonus,
          pending.festivalBonus,
          pending.freshCutBonus
        );
      }
    },
    [finishShift]
  );

  const executeServe = useCallback(
    (
      customerUid: number,
      source: { kind: 'board'; idx: number } | { kind: 'drink'; idx?: 0 | 1 }
    ) => {
      const cust = customersRef.current.find((c) => c.uid === customerUid && c.status === 'waiting');
      if (!cust) return;

      const unserved = getUnservedOrderItems(cust.order);
      if (unserved.length === 0) return;

      const pickedGlassIdx: 0 | 1 | undefined = source.kind === 'drink' ? source.idx : undefined;
      const servedGlass =
        source.kind === 'drink'
          ? pickedGlassIdx !== undefined && glassesRef?.current[pickedGlassIdx]
            ? glassesRef.current[pickedGlassIdx]
            : glassRef.current
          : glassRef.current;

      // Match the unserved item (primary or secondary) corresponding to the served station
      const matchingItem =
        source.kind === 'board'
          ? unserved.find((it) => boardMatchesDish(boards[source.idx], it.dishId)) ||
            unserved.find((it) => !isDrinkDish(it.dishId)) ||
            unserved[0]
          : unserved.find((it) => it.dishId === inferDrinkFromGlass(servedGlass)) ||
            unserved.find((it) => isDrinkDish(it.dishId)) ||
            unserved[0];

      const targetDishId = matchingItem.dishId;
      const targetMods = matchingItem.modifiers;

      // Authoritative main-ingredient validation: never serve an incomplete dish
      if (source.kind === 'board') {
        const board = boards[source.idx];
        const validateDish = boardMatchesDish(board, targetDishId)
          ? targetDishId
          : inferDishFromBoard(board) || targetDishId;
        const missing = getMissingBoardMainIngredients(board, validateDish);
        if (missing.length > 0) {
          showToast(
            `Can't serve ${DISH_SPECS[validateDish].shortName} — missing ${formatMissingItems(missing)}!`,
            2600
          );
          return;
        }
      } else {
        const targetDrink: 'coffee' | 'lime_tea' | 'sugarcane' | undefined = isDrinkDish(
          targetDishId
        )
          ? (targetDishId as 'coffee' | 'lime_tea' | 'sugarcane')
          : undefined;
        const missing = getMissingDrinkMainIngredients(servedGlass, targetDrink);
        if (missing.length > 0) {
          const label = targetDrink ? DISH_SPECS[targetDrink].shortName : 'drink';
          showToast(
            `Can't serve ${label} — missing ${formatMissingItems(missing)}!`,
            2600
          );
          return;
        }
      }

      const isComboOrder = Boolean(cust.order.secondaryItem);
      const isFinishingOrder = unserved.length === 1;
      const isFinishingCombo = isComboOrder && isFinishingOrder;
      const dailySpecial = getDailySpecial(saveRef.current.day, saveRef.current.mode);
      const isSpecialItem = targetDishId === dailySpecial;
      const includeDeliveryFee = Boolean(cust.order.isDelivery && isFinishingOrder);

      const evalResult =
        source.kind === 'board'
          ? evaluateServedFood(boards[source.idx], cust, saveRef.current.upgrades, streak, {
              mode: saveRef.current.mode,
              targetDishId,
              targetModifiers: targetMods,
              isSpecialItem,
              isFinishingCombo,
              includeDeliveryFee,
              orderCompleted: isFinishingOrder,
              dishServes: saveRef.current.dishServes,
            })
          : evaluateServedDrink(servedGlass, cust, saveRef.current.upgrades, streak, {
              mode: saveRef.current.mode,
              targetDishId,
              targetModifiers: targetMods,
              isSpecialItem,
              isFinishingCombo,
              includeDeliveryFee,
              orderCompleted: isFinishingOrder,
              dishServes: saveRef.current.dishServes,
            });

      const isPositive = evalResult.grade === 'S' || evalResult.grade === 'A';
      const isQuickServe =
        cust.patienceMs > 0 ? cust.elapsedMs / cust.patienceMs <= 0.52 : true;
      const feverWasActive = feverRemainingRef.current > 0;
      let nextQuickCombo = quickComboRef.current;
      let triggeredFever = false;
      if (isQuickServe) {
        nextQuickCombo = quickComboRef.current + 1;
        quickComboRef.current = nextQuickCombo;
        setQuickCombo(nextQuickCombo);
        if (nextQuickCombo > bestQuickComboRef.current) {
          bestQuickComboRef.current = nextQuickCombo;
          setBestQuickComboToday(nextQuickCombo);
        }
        soundEngine.playQuickServeChime(nextQuickCombo);
        if (!feverWasActive) {
          const nextMeter = Math.min(100, feverMeterRef.current + 25);
          if (nextMeter >= 100) {
            triggeredFever = true;
            feverMeterRef.current = 0;
            feverRemainingRef.current = 15000;
            feverCountRef.current += 1;
            setFeverMeter(0);
            setFeverRemainingMs(15000);
            setFeverCountToday(feverCountRef.current);
            soundEngine.setFeverMode(true);
            soundEngine.playFeverStart();
            showToast(getUi(saveRef.current.language).feverBanner, 2800);
          } else {
            feverMeterRef.current = nextMeter;
            setFeverMeter(nextMeter);
          }
        }
      } else {
        quickComboRef.current = 0;
        setQuickCombo(0);
      }

      const isVloggerHit =
        Boolean(cust.order.isVlogger) &&
        (cust.patienceMs > 0 ? cust.elapsedMs / cust.patienceMs < 0.5 : true);
      if (isVloggerHit && !feverWasActive) {
        const vMeter = Math.min(100, feverMeterRef.current + 50);
        if (vMeter >= 100) {
          triggeredFever = true;
          feverMeterRef.current = 0;
          feverRemainingRef.current = 15000;
          feverCountRef.current += 1;
          setFeverMeter(0);
          setFeverRemainingMs(15000);
          setFeverCountToday(feverCountRef.current);
          soundEngine.setFeverMode(true);
          soundEngine.playFeverStart();
          showToast(getUi(saveRef.current.language).feverBanner, 2800);
        } else {
          feverMeterRef.current = vMeter;
          setFeverMeter(vMeter);
        }
      }

      const feverActiveNow = feverWasActive || triggeredFever;
      const monsoonNow =
        Boolean(isMonsoonRef?.current) || (!isEndlessRef?.current && isMonsoonLevel(saveRef.current.day));
      const monsoonTipBonus =
        monsoonNow && evalResult.tipPay > 0 ? Math.max(1, Math.round(evalResult.tipPay * 0.4)) : 0;
      const tipJarMult = getTipJarMultiplier(saveRef.current.upgrades);
      const rawFeverBonus = feverActiveNow ? evalResult.totalCoins : 0;
      const feverBonusCoins = feverActiveNow ? Math.round(rawFeverBonus * tipJarMult) : 0;
      const vloggerBonusCoins = isVloggerHit ? evalResult.totalCoins : 0;
      const quickJarBonus =
        nextQuickCombo >= 2 && tipJarMult > 1
          ? Math.max(1, Math.round(nextQuickCombo * 2 * (tipJarMult - 1)))
          : 0;
      const extraJarTotal = feverBonusCoins + quickJarBonus + vloggerBonusCoins + monsoonTipBonus;
      const effectiveTotalCoins = evalResult.totalCoins + extraJarTotal;

      const char = REGULARS.find((r) => r.id === cust.charId) || REGULARS[0];
      const reactionSeed = Math.floor(Math.random() * 100);
      const reactionLine = char.praiseLines[reactionSeed % char.praiseLines.length];

      if (evalResult.totalPct >= bestDishMomentRef.current.score) {
        const momentTag =
          evalResult.grade === 'S'
            ? 'Perfect!'
            : evalResult.grade === 'A'
            ? 'Great!'
            : 'Tasty!';
        bestDishMomentRef.current = {
          score: evalResult.totalPct,
          label: `${momentTag} ${DISH_SPECS[targetDishId].shortName} for ${char.name} (+${effectiveTotalCoins}¢)`,
        };
      }

      const reducedMotion = prefersReducedMotion(saveRef.current.reducedMotion);

      const srcEl =
        source.kind === 'board'
          ? document.getElementById(`obj-board-${source.idx}`) ||
            document.querySelector('.plate-board-workspace')
          : document.querySelector('.plate-coaster-stage');
      const srcRect = srcEl?.getBoundingClientRect();
      const fromX = srcRect ? srcRect.left + srcRect.width * 0.5 : window.innerWidth * 0.5;
      const fromY = srcRect ? srcRect.top + srcRect.height * 0.5 : window.innerHeight * 0.72;

      const seatEl = document.querySelector(`[data-drop-customer="${customerUid}"]`);
      const portraitEl = seatEl?.querySelector('.customer-portrait-wrap') as HTMLElement | null;
      const portraitRect = portraitEl?.getBoundingClientRect();
      const portraitVisible = Boolean(
        portraitRect && portraitRect.width > 12 && portraitRect.height > 12
      );
      const destRect = portraitVisible ? portraitRect : seatEl?.getBoundingClientRect();
      const fallbackSeatX =
        window.innerWidth *
        (cust.seatIndex === 0
          ? 0.2
          : cust.seatIndex === 1
          ? 0.45
          : cust.seatIndex === 2
          ? 0.7
          : 0.85);
      const toX = destRect ? destRect.left + destRect.width * 0.5 : fallbackSeatX;
      const toY = destRect ? destRect.top + destRect.height * 0.62 : window.innerHeight * 0.28;
      const floatX = portraitVisible && destRect
        ? destRect.left + destRect.width * 0.5
        : destRect
        ? Math.min(window.innerWidth - 96, destRect.right + 28)
        : fallbackSeatX;
      const floatY = portraitVisible && destRect
        ? destRect.top + destRect.height * 0.26
        : destRect
        ? destRect.top + destRect.height * 0.5
        : window.innerHeight * 0.24;

      soundEngine.playServiceBell();
      setBellRinging(true);
      window.setTimeout(() => setBellRinging(false), 380);

      const previewNextStreak = isPositive ? streak + 1 : 0;
      const floatTags: ServeFloatTag[] = [];
      if (feverActiveNow) {
        floatTags.push({ label: 'FEVER 2×!', tone: 'gold' });
      }
      if (nextQuickCombo >= 2) {
        floatTags.push({ label: `QUICK ${nextQuickCombo}×`, tone: 'combo' });
      } else if (previewNextStreak >= 2) {
        floatTags.push({ label: `${previewNextStreak}× COMBO!`, tone: 'combo' });
      }
      if ((evalResult.comboBonus || 0) > 0) {
        floatTags.push({ label: `SET +${evalResult.comboBonus}¢`, tone: 'gold' });
      }
      if ((evalResult.freshCutBonus || 0) > 0) {
        floatTags.push({ label: `FRESH +${evalResult.freshCutBonus}¢`, tone: 'fresh' });
      }
      if (isVloggerHit) {
        floatTags.push({ label: getUi(saveRef.current.language).vloggerBonusTag, tone: 'gold' });
      }
      if (monsoonTipBonus > 0) {
        floatTags.push({ label: `+${monsoonTipBonus}¢`, tone: 'fresh' });
      }
      if ((evalResult.specialBonus || 0) > 0) {
        floatTags.push({ label: `SPECIAL +${evalResult.specialBonus}¢`, tone: 'special' });
      }

      if (reducedMotion || !isFinishingOrder) {
        soundEngine.playCustomerReaction(true);
        soundEngine.playCoinReward(evalResult.grade, previewNextStreak);
        launchServeCoinFloat(floatX, floatY, effectiveTotalCoins, floatTags);
        spawnCounterCoinPile(cust.seatIndex, effectiveTotalCoins);
      }

      if (!reducedMotion) {
        const flightId = nextUidRef.current++;
        setDishFlights((prev) => [
          ...prev,
          {
            id: flightId,
            dishId: targetDishId,
            fromX,
            fromY,
            dx: toX - fromX,
            dy: toY - fromY,
          },
        ]);
        window.setTimeout(() => {
          setDishFlights((prev) => prev.filter((f) => f.id !== flightId));
        }, 380);
      }

      unlockBadge('first_service');
      if (evalResult.grade === 'S' && targetDishId === 'bai_sach_chrouk') unlockBadge('bai_master');
      if (evalResult.grade === 'S' && targetDishId === 'lime_tea') unlockBadge('citrus_brewer');
      if (evalResult.grade === 'S' && targetDishId === 'num_pang_special') unlockBadge('royal_artisan');
      const toppedDishIds: DishId[] = [
        'num_pang',
        'num_pang_special',
        'bai_sach_chrouk',
        'num_banh_chok',
        'mango_rice',
      ];
      if (toppedDishIds.includes(targetDishId)) {
        const currentServes = saveRef.current.dishServes || {};
        const nextToppedTotal =
          toppedDishIds.reduce((sum, id) => sum + (currentServes[id] || 0), 0) + 1;
        if (nextToppedTotal >= 25) unlockBadge('prep_master');
      }

      if (source.kind === 'board') {
        const servedBoard = boards[source.idx];
        if (servedBoard.porkSlices.some((p) => p.appearance === 'golden')) {
          unlockBadge('golden_sear');
        }
        clearBoardSlot(source.idx);
      } else {
        const milk = servedGlass.milkPct;
        const isTea = targetDishId === 'lime_tea';
        const wantLight = targetMods.includes('light_sweet');
        const hitRatio =
          targetDishId === 'sugarcane'
            ? false
            : isTea
            ? wantLight
              ? milk >= 10 && milk <= 18
              : milk >= 18 && milk <= 32
            : wantLight
            ? milk >= 10 && milk <= 20
            : milk >= 22 && milk <= 36;
        if (hitRatio) unlockBadge('sweet_ratio');
        if (pickedGlassIdx !== undefined && clearGlassAt) {
          clearGlassAt(pickedGlassIdx);
        } else {
          clearGlass();
        }
      }

      const nextStreak = isPositive ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestStreakToday, nextStreak);
      const nextPerfect = perfectToday + (evalResult.grade === 'S' ? 1 : 0);
      const nextServed = servedToday + (isFinishingOrder ? 1 : 0);
      const freshCutAmt = evalResult.freshCutBonus || 0;
      const nextGross = grossSales + evalResult.basePay;
      const nextTips = craftTips + Math.max(0, evalResult.tipPay - freshCutAmt) + extraJarTotal;
      const nextStreakBonus = streakBonusTotal + evalResult.streakBonus;
      const nextComboBonus = comboBonusRef.current + (evalResult.comboBonus || 0);
      const nextSpecialBonus = specialBonusRef.current + (evalResult.specialBonus || 0);
      const nextDeliveryBonus = deliveryBonusRef.current + (evalResult.deliveryBonus || 0);
      const nextFestivalBonus = festivalBonusRef.current + (evalResult.festivalBonus || 0);
      const nextFreshCutBonus = freshCutBonusRef.current + freshCutAmt;
      const nextRushTips =
        rushTipsRef.current + (cust.order.isRushHour && evalResult.tipPay > 0 ? Math.max(1, Math.round(evalResult.tipPay / 3)) : 0);
      const nextItemsSold = {
        ...itemsSoldRef.current,
        [targetDishId]: (itemsSoldRef.current[targetDishId] || 0) + 1,
      };
      const currentWaste = wasteCostRef.current;

      servedRef.current = nextServed;
      grossSalesRef.current = nextGross;
      craftTipsRef.current = nextTips;
      streakBonusRef.current = nextStreakBonus;
      perfectTodayRef.current = nextPerfect;
      bestStreakTodayRef.current = nextBestStreak;
      itemsSoldRef.current = nextItemsSold;
      comboBonusRef.current = nextComboBonus;
      specialBonusRef.current = nextSpecialBonus;
      deliveryBonusRef.current = nextDeliveryBonus;
      rushTipsRef.current = nextRushTips;
      festivalBonusRef.current = nextFestivalBonus;
      freshCutBonusRef.current = nextFreshCutBonus;

      setStreak(nextStreak);
      setBestStreakToday(nextBestStreak);
      setPerfectToday(nextPerfect);
      setServedToday(nextServed);
      setGrossSales(nextGross);
      setCraftTips(nextTips);
      setStreakBonusTotal(nextStreakBonus);
      setItemsSold(nextItemsSold);
      setComboBonusTotal(nextComboBonus);
      setSpecialBonusTotal(nextSpecialBonus);
      setDeliveryBonusTotal(nextDeliveryBonus);
      setRushTipsTotal(nextRushTips);
      setFestivalBonusTotal(nextFestivalBonus);
      setFreshCutBonusTotal(nextFreshCutBonus);

      if (nextStreak >= 5) unlockBadge('streak_five');

      // Atomically persist coins AND active shift progress so refreshing can never replay paid orders
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + effectiveTotalCoins,
        totalServed: prev.totalServed + (isFinishingOrder ? 1 : 0),
        perfectDishes: prev.perfectDishes + (evalResult.grade === 'S' ? 1 : 0),
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        bestQuickCombo: Math.max(prev.bestQuickCombo || 0, nextQuickCombo),
        dishServes: {
          ...(prev.dishServes || {}),
          [targetDishId]: ((prev.dishServes || {})[targetDishId] || 0) + 1,
        },
        visits: isFinishingOrder
          ? { ...prev.visits, [cust.charId]: (prev.visits[cust.charId] || 0) + 1 }
          : prev.visits,
        seenDishes: { ...prev.seenDishes, [targetDishId]: true },
        activeShift: {
          day: prev.day,
          servedToday: nextServed,
          grossSales: nextGross,
          craftTips: nextTips,
          streakBonusTotal: nextStreakBonus,
          wasteCost: currentWaste,
          streak: nextStreak,
          bestStreakToday: nextBestStreak,
          perfectToday: nextPerfect,
          bestDishScore: bestDishMomentRef.current.score,
          bestDishLabel: bestDishMomentRef.current.label,
          itemsSold: nextItemsSold,
          comboBonusTotal: nextComboBonus,
          specialBonusTotal: nextSpecialBonus,
          deliveryBonusTotal: nextDeliveryBonus,
          rushTipsTotal: nextRushTips,
          festivalBonusTotal: nextFestivalBonus,
          freshCutBonusTotal: nextFreshCutBonus,
          missedCount: missedRef.current,
        },
      }));

      // Serve result popup removed — floating +coins badge appears near the customer instead.

      if (!isFinishingOrder) {
        // First item of a 2-item combo served: mark it done and keep customer waiting for the paired item
        showToast(
          `${DISH_SPECS[targetDishId].shortName} ready — finish the paired item for +5¢ Set Bonus!`,
          2800
        );
        setCustomers((prev) =>
          prev.map((c) => {
            if (c.uid !== customerUid) return c;
            const nextOrder =
              matchingItem.slot === 'primary'
                ? { ...c.order, primaryServed: true }
                : {
                    ...c.order,
                    secondaryItem: c.order.secondaryItem
                      ? { ...c.order.secondaryItem, served: true }
                      : undefined,
                  };
            return {
              ...c,
              order: nextOrder,
              elapsedMs: Math.max(0, c.elapsedMs - 14000),
            };
          })
        );
        return;
      }

      // Schedule day-end receipt once this final customer finishes turning & walking out
      const targetOrders = getOrdersForDay(saveRef.current.day);
      if (!isEndlessRef?.current && nextServed + missedRef.current >= targetOrders) {
        pendingShiftFinishRef.current = {
          served: nextServed,
          gross: nextGross,
          tips: nextTips,
          streakBonus: nextStreakBonus,
          perfect: nextPerfect,
          bestStreak: nextBestStreak,
          itemsSold: nextItemsSold,
          comboBonus: nextComboBonus,
          specialBonus: nextSpecialBonus,
          deliveryBonus: nextDeliveryBonus,
          festivalBonus: nextFestivalBonus,
          freshCutBonus: nextFreshCutBonus,
        };
      }

      setCustomers((prev) =>
        prev.map((c) => {
          if (c.uid !== customerUid) return c;
          const nextOrder =
            matchingItem.slot === 'primary'
              ? { ...c.order, primaryServed: true }
              : {
                  ...c.order,
                  secondaryItem: c.order.secondaryItem
                    ? { ...c.order.secondaryItem, served: true }
                    : undefined,
                };
          return {
            ...c,
            order: nextOrder,
            status: 'serving',
            serveElapsedMs: 0,
            greetRemainingMs: 0,
            greetUntil: 0,
            lastGrade: evalResult,
            reactionLine,
            reactionKind: 'praise',
            reactionSeed,
            servedDishId: targetDishId,
            receivedDishVisible: reducedMotion,
            pendingCoinCount: effectiveTotalCoins,
            pendingCoinOriginX: floatX,
            pendingCoinOriginY: floatY,
            pendingReactionPositive: true,
            pendingGrade: evalResult.grade,
            pendingStreak: streak,
            pendingFloatTags: floatTags,
          };
        })
      );
    },
    [
      bestStreakToday,
      boards,
      clearBoardSlot,
      clearGlass,
      clearGlassAt,
      craftTips,
      glassRef,
      glassesRef,
      grossSales,
      launchServeCoinFloat,
      nextUidRef,
      perfectToday,
      saveRef,
      servedToday,
      showToast,
      spawnCounterCoinPile,
      streak,
      streakBonusTotal,
      unlockBadge,
      updateSave,
    ]
  );

  const serveLongestWaitingMatch = useCallback(
    (source: { kind: 'board'; idx: number } | { kind: 'drink'; idx?: 0 | 1 }): boolean => {
      const waiting = customersRef.current
        .filter((c) => c.status === 'waiting')
        .sort((a, b) => b.elapsedMs - a.elapsedMs);
      if (waiting.length === 0) return false;

      if (source.kind === 'board') {
        const board = boards[source.idx];
        if (!board || !board.base) return false;
        // Prefer exact 100%-complete match who waited longest
        const exactComplete = waiting.find((c) =>
          getUnservedOrderItems(c.order).some(
            (it) =>
              boardMatchesDish(board, it.dishId) &&
              evaluateSingleItemReadiness(
                it.dishId,
                it.modifiers,
                [board],
                glassRef.current,
                { board, idx: source.idx },
                saveRef.current.mode
              ).isComplete
          )
        );
        if (exactComplete) {
          executeServe(exactComplete.uid, source);
          return true;
        }
        // Fallback: longest-waiting matching dish with main ingredients done
        if (canServeBoard(board)) {
          const anyMatch = waiting.find((c) =>
            getUnservedOrderItems(c.order).some((it) => boardMatchesDish(board, it.dishId))
          );
          if (anyMatch) {
            executeServe(anyMatch.uid, source);
            return true;
          }
        }
        return false;
      }

      const glass =
        source.idx !== undefined && glassesRef?.current[source.idx]
          ? glassesRef.current[source.idx]
          : glassRef.current;
      if (!glass.hasGlass) return false;
      const drinkKind = inferDrinkFromGlass(glass);
      const exactComplete = waiting.find((c) =>
        getUnservedOrderItems(c.order).some(
          (it) =>
            it.dishId === drinkKind &&
            evaluateSingleItemReadiness(
              it.dishId,
              it.modifiers,
              boards,
              glass,
              undefined,
              saveRef.current.mode
            ).isComplete
        )
      );
      if (exactComplete) {
        executeServe(exactComplete.uid, source);
        return true;
      }
      if (canServeDrink(glass, drinkKind)) {
        const anyMatch = waiting.find((c) =>
          getUnservedOrderItems(c.order).some((it) => it.dishId === drinkKind)
        );
        if (anyMatch) {
          executeServe(anyMatch.uid, source);
          return true;
        }
      }
      return false;
    },
    [boards, executeServe, glassRef, glassesRef, saveRef]
  );

  const handleQuickServeBoard = useCallback(
    (boardIdx: number) => {
      if (serveLongestWaitingMatch({ kind: 'board', idx: boardIdx })) return;
      const board = boards[boardIdx];
      const inferred = inferDishFromBoard(board);
      const waiting = customersRef.current
        .filter((c) => c.status === 'waiting')
        .sort((a, b) => b.elapsedMs - a.elapsedMs);
      const matching = waiting.find((c) =>
        getUnservedOrderItems(c.order).some((it) => boardMatchesDish(board, it.dishId))
      );

      const matchedItem = matching
        ? getUnservedOrderItems(matching.order).find((it) => boardMatchesDish(board, it.dishId))
        : undefined;
      const targetDish = matchedItem?.dishId || inferred;
      if (!targetDish) {
        showToast('Start building a dish on the cutting board first.');
        return;
      }

      const missing = getMissingBoardMainIngredients(board, targetDish);
      if (missing.length > 0) {
        showToast(
          `Can't serve ${DISH_SPECS[targetDish].shortName} — missing ${formatMissingItems(missing)}!`,
          2600
        );
        return;
      }

      const target =
        matching ||
        waiting.find((c) => getUnservedOrderItems(c.order).some((it) => !isDrinkDish(it.dishId)));
      if (!target) {
        showToast('No waiting customer wants this dish right now.');
        return;
      }
      executeServe(target.uid, { kind: 'board', idx: boardIdx });
    },
    [boards, executeServe, serveLongestWaitingMatch, showToast]
  );

  const handleQuickServeDrink = useCallback(
    (slotIdx?: 0 | 1) => {
      if (serveLongestWaitingMatch({ kind: 'drink', idx: slotIdx })) return;
      const glass =
        slotIdx !== undefined && glassesRef?.current[slotIdx]
          ? glassesRef.current[slotIdx]
          : glassRef.current;
      const waiting = customersRef.current
        .filter((c) => c.status === 'waiting')
        .sort((a, b) => b.elapsedMs - a.elapsedMs);
      const drinkKind = inferDrinkFromGlass(glass);
      const matching =
        waiting.find((c) =>
          getUnservedOrderItems(c.order).some((it) => it.dishId === drinkKind)
        ) ||
        waiting.find((c) => getUnservedOrderItems(c.order).some((it) => isDrinkDish(it.dishId)));

      const matchedItem = matching
        ? getUnservedOrderItems(matching.order).find((it) => isDrinkDish(it.dishId))
        : undefined;
      const targetDrink: 'coffee' | 'lime_tea' | 'sugarcane' | undefined = matchedItem
        ? (matchedItem.dishId as 'coffee' | 'lime_tea' | 'sugarcane')
        : drinkKind || undefined;

      const missing = getMissingDrinkMainIngredients(glass, targetDrink);
      if (missing.length > 0) {
        const label = targetDrink ? DISH_SPECS[targetDrink].shortName : 'drink';
        showToast(`Can't serve ${label} — missing ${formatMissingItems(missing)}!`, 2600);
        return;
      }

      if (!matching) {
        showToast('No waiting customer ordered a drink right now.');
        return;
      }
      executeServe(matching.uid, { kind: 'drink', idx: slotIdx });
    },
    [executeServe, glassRef, glassesRef, serveLongestWaitingMatch, showToast]
  );

  const handleServeCustomerClick = useCallback(
    (customerUid: number) => {
      const cust = customersRef.current.find((c) => c.uid === customerUid && c.status === 'waiting');
      if (!cust) return;
      const allGlasses: Array<{ idx: 0 | 1; g: DrinkGlassState }> = glassesRef?.current
        ? glassesRef.current.map((g, i) => ({ idx: i as 0 | 1, g }))
        : [{ idx: 0 as 0 | 1, g: glassRef.current }];
      const unserved = getUnservedOrderItems(cust.order);
      if (unserved.length === 0) return;

      // 1) Prefer any unserved item that is 100% COMPLETE first
      for (const item of unserved) {
        if (isDrinkDish(item.dishId)) {
          const hit = allGlasses.find(
            ({ g }) =>
              g.hasGlass &&
              evaluateSingleItemReadiness(
                item.dishId,
                item.modifiers,
                boards,
                g,
                undefined,
                saveRef.current.mode
              ).isComplete
          );
          if (hit) {
            executeServe(customerUid, { kind: 'drink', idx: hit.idx });
            return;
          }
          continue;
        }
        const check = evaluateSingleItemReadiness(
          item.dishId,
          item.modifiers,
          boards,
          glassRef.current,
          undefined,
          saveRef.current.mode
        );
        if (!check.isComplete) continue;
        const boardIdx =
          check.matchedBoardIdx ??
          boards.findIndex((b) => boardMatchesDish(b, item.dishId) && canServeBoard(b));
        if (boardIdx !== -1) {
          executeServe(customerUid, { kind: 'board', idx: boardIdx });
          return;
        }
      }

      // 2) Otherwise allow serving any unserved item whose core main ingredients are ready
      for (const item of unserved) {
        if (isDrinkDish(item.dishId)) {
          const readyGlass = allGlasses.find(
            ({ g }) =>
              getMissingDrinkMainIngredients(
                g,
                item.dishId as 'coffee' | 'lime_tea' | 'sugarcane'
              ).length === 0
          );
          if (readyGlass) {
            executeServe(customerUid, { kind: 'drink', idx: readyGlass.idx });
            return;
          }
        } else {
          const readyIdx = boards.findIndex(
            (b) => boardMatchesDish(b, item.dishId) && canServeBoard(b)
          );
          if (readyIdx !== -1) {
            executeServe(customerUid, { kind: 'board', idx: readyIdx });
            return;
          }
        }
      }

      // 3) Nothing ready yet — name what is missing on the first unserved item
      const first = unserved[0];
      if (isDrinkDish(first.dishId)) {
        const missing = getMissingDrinkMainIngredients(
          glassRef.current,
          first.dishId as 'coffee' | 'lime_tea' | 'sugarcane'
        );
        showToast(
          `Can't serve ${DISH_SPECS[first.dishId].shortName} — missing ${formatMissingItems(missing)}!`,
          2600
        );
        return;
      }
      const started = boards.find((b) => boardMatchesDish(b, first.dishId));
      const missing = getMissingBoardMainIngredients(started, first.dishId);
      showToast(
        `Can't serve ${DISH_SPECS[first.dishId].shortName} — missing ${formatMissingItems(missing)}!`,
        2600
      );
    },
    [boards, executeServe, glassRef, glassesRef, saveRef, showToast]
  );

  const handleRingBell = useCallback(() => {
    soundEngine.playServiceBell();
    setBellRinging(true);
    window.setTimeout(() => setBellRinging(false), 380);

    const glassList = glassesRef?.current ?? [glassRef.current];
    const waiting = customers.filter((c) => c.status === 'waiting');

    // Only auto-serve via bell when at least one unserved item on a ticket is 100% complete
    const completeCust = waiting.find((c) =>
      glassList.some(
        (g) => evaluateOrderReadiness(c.order, boards, g, undefined, saveRef.current.mode).isComplete
      )
    );
    if (completeCust) {
      handleServeCustomerClick(completeCust.uid);
      return;
    }

    // Otherwise tell the chef exactly what's still missing on an in-progress dish
    const activeGlass = glassList.find((g) => g.hasGlass) || glassRef.current;
    for (const c of waiting) {
      const unserved = getUnservedOrderItems(c.order);
      for (const item of unserved) {
        const readiness = evaluateSingleItemReadiness(
          item.dishId,
          item.modifiers,
          boards,
          activeGlass,
          undefined,
          saveRef.current.mode
        );
        if (isDrinkDish(item.dishId) && activeGlass.hasGlass && readiness.missingItems.length > 0) {
          showToast(
            `${DISH_SPECS[item.dishId].shortName} not done yet — missing ${formatMissingItems(readiness.missingItems)}`,
            2600
          );
          return;
        }
        const startedBoard = boards.find((b) => boardMatchesDish(b, item.dishId));
        if (startedBoard && readiness.missingItems.length > 0) {
          showToast(
            `${DISH_SPECS[item.dishId].shortName} not done yet — missing ${formatMissingItems(readiness.missingItems)}`,
            2600
          );
          return;
        }
      }
    }
  }, [boards, customers, glassRef, glassesRef, handleServeCustomerClick, saveRef, showToast]);

  const shiftNetProfit = Math.max(
    0,
    grossSales +
      craftTips +
      streakBonusTotal +
      comboBonusTotal +
      specialBonusTotal +
      deliveryBonusTotal +
      festivalBonusTotal +
      freshCutBonusTotal -
      wasteCost
  );

  const isRushHourActive =
    !(saveRef.current.mode === 'cozy' && saveRef.current.day < 4) &&
    (customers.some((c) => c.status !== 'walking_out' && c.order.isRushHour) ||
      (spawnedToday > 0 && isOrderInRushHour(saveRef.current.day, spawnedToday, saveRef.current.mode)));

  return {
    customers,
    setCustomers,
    customersRef,
    streetQueue,
    setStreetQueue,
    streetQueueRef,
    spawnedToday,
    spawnedRef,
    servedToday,
    servedRef,
    streak,
    wasteCost,
    shiftNetProfit,
    isRushHourActive,
    quickCombo,
    bestQuickComboToday,
    feverMeter,
    feverRemainingMs,
    feverRemainingRef,
    setFeverRemainingMs,
    isFeverActive: feverRemainingMs > 0,
    feverCountToday,
    itemsSold,
    comboBonusTotal,
    specialBonusTotal,
    deliveryBonusTotal,
    rushTipsTotal,
    festivalBonusTotal,
    freshCutBonusTotal,
    recordWaste,
    shiftStats,
    bellRinging,
    flyingCoins,
    dishFlights,
    hudCoinsPopping,
    serveCoinFloats,
    counterCoins,
    collectCounterCoin,
    spawnCooldownRef,
    resetShiftCustomers,
    restoreShiftCustomers,
    finishShift,
    endEndlessShift: () => {
      finishShift(
        servedRef.current,
        grossSalesRef.current,
        craftTipsRef.current,
        streakBonusRef.current,
        wasteCostRef.current,
        perfectTodayRef.current,
        bestStreakTodayRef.current,
        itemsSoldRef.current,
        comboBonusRef.current,
        specialBonusRef.current,
        deliveryBonusRef.current,
        festivalBonusRef.current,
        freshCutBonusRef.current
      );
    },
    spawnCustomer,
    handleServeDeliveryImpact,
    handleCustomerPatienceExpired,
    handleCustomerWalkedOut,
    executeServe,
    handleQuickServeBoard,
    handleQuickServeDrink,
    serveLongestWaitingMatch,
    handleServeCustomerClick,
    handleRingBell,
  };
}
