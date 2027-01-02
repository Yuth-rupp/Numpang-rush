import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  MILK_TARGET_LIGHT,
  MILK_TARGET_REGULAR,
  SYRUP_TARGET_LIGHT,
  SYRUP_TARGET_REGULAR,
  getBrewerSpecs,
  getCoasterCount,
} from '../data/culinaryCatalog';
import { getUi } from '../data/i18n';
import { getUnservedOrderItems } from '../engine/craftEvaluator';
import type {
  ActiveCustomer,
  BrewerState,
  DrinkGlassState,
  FoodBoardState,
  GameMode,
  LanguageCode,
  SteamerState,
} from '../types/game';

/** Below this warmth (0–100), leftover brewed shots or steamed rice count as cold and can be refreshed after a confirm tap. */
export const APPLIANCE_COLD_WARMTH = 65;
const REBREW_CONFIRM_MS = 4500;
const DRINK_TAP_GUARD_MS = 240;

export function createEmptyGlass(): DrinkGlassState {
  return {
    hasGlass: false,
    milkPct: 0,
    isPouringMilk: false,
    hasIce: false,
    drinkBase: null,
    espressoShots: 0,
    limeSqueezes: 0,
    stirPct: 0,
    espressoWarmth: 100,
    lastActionAt: 0,
  };
}

interface UseDrinksOptions {
  language: LanguageCode;
  mode?: GameMode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  boards: FoodBoardState[];
  setBoards: React.Dispatch<React.SetStateAction<FoodBoardState[]>>;
  setActiveBoardIndex: React.Dispatch<React.SetStateAction<number>>;
  chargeWaste: (reason: string) => void;
  showToast: (msg: string, ms?: number) => void;
  onSoftShake?: (targetId?: string) => void;
}

export function useDrinks({
  language,
  mode = 'chef',
  upgrades,
  customers,
  boards,
  setBoards,
  setActiveBoardIndex,
  chargeWaste,
  showToast,
  onSoftShake,
}: UseDrinksOptions) {
  const [brewer, setBrewer] = useState<BrewerState>(() => {
    const spec = getBrewerSpecs(upgrades);
    return {
      status: 'idle',
      elapsed: 0,
      duration: spec.durationMs,
      shotsRemaining: 0,
      maxShots: spec.maxShots,
      warmth: 100,
    };
  });
  const [glasses, setGlasses] = useState<DrinkGlassState[]>(() => [
    createEmptyGlass(),
    createEmptyGlass(),
  ]);
  const [activeGlassIndex, setActiveGlassIndex] = useState<0 | 1>(0);
  const [steamer, setSteamer] = useState<SteamerState>({
    status: 'idle',
    elapsed: 0,
    duration: 1800,
    portionsRemaining: 0,
    maxPortions: 3,
    warmth: 100,
  });
  const [perfectPourAt, setPerfectPourAt] = useState(0);
  const [kettleConfirmArmed, setKettleConfirmArmed] = useState(false);
  const [steamerConfirmArmed, setSteamerConfirmArmed] = useState(false);

  const pourTickRef = useRef(0);
  const coasterCount = getCoasterCount(upgrades);
  const safeActiveIdx: 0 | 1 = coasterCount === 2 ? activeGlassIndex : 0;
  const glass = glasses[safeActiveIdx];
  const glassesRef = useRef(glasses);
  glassesRef.current = glasses;
  const activeGlassIdxRef = useRef<0 | 1>(safeActiveIdx);
  activeGlassIdxRef.current = safeActiveIdx;
  const glassRef = useRef(glass);
  glassRef.current = glass;

  const setGlassAt = useCallback(
    (idx: 0 | 1, action: React.SetStateAction<DrinkGlassState>) => {
      setGlasses((prev) => {
        const cur = prev[idx];
        const nextVal =
          typeof action === 'function'
            ? (action as (p: DrinkGlassState) => DrinkGlassState)(cur)
            : action;
        if (nextVal === cur) return prev;
        const copy = [...prev];
        copy[idx] = nextVal;
        return copy;
      });
    },
    []
  );

  const setGlass = useCallback<React.Dispatch<React.SetStateAction<DrinkGlassState>>>(
    (action) => {
      setGlassAt(activeGlassIdxRef.current, action);
    },
    [setGlassAt]
  );

  const pickTargetGlassSlot = useCallback(
    (predicate: (g: DrinkGlassState) => boolean): 0 | 1 => {
      const curIdx = activeGlassIdxRef.current;
      if (getCoasterCount(upgrades) !== 2) return curIdx;
      const curGlasses = glassesRef.current;
      if (predicate(curGlasses[curIdx])) return curIdx;
      const otherIdx: 0 | 1 = curIdx === 0 ? 1 : 0;
      if (predicate(curGlasses[otherIdx])) {
        activeGlassIdxRef.current = otherIdx;
        setActiveGlassIndex(otherIdx);
        return otherIdx;
      }
      return curIdx;
    },
    [upgrades]
  );
  const brewerRef = useRef(brewer);
  brewerRef.current = brewer;
  const steamerRef = useRef(steamer);
  steamerRef.current = steamer;
  const languageRef = useRef(language);
  languageRef.current = language;
  const customersRef = useRef(customers);
  customersRef.current = customers;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const lastTapRef = useRef<Record<string, number>>({});

  const allowTap = useCallback((key: string, ms = DRINK_TAP_GUARD_MS): boolean => {
    const now = performance.now();
    const prev = lastTapRef.current[key] || 0;
    if (now - prev < ms) return false;
    lastTapRef.current[key] = now;
    return true;
  }, []);

  const kettleConfirmUntilRef = useRef(0);
  const kettleConfirmTimerRef = useRef<number | null>(null);
  const steamerConfirmUntilRef = useRef(0);
  const steamerConfirmTimerRef = useRef<number | null>(null);

  const clearKettleConfirm = useCallback(() => {
    kettleConfirmUntilRef.current = 0;
    setKettleConfirmArmed(false);
    if (kettleConfirmTimerRef.current) {
      window.clearTimeout(kettleConfirmTimerRef.current);
      kettleConfirmTimerRef.current = null;
    }
  }, []);

  const clearSteamerConfirm = useCallback(() => {
    steamerConfirmUntilRef.current = 0;
    setSteamerConfirmArmed(false);
    if (steamerConfirmTimerRef.current) {
      window.clearTimeout(steamerConfirmTimerRef.current);
      steamerConfirmTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (kettleConfirmTimerRef.current) window.clearTimeout(kettleConfirmTimerRef.current);
      if (steamerConfirmTimerRef.current) window.clearTimeout(steamerConfirmTimerRef.current);
    };
  }, []);

  const findWaitingDrinkMods = useCallback((dishId: 'coffee' | 'lime_tea'): string[] => {
    const waiting = customersRef.current.filter((c) => c.status === 'waiting');
    for (const c of waiting) {
      for (const it of getUnservedOrderItems(c.order)) {
        if (it.dishId === dishId) return it.modifiers;
      }
    }
    return [];
  }, []);

  const getTargetBandForGlass = useCallback(
    (targetGlass: DrinkGlassState): [number, number] => {
      const teaMods = findWaitingDrinkMods('lime_tea');
      const coffeeMods = findWaitingDrinkMods('coffee');
      const waitingTea = customersRef.current.some(
        (c) =>
          c.status === 'waiting' &&
          getUnservedOrderItems(c.order).some((it) => it.dishId === 'lime_tea')
      );
      const waitingCoffee = customersRef.current.some(
        (c) =>
          c.status === 'waiting' &&
          getUnservedOrderItems(c.order).some((it) => it.dishId === 'coffee')
      );
      const isTeaMode =
        targetGlass.drinkBase === 'tea' ||
        targetGlass.limeSqueezes > 0 ||
        (targetGlass.drinkBase === null && waitingTea && !waitingCoffee);
      const wantsLight = isTeaMode
        ? teaMods.includes('light_sweet')
        : coffeeMods.includes('light_sweet');
      return isTeaMode
        ? wantsLight
          ? SYRUP_TARGET_LIGHT
          : SYRUP_TARGET_REGULAR
        : wantsLight
        ? MILK_TARGET_LIGHT
        : MILK_TARGET_REGULAR;
    },
    [findWaitingDrinkMods]
  );

  const getActiveTargetBand = useCallback((): [number, number] => {
    return getTargetBandForGlass(glassRef.current);
  }, [getTargetBandForGlass]);

  const resetDrinks = useCallback(
    (up: Record<string, number>, initialShots = 0) => {
      const spec = getBrewerSpecs(up);
      clearKettleConfirm();
      clearSteamerConfirm();
      setBrewer({
        status: 'idle',
        elapsed: 0,
        duration: spec.durationMs,
        shotsRemaining: initialShots,
        maxShots: spec.maxShots,
        warmth: 100,
      });
      setGlasses([createEmptyGlass(), createEmptyGlass()]);
      setActiveGlassIndex(0);
      setSteamer({
        status: 'idle',
        elapsed: 0,
        duration: 2800,
        portionsRemaining: 0,
        maxPortions: 3,
        warmth: 100,
      });
      setPerfectPourAt(0);
    },
    [clearKettleConfirm, clearSteamerConfirm]
  );

  const handleStartBrew = useCallback(() => {
    const cur = brewerRef.current;
    const ui = getUi(languageRef.current);

    // Never restart progress while brewing
    if (cur.status === 'brewing') {
      showToast(ui.stillBrewing, 1400);
      return;
    }

    // Never throw away hot shots; allow re-brew only if empty, or cold after a confirm tap
    if (cur.shotsRemaining > 0) {
      if (cur.warmth >= APPLIANCE_COLD_WARMTH) {
        clearKettleConfirm();
        showToast(ui.kettleStillHot(cur.shotsRemaining), 1800);
        return;
      }
      const now = performance.now();
      if (kettleConfirmUntilRef.current <= now) {
        kettleConfirmUntilRef.current = now + REBREW_CONFIRM_MS;
        setKettleConfirmArmed(true);
        if (kettleConfirmTimerRef.current) window.clearTimeout(kettleConfirmTimerRef.current);
        kettleConfirmTimerRef.current = window.setTimeout(() => {
          kettleConfirmUntilRef.current = 0;
          setKettleConfirmArmed(false);
        }, REBREW_CONFIRM_MS);
        soundEngine.playClick();
        showToast(ui.kettleColdConfirm, 2400);
        return;
      }
    }

    clearKettleConfirm();
    soundEngine.playLiquidPourTick(0.35);
    const spec = getBrewerSpecs(upgrades);
    setBrewer({
      status: 'brewing',
      elapsed: 0,
      duration: spec.durationMs,
      shotsRemaining: 0,
      maxShots: spec.maxShots,
      warmth: 100,
    });
  }, [clearKettleConfirm, showToast, upgrades]);

  const selectGlassSlot = useCallback((idx: 0 | 1) => {
    setActiveGlassIndex(idx);
    activeGlassIdxRef.current = idx;
  }, []);

  const handlePlaceGlass = useCallback(() => {
    soundEngine.playClick();
    const maxSlots = getCoasterCount(upgrades);
    const curGlasses = glassesRef.current;
    let targetIdx: 0 | 1 = activeGlassIdxRef.current;
    if (maxSlots === 2 && curGlasses[targetIdx].hasGlass) {
      const otherIdx: 0 | 1 = targetIdx === 0 ? 1 : 0;
      if (!curGlasses[otherIdx].hasGlass) {
        targetIdx = otherIdx;
        setActiveGlassIndex(otherIdx);
        activeGlassIdxRef.current = otherIdx;
      }
    }
    setGlasses((prev) => {
      const copy = [...prev];
      copy[targetIdx] = { ...createEmptyGlass(), hasGlass: true, lastActionAt: performance.now() };
      return copy;
    });
  }, [upgrades]);

  const handleStartMilkPour = useCallback(() => {
    soundEngine.unlock();
    if (!allowTap('milk-pour')) return;
    const targetIdx = pickTargetGlassSlot((g) => {
      if (!g.hasGlass || g.drinkBase === 'sugarcane') return false;
      const b = getTargetBandForGlass(g);
      return !(g.milkPct >= b[0] && g.milkPct <= b[1]);
    });
    const targetGlass = glassesRef.current[targetIdx];
    if (!targetGlass.hasGlass) {
      onSoftShake?.('obj-milk');
      showToast('Place a tall glass on the mat first!');
      return;
    }
    if (targetGlass.drinkBase === 'sugarcane') {
      onSoftShake?.('obj-milk');
      showToast('Sugarcane juice does not use milk or syrup.');
      return;
    }
    const band = getTargetBandForGlass(targetGlass);
    const targetPct = Math.round((band[0] + band[1]) * 0.5);
    if (targetGlass.milkPct >= band[0] && targetGlass.milkPct <= band[1]) {
      return;
    }
    soundEngine.playPerfectChime();
    setPerfectPourAt(performance.now());
    setGlassAt(targetIdx, (prev) => ({
      ...prev,
      isPouringMilk: false,
      milkPct: targetPct,
      lastActionAt: performance.now(),
    }));
  }, [allowTap, getTargetBandForGlass, onSoftShake, pickTargetGlassSlot, setGlassAt, showToast]);

  const handleEndMilkPour = useCallback(
    (_durationMs: number) => {
      // One-tap exact pour handles everything on click/tap; keep harmless no-op for legacy callers.
      setGlass((prev) => (prev.isPouringMilk ? { ...prev, isPouringMilk: false } : prev));
    },
    [setGlass]
  );

  const handleAddIce = useCallback(() => {
    if (!allowTap('ice')) return;
    const targetIdx = pickTargetGlassSlot((g) => g.hasGlass && !g.hasIce);
    const targetGlass = glassesRef.current[targetIdx];
    if (!targetGlass.hasGlass) {
      onSoftShake?.('obj-ice');
      showToast('Place a tall glass first to add crushed ice.');
      return;
    }
    if (targetGlass.hasIce) return;
    soundEngine.playIceClink();
    setGlassAt(targetIdx, (prev) => ({ ...prev, hasIce: true, lastActionAt: performance.now() }));
  }, [allowTap, onSoftShake, pickTargetGlassSlot, setGlassAt, showToast]);

  const handlePourEspresso = useCallback(() => {
    if (!allowTap('espresso')) return;
    const curBrewer = brewerRef.current;
    const coffeeMods = findWaitingDrinkMods('coffee');
    const reqShots = coffeeMods.includes('double_shot') ? 2 : 1;
    const targetIdx = pickTargetGlassSlot(
      (g) =>
        g.hasGlass &&
        g.drinkBase !== 'tea' &&
        g.drinkBase !== 'sugarcane' &&
        (g.espressoShots < reqShots || g.stirPct < 100)
    );
    const targetGlass = glassesRef.current[targetIdx];
    if (!targetGlass.hasGlass) {
      onSoftShake?.('obj-espresso');
      showToast('Place a tall glass first.');
      return;
    }
    if (curBrewer.status === 'brewing') {
      onSoftShake?.('obj-espresso');
      showToast(getUi(languageRef.current).stillBrewing, 1400);
      return;
    }
    if (modeRef.current !== 'cozy' && curBrewer.shotsRemaining <= 0) {
      showToast('Kettle is empty — tap the brass kettle to brew fresh roast!');
      return;
    }
    if (targetGlass.drinkBase === 'tea' || targetGlass.drinkBase === 'sugarcane') {
      onSoftShake?.('obj-espresso');
      showToast(
        modeRef.current === 'cozy'
          ? 'Glass already has another drink — tap Bin (0¢) to clear!'
          : 'This glass already has another drink — dump it first to make coffee.'
      );
      return;
    }
    const curShots = targetGlass.espressoShots;
    if (curShots >= reqShots && targetGlass.stirPct >= 100) {
      return;
    }
    const nextShots = Math.max(curShots, reqShots);
    const shotDelta = Math.max(1, nextShots - curShots);
    clearKettleConfirm();
    soundEngine.playLiquidPourTick(0.8);
    window.setTimeout(() => soundEngine.playSpoonStir(), 140);
    if (modeRef.current !== 'cozy') {
      setBrewer((prev) => ({
        ...prev,
        shotsRemaining: Math.max(0, prev.shotsRemaining - Math.min(prev.shotsRemaining, shotDelta)),
      }));
    }
    setGlassAt(targetIdx, (prev) => ({
      ...prev,
      drinkBase: 'coffee',
      espressoShots: nextShots,
      stirPct: 100,
      espressoWarmth: curBrewer.warmth,
      lastActionAt: performance.now(),
    }));
    if (reqShots >= 2) {
      showToast('Double shot poured!', 1200);
    }
  }, [allowTap, clearKettleConfirm, findWaitingDrinkMods, onSoftShake, pickTargetGlassSlot, setGlassAt, showToast]);

  const handlePourTea = useCallback(() => {
    if (!allowTap('tea')) return;
    const curBrewer = brewerRef.current;
    const targetIdx = pickTargetGlassSlot(
      (g) =>
        g.hasGlass &&
        g.drinkBase !== 'coffee' &&
        g.drinkBase !== 'sugarcane' &&
        (g.espressoShots < 1 || g.stirPct < 100)
    );
    const targetGlass = glassesRef.current[targetIdx];
    if (!targetGlass.hasGlass) {
      onSoftShake?.('obj-tea');
      showToast('Place a tall glass first.');
      return;
    }
    if (curBrewer.status === 'brewing') {
      onSoftShake?.('obj-tea');
      showToast(getUi(languageRef.current).stillBrewing, 1400);
      return;
    }
    if (modeRef.current !== 'cozy' && curBrewer.shotsRemaining <= 0) {
      showToast('Kettle is empty — tap the brass kettle to steep amber tea!');
      return;
    }
    if (targetGlass.drinkBase === 'coffee' || targetGlass.drinkBase === 'sugarcane') {
      onSoftShake?.('obj-tea');
      showToast(
        modeRef.current === 'cozy'
          ? 'Glass already has another drink — tap Bin (0¢) to clear!'
          : 'This glass already has another drink — dump it first to make lime tea.'
      );
      return;
    }
    if (targetGlass.espressoShots >= 1 && targetGlass.stirPct >= 100) {
      return;
    }
    clearKettleConfirm();
    soundEngine.playLiquidPourTick(0.75);
    window.setTimeout(() => soundEngine.playSpoonStir(), 140);
    if (modeRef.current !== 'cozy') {
      setBrewer((prev) => ({ ...prev, shotsRemaining: Math.max(0, prev.shotsRemaining - 1) }));
    }
    setGlassAt(targetIdx, (prev) => ({
      ...prev,
      drinkBase: 'tea',
      espressoShots: Math.max(1, prev.espressoShots),
      stirPct: 100,
      espressoWarmth: curBrewer.warmth,
      lastActionAt: performance.now(),
    }));
  }, [allowTap, clearKettleConfirm, onSoftShake, pickTargetGlassSlot, setGlassAt, showToast]);

  const handlePressSugarcane = useCallback(() => {
    if (!allowTap('sugarcane')) return;
    const curGlass = glassRef.current;
    if (!curGlass.hasGlass) {
      // One-tap convenience: set glass automatically if active coaster is empty, or switch to empty coaster
      const maxSlots = getCoasterCount(upgrades);
      const targetIdx: 0 | 1 =
        maxSlots === 2 && glassesRef.current[activeGlassIdxRef.current].hasGlass
          ? activeGlassIdxRef.current === 0
            ? 1
            : 0
          : activeGlassIdxRef.current;
      soundEngine.playLiquidPourTick(0.85);
      setActiveGlassIndex(targetIdx);
      activeGlassIdxRef.current = targetIdx;
      setGlasses((prev) => {
        const copy = [...prev];
        copy[targetIdx] = {
          ...createEmptyGlass(),
          hasGlass: true,
          drinkBase: 'sugarcane',
          espressoShots: 1,
          stirPct: 100,
          espressoWarmth: 100,
          lastActionAt: performance.now(),
        };
        return copy;
      });
      showToast('Fresh sugarcane pressed!', 1100);
      return;
    }
    if (curGlass.drinkBase === 'coffee' || curGlass.drinkBase === 'tea') {
      const maxSlots = getCoasterCount(upgrades);
      if (maxSlots === 2) {
        const otherIdx: 0 | 1 = activeGlassIdxRef.current === 0 ? 1 : 0;
        if (!glassesRef.current[otherIdx].hasGlass) {
          soundEngine.playLiquidPourTick(0.85);
          setActiveGlassIndex(otherIdx);
          activeGlassIdxRef.current = otherIdx;
          setGlasses((prev) => {
            const copy = [...prev];
            copy[otherIdx] = {
              ...createEmptyGlass(),
              hasGlass: true,
              drinkBase: 'sugarcane',
              espressoShots: 1,
              stirPct: 100,
              espressoWarmth: 100,
              lastActionAt: performance.now(),
            };
            return copy;
          });
          showToast('Fresh sugarcane pressed!', 1100);
          return;
        }
      }
      onSoftShake?.('obj-press-cane');
      showToast('Dump glass first to press sugarcane juice.');
      return;
    }
    if (curGlass.drinkBase === 'sugarcane' && curGlass.espressoShots >= 1) return;
    soundEngine.playLiquidPourTick(0.85);
    setGlass((prev) => ({
      ...prev,
      drinkBase: 'sugarcane',
      espressoShots: 1,
      stirPct: 100,
      espressoWarmth: 100,
      lastActionAt: performance.now(),
    }));
    showToast('Fresh sugarcane pressed!', 1100);
  }, [allowTap, onSoftShake, setGlass, showToast, upgrades]);

  const handleSqueezeLime = useCallback(() => {
    if (!allowTap('lime')) return;
    const teaMods = findWaitingDrinkMods('lime_tea');
    const reqLime = teaMods.includes('extra_lime') ? 2 : 1;
    const targetIdx = pickTargetGlassSlot(
      (g) =>
        g.hasGlass &&
        g.drinkBase !== 'coffee' &&
        g.drinkBase !== 'sugarcane' &&
        g.limeSqueezes < reqLime
    );
    const targetGlass = glassesRef.current[targetIdx];
    if (!targetGlass.hasGlass) {
      onSoftShake?.('obj-lime');
      showToast('Place a tall glass first.');
      return;
    }
    if (targetGlass.limeSqueezes >= reqLime) return;
    soundEngine.playLimeSqueeze();
    setGlassAt(targetIdx, (prev) => ({
      ...prev,
      limeSqueezes: reqLime,
      lastActionAt: performance.now(),
    }));
    if (reqLime >= 2) {
      showToast('Extra Kampot lime squeezed (2×)!', 1100);
    }
  }, [allowTap, findWaitingDrinkMods, onSoftShake, pickTargetGlassSlot, setGlassAt, showToast]);

  const handleStirCoffee = useCallback(
    (_amount: number) => {
      if (!allowTap('stir')) return;
      if (glassRef.current.espressoShots <= 0) {
        onSoftShake?.('obj-stir');
        showToast('Pour coffee or red tea first before stirring!');
        return;
      }
      soundEngine.playSpoonStir();
      setGlass((prev) => ({ ...prev, stirPct: 100 }));
    },
    [allowTap, onSoftShake, setGlass, showToast]
  );

  const clearGlassSlotAt = useCallback((idx: 0 | 1) => {
    setGlasses((prev) => {
      const copy = [...prev];
      copy[idx] = createEmptyGlass();
      return copy;
    });
  }, []);

  const handleClearDrinkAt = useCallback(
    (idx: 0 | 1) => {
      clearGlassSlotAt(idx);
      if (modeRef.current === 'cozy') {
        soundEngine.playTrashToss();
        showToast('Drink cleared (0¢)', 1200);
        return;
      }
      chargeWaste('Drink poured out');
    },
    [chargeWaste, clearGlassSlotAt, showToast]
  );

  const handleClearDrink = useCallback(() => {
    const active = activeGlassIdxRef.current;
    if (getCoasterCount(upgrades) === 2 && !glassesRef.current[active].hasGlass) {
      const other: 0 | 1 = active === 0 ? 1 : 0;
      if (glassesRef.current[other].hasGlass) {
        handleClearDrinkAt(other);
        return;
      }
    }
    handleClearDrinkAt(active);
  }, [handleClearDrinkAt, upgrades]);

  const handleStartSteam = useCallback(() => {
    const cur = steamerRef.current;
    const ui = getUi(languageRef.current);

    // Never restart progress while steaming
    if (cur.status === 'steaming') {
      showToast(ui.stillSteaming, 1400);
      return;
    }

    // Never discard warm rice; allow re-steam only when empty, or cold after a confirm tap
    if (cur.portionsRemaining > 0) {
      if (cur.warmth >= APPLIANCE_COLD_WARMTH) {
        clearSteamerConfirm();
        showToast(ui.steamerStillHot(cur.portionsRemaining), 1800);
        return;
      }
      const now = performance.now();
      if (steamerConfirmUntilRef.current <= now) {
        steamerConfirmUntilRef.current = now + REBREW_CONFIRM_MS;
        setSteamerConfirmArmed(true);
        if (steamerConfirmTimerRef.current) window.clearTimeout(steamerConfirmTimerRef.current);
        steamerConfirmTimerRef.current = window.setTimeout(() => {
          steamerConfirmUntilRef.current = 0;
          setSteamerConfirmArmed(false);
        }, REBREW_CONFIRM_MS);
        soundEngine.playClick();
        showToast(ui.steamerColdConfirm, 2400);
        return;
      }
    }

    clearSteamerConfirm();
    soundEngine.playSteamHiss();
    setSteamer((prev) => ({
      ...prev,
      status: 'steaming',
      elapsed: 0,
      portionsRemaining: 0,
      warmth: 100,
    }));
  }, [clearSteamerConfirm, showToast]);

  const handleScoopRice = useCallback(() => {
    const cur = steamerRef.current;
    const ui = getUi(languageRef.current);

    if (cur.status === 'steaming') {
      showToast(ui.stillSteaming, 1400);
      return;
    }
    if (modeRef.current !== 'cozy' && cur.portionsRemaining <= 0) {
      handleStartSteam();
      return;
    }
    const targetIdx = boards.findIndex((b) => (b.base === 'bowl' || b.base === 'plate') && !b.hasRice);
    if (targetIdx === -1) {
      // If rice is cold and no bowl/plate is waiting for rice, allow two-tap fresh re-steam
      if (modeRef.current !== 'cozy' && cur.warmth < APPLIANCE_COLD_WARMTH) {
        handleStartSteam();
        return;
      }
      onSoftShake?.('obj-steamer');
      showToast('Set a Banana-Leaf Bowl or Ceramic Plate on the board first!');
      return;
    }
    clearSteamerConfirm();
    soundEngine.playClick();
    if (modeRef.current !== 'cozy') {
      setSteamer((prev) => ({ ...prev, portionsRemaining: Math.max(0, prev.portionsRemaining - 1) }));
    }
    setBoards((prev) =>
      prev.map((b, i) =>
        i === targetIdx ? { ...b, hasRice: true, riceWarmth: cur.warmth, lastActionAt: performance.now() } : b
      )
    );
    setActiveBoardIndex(targetIdx);
    showToast('Warm pandan rice scooped!', 1200);
  }, [boards, clearSteamerConfirm, handleStartSteam, onSoftShake, setActiveBoardIndex, setBoards, showToast]);

  return {
    brewer,
    setBrewer,
    glass,
    glasses,
    setGlasses,
    glassesRef,
    activeGlassIndex: safeActiveIdx,
    selectGlassSlot,
    setGlass,
    glassRef,
    steamer,
    setSteamer,
    pourTickRef,
    perfectPourAt,
    kettleConfirmArmed,
    steamerConfirmArmed,
    resetDrinks,
    handleStartBrew,
    handlePlaceGlass,
    handleStartMilkPour,
    handleEndMilkPour,
    handleAddIce,
    handlePourEspresso,
    handlePourTea,
    handlePressSugarcane,
    handleSqueezeLime,
    handleStirCoffee,
    handleClearDrink,
    handleClearDrinkAt,
    clearGlassSlotAt,
    handleStartSteam,
    handleScoopRice,
  };
}
