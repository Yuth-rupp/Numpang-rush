import { useEffect } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  getGrillSpeedMultiplier,
  getHelperRestockIntervalMs,
  getMaxConcurrentCustomers,
  getOrdersForDay,
  getSearWindow,
  getSpawnPacingMs,
  getStationSpeedMultiplier,
  getToastRackSpeedMultiplier,
  getWarmthDecayMultiplier,
  hasHeatLamp,
  PORK_BURN_GRACE_MS,
  PORK_BURN_WARN_MS,
} from '../data/culinaryCatalog';
import type {
  ActiveCustomer,
  BrewerState,
  DishId,
  DrinkGlassState,
  FoodBoardState,
  GravyPotState,
  GrillSlotItem,
  ModalType,
  QueuedCustomer,
  RestingItem,
  SaveData,
  ScreenMode,
  SteamerState,
} from '../types/game';

interface UseGameLoopOptions {
  saveRef: React.MutableRefObject<SaveData>;
  screenRef: React.MutableRefObject<ScreenMode>;
  modalRef: React.MutableRefObject<ModalType>;
  introDishRef: React.MutableRefObject<DishId | null>;
  forcePausedRef?: React.MutableRefObject<boolean>;
  stokedRef: React.MutableRefObject<number>;
  glassRef: React.MutableRefObject<DrinkGlassState>;
  customersRef: React.MutableRefObject<ActiveCustomer[]>;
  streetQueueRef: React.MutableRefObject<QueuedCustomer[]>;
  spawnedRef: React.MutableRefObject<number>;
  servedRef: React.MutableRefObject<number>;
  spawnCooldownRef: React.MutableRefObject<number>;
  pourTickRef: React.MutableRefObject<number>;
  setStokedRemainingMs: React.Dispatch<React.SetStateAction<number>>;
  setGrillItems: React.Dispatch<React.SetStateAction<GrillSlotItem[]>>;
  setRestingItems: React.Dispatch<React.SetStateAction<RestingItem[]>>;
  setBoards: React.Dispatch<React.SetStateAction<FoodBoardState[]>>;
  setBrewer: React.Dispatch<React.SetStateAction<BrewerState>>;
  setSteamer: React.Dispatch<React.SetStateAction<SteamerState>>;
  setGravyPot: React.Dispatch<React.SetStateAction<GravyPotState>>;
  setGlass: React.Dispatch<React.SetStateAction<DrinkGlassState>>;
  setCustomers: React.Dispatch<React.SetStateAction<ActiveCustomer[]>>;
  setStreetQueue: React.Dispatch<React.SetStateAction<QueuedCustomer[]>>;
  spawnCustomer: (seatIndex: 0 | 1 | 2 | 3, forceDish?: DishId) => void;
  onServeDeliveryImpact: (cust: ActiveCustomer) => void;
  onCustomerWalkedOut: (remainingActiveCount: number) => void;
  onCustomerPatienceExpired?: (cust: ActiveCustomer) => void;
  onPorkBurnWarning?: () => void;
  onHelperRestock?: () => void;
  feverRemainingRef?: React.MutableRefObject<number>;
  setFeverRemainingMs?: React.Dispatch<React.SetStateAction<number>>;
  isEndlessRef?: React.MutableRefObject<boolean>;
  isMonsoonRef?: React.MutableRefObject<boolean>;
}

export function useGameLoop({
  saveRef,
  screenRef,
  modalRef,
  introDishRef,
  forcePausedRef,
  stokedRef,
  glassRef,
  customersRef,
  streetQueueRef,
  spawnedRef,
  servedRef,
  spawnCooldownRef,
  pourTickRef,
  setStokedRemainingMs,
  setGrillItems,
  setRestingItems,
  setBoards,
  setBrewer,
  setSteamer,
  setGravyPot,
  setGlass,
  setCustomers,
  setStreetQueue,
  spawnCustomer,
  onServeDeliveryImpact,
  onCustomerWalkedOut,
  onCustomerPatienceExpired,
  onPorkBurnWarning,
  onHelperRestock,
  feverRemainingRef,
  setFeverRemainingMs,
  isEndlessRef,
  isMonsoonRef,
}: UseGameLoopOptions): void {
  useEffect(() => {
    let rafId = 0;
    let lastTick = performance.now();
    let accMs = 0;
    let helperAccMs = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(100, Math.max(0, now - lastTick));
      lastTick = now;
      accMs += rawDt;

      if (accMs >= 32) {
        const dt = accMs;
        accMs = 0;
        const playing =
          screenRef.current === 'playing' &&
          !modalRef.current &&
          !introDishRef.current &&
          !forcePausedRef?.current;

        soundEngine.setStreetAmbience(
          screenRef.current === 'playing' && !modalRef.current && !forcePausedRef?.current
        );

        if (!playing) {
          soundEngine.setGrillSizzleIntensity(0);
        } else {
          const isCozy = saveRef.current.mode === 'cozy';
          const day = saveRef.current.day;
          const up = saveRef.current.upgrades;
          const speedMult = getGrillSpeedMultiplier(up) * (stokedRef.current > 0 ? 1.45 : 1);
          const stationSpeed = getStationSpeedMultiplier(up);
          const warmthDecay = getWarmthDecayMultiplier(up);
          const searWindow = getSearWindow(up);
          const reducedMotion =
            Boolean(saveRef.current.reducedMotion) ||
            (typeof window !== 'undefined' &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches);

          // Stoke cooldown
          setStokedRemainingMs((prev) => (prev <= 0 ? prev : Math.max(0, prev - dt)));

          // Tuk-Tuk Fever 15s countdown (pause-safe via dt)
          if (feverRemainingRef && setFeverRemainingMs && feverRemainingRef.current > 0) {
            const nextFever = Math.max(0, feverRemainingRef.current - dt);
            feverRemainingRef.current = nextFever;
            setFeverRemainingMs(nextFever);
            if (nextFever === 0) {
              soundEngine.setFeverMode(false);
            }
          }

          // Charcoal Grill cooking physics:
          // - Auto-flips pork on side 1 smoothly at golden midpoint
          // - Cozy mode & Day 1-2 Street Rush: waits peacefully golden, never burns
          // - Day 3+ Street Rush: 5.5s golden grace -> 4.8s clear visual+audio warning -> burnt (0¢ toss)
          const canBurnPork = !isCozy && day >= 3;
          let triggerBurnWarn = false;
          setGrillItems((prev) => {
            if (prev.length === 0) {
              soundEngine.setGrillSizzleIntensity(0);
              return prev;
            }
            const activeCount = prev.filter((it) => it.type !== 'baguette' && !it.burnt).length;
            soundEngine.setGrillSizzleIntensity(
              Math.min(1, 0.25 + activeCount * 0.35 + (stokedRef.current > 0 ? 0.25 : 0))
            );
            const goldenMid = Math.round((searWindow[0] + searWindow[1]) * 0.5);

            let changed = false;
            const next = prev.map((it) => {
              if (it.burnt) return it;
              const prog = it.side === 1 ? it.side1Progress : it.side2Progress;

              // Already resting at golden sweet spot on final side
              if (prog >= goldenMid && (it.type !== 'pork' || it.side === 2)) {
                if (!canBurnPork || it.type !== 'pork') {
                  return it;
                }
                const prevOver = it.overcookMs || 0;
                const nextOver = prevOver + dt;
                const warnStart = PORK_BURN_GRACE_MS;
                const burnAt = PORK_BURN_GRACE_MS + PORK_BURN_WARN_MS;
                changed = true;

                if (nextOver >= burnAt) {
                  soundEngine.playGrillChar();
                  return {
                    ...it,
                    overcookMs: burnAt,
                    burnWarned: false,
                    burnt: true,
                    side2Progress: Math.max(it.side2Progress, 128),
                  };
                }
                if (nextOver >= warnStart) {
                  if (!it.burnWarned) {
                    soundEngine.playGrillBurnWarning();
                    triggerBurnWarn = true;
                  } else if (
                    prevOver < warnStart + PORK_BURN_WARN_MS * 0.5 &&
                    nextOver >= warnStart + PORK_BURN_WARN_MS * 0.5
                  ) {
                    soundEngine.playGrillBurnWarning();
                  }
                  const warnFrac = (nextOver - warnStart) / PORK_BURN_WARN_MS;
                  const visualS2 = Math.round(goldenMid + warnFrac * (118 - goldenMid));
                  return {
                    ...it,
                    overcookMs: nextOver,
                    burnWarned: true,
                    side2Progress: visualS2,
                  };
                }
                return { ...it, overcookMs: nextOver };
              }

              changed = true;
              const rate = it.type === 'baguette' ? 26 : it.type === 'egg' ? 23 : 24;
              const rackBoost = it.slotIndex === 4 ? getToastRackSpeedMultiplier(up) : 1;
              const nextProg = Math.min(goldenMid, prog + (dt / 1000) * rate * speedMult * rackBoost);

              // Auto-flip pork smoothly at golden midpoint on side 1
              if (it.type === 'pork' && it.side === 1 && nextProg >= goldenMid) {
                soundEngine.playTongFlip();
                return {
                  ...it,
                  side: 2 as const,
                  flipped: true,
                  side1Progress: goldenMid,
                  flipAnimAt: performance.now(),
                };
              }

              // Soft ready chime when crossing into golden window on final side
              if (prog < searWindow[0] && nextProg >= searWindow[0]) {
                soundEngine.playGrillReady(false);
              }

              return it.side === 1
                ? { ...it, side1Progress: nextProg }
                : { ...it, side2Progress: nextProg };
            });
            return changed ? next : prev;
          });
          if (triggerBurnWarn && onPorkBurnWarning) {
            onPorkBurnWarning();
          }

          // Resting rack thermal cooldown (disabled in Cozy mode OR when Warming Heat Lamp is owned!)
          if (!isCozy) {
            if (!hasHeatLamp(up)) {
              setRestingItems((prev) => {
                if (prev.length === 0) return prev;
                if (!prev.some((r) => r.temperature > 20)) return prev;
                return prev.map((r) =>
                  r.temperature <= 20
                    ? r
                    : { ...r, temperature: Math.max(20, r.temperature - (dt / 1000) * 2.2 * warmthDecay) }
                );
              });
            }

            // Board warmth decay
            setBoards((prev) => {
              const needsDecay = prev.some(
                (b) =>
                  b.base &&
                  ((b.hasRice && b.riceWarmth > 30) ||
                    (b.gravyLadles > 0 && b.gravyWarmth > 35) ||
                    b.porkSlices.some((p) => p.temp > 35))
              );
              if (!needsDecay) return prev;
              return prev.map((b) => {
                if (!b.base) return b;
                const riceChanged = b.hasRice && b.riceWarmth > 30;
                const gravyChanged = b.gravyLadles > 0 && b.gravyWarmth > 35;
                const porkChanged = b.porkSlices.some((p) => p.temp > 35);
                if (!riceChanged && !gravyChanged && !porkChanged) return b;
                return {
                  ...b,
                  riceWarmth: riceChanged
                    ? Math.max(30, b.riceWarmth - (dt / 1000) * 1.1 * warmthDecay)
                    : b.riceWarmth,
                  gravyWarmth: gravyChanged
                    ? Math.max(35, b.gravyWarmth - (dt / 1000) * 1.0 * warmthDecay)
                    : b.gravyWarmth,
                  porkSlices: porkChanged
                    ? b.porkSlices.map((p) =>
                        p.temp <= 35
                          ? p
                          : { ...p, temp: Math.max(35, p.temp - (dt / 1000) * 1.0 * warmthDecay) }
                      )
                    : b.porkSlices,
                };
              });
            });
          }

          // Brass cloth-sock kettle timer (never cools in Cozy mode)
          setBrewer((prev) => {
            if (prev.status !== 'brewing') {
              if (isCozy || prev.shotsRemaining <= 0 || prev.warmth <= 45) return prev;
              return { ...prev, warmth: Math.max(45, prev.warmth - (dt / 1000) * 0.6 * warmthDecay) };
            }
            const elapsed = prev.elapsed + dt * stationSpeed;
            if (elapsed >= prev.duration) {
              soundEngine.playReadyPing();
              return {
                ...prev,
                status: 'ready',
                elapsed: prev.duration,
                shotsRemaining: prev.maxShots,
                warmth: 100,
              };
            }
            return { ...prev, elapsed };
          });

          // Bamboo steamer timer (never cools in Cozy mode)
          setSteamer((prev) => {
            if (prev.status !== 'steaming') {
              if (isCozy || prev.portionsRemaining <= 0 || prev.warmth <= 40) return prev;
              return { ...prev, warmth: Math.max(40, prev.warmth - (dt / 1000) * 0.7 * warmthDecay) };
            }
            const elapsed = prev.elapsed + dt * stationSpeed;
            if (elapsed >= prev.duration) {
              soundEngine.playSteamHiss();
              soundEngine.playReadyPing();
              return {
                ...prev,
                status: 'ready',
                elapsed: prev.duration,
                portionsRemaining: prev.maxPortions,
                warmth: 100,
              };
            }
            return { ...prev, elapsed };
          });

          // Steaming fish curry gravy pot timer (never cools in Cozy mode)
          setGravyPot((prev) => {
            if (prev.status !== 'simmering') {
              if (isCozy || prev.ladlesRemaining <= 0 || prev.warmth <= 42) return prev;
              return { ...prev, warmth: Math.max(42, prev.warmth - (dt / 1000) * 0.55 * warmthDecay) };
            }
            const elapsed = prev.elapsed + dt * stationSpeed;
            if (elapsed >= prev.duration) {
              soundEngine.playSteamHiss();
              soundEngine.playReadyPing();
              return {
                ...prev,
                status: 'ready',
                elapsed: prev.duration,
                ladlesRemaining: prev.maxLadles,
                warmth: 100,
              };
            }
            return { ...prev, elapsed };
          });

          // Cart Apprentice automatic restocker (pause-safe via dt!)
          const helperInterval = getHelperRestockIntervalMs(up);
          if (helperInterval > 0 && onHelperRestock) {
            helperAccMs += dt;
            if (helperAccMs >= helperInterval) {
              helperAccMs = 0;
              onHelperRestock();
            }
          } else {
            helperAccMs = 0;
          }

          // Milk & syrup now pour to the exact target band in one tap (no hold-to-pour loop).

          // Customer walking, serving, thank-you bag, walk-out & patience (all pause-safe via dt!)
          const patienceFrozen = isCozy || (day === 1 && servedRef.current < 3);
          const canLeaveEarly = !isCozy && day >= 4;
          const expiredEvents: ActiveCustomer[] = [];
          const curCustomers = customersRef.current;
          if (curCustomers.length > 0) {
            let changed = false;
            const deliveredEvents: ActiveCustomer[] = [];
            let exitedCount = 0;
            const nextCustomers: ActiveCustomer[] = [];

            for (const c of curCustomers) {
              if (c.status === 'walking_in') {
                changed = true;
                const nextWalk = reducedMotion ? 1 : Math.min(1, c.walkProgress + dt / 860);
                if (nextWalk >= 1) {
                  nextCustomers.push({
                    ...c,
                    status: 'waiting',
                    walkProgress: 1,
                    greetRemainingMs: 3400,
                    greetUntil: performance.now() + 3400,
                  });
                } else {
                  nextCustomers.push({ ...c, walkProgress: nextWalk });
                }
              } else if (c.status === 'waiting') {
                const nextGreet = c.greetRemainingMs > 0 ? Math.max(0, c.greetRemainingMs - dt) : 0;
                const nextElapsed =
                  !patienceFrozen && c.elapsedMs < c.patienceMs
                    ? Math.min(c.patienceMs, c.elapsedMs + dt)
                    : c.elapsedMs;
                if (canLeaveEarly && !patienceFrozen && nextElapsed >= c.patienceMs) {
                  changed = true;
                  const leaving: ActiveCustomer = {
                    ...c,
                    elapsedMs: c.patienceMs,
                    greetRemainingMs: 0,
                    greetUntil: 0,
                    status: 'walking_out',
                    walkProgress: 0,
                    leftEarly: true,
                    reactionKind: 'critique',
                    reactionLine: 'Catch you next time!',
                  };
                  expiredEvents.push(leaving);
                  nextCustomers.push(leaving);
                } else if (nextGreet !== c.greetRemainingMs || nextElapsed !== c.elapsedMs) {
                  changed = true;
                  nextCustomers.push({
                    ...c,
                    greetRemainingMs: nextGreet,
                    greetUntil: nextGreet > 0 ? c.greetUntil : 0,
                    elapsedMs: nextElapsed,
                  });
                } else {
                  nextCustomers.push(c);
                }
              } else if (c.status === 'serving') {
                changed = true;
                const nextServe = c.serveElapsedMs + dt;
                let received = Boolean(c.receivedDishVisible);
                if (!received && nextServe >= (reducedMotion ? 0 : 340)) {
                  received = true;
                  deliveredEvents.push(c);
                }
                const thankYouDuration = reducedMotion ? 700 : 1260;
                if (nextServe >= thankYouDuration) {
                  nextCustomers.push({
                    ...c,
                    status: 'walking_out',
                    walkProgress: 0,
                    serveElapsedMs: nextServe,
                    receivedDishVisible: true,
                  });
                } else {
                  nextCustomers.push({
                    ...c,
                    serveElapsedMs: nextServe,
                    receivedDishVisible: received,
                  });
                }
              } else {
                // walking_out: customer turns with their food bag and walks off down the street
                changed = true;
                const outDuration = reducedMotion ? 220 : 960;
                const nextWalk = Math.min(1, c.walkProgress + dt / outDuration);
                if (nextWalk >= 1) {
                  exitedCount += 1;
                } else {
                  nextCustomers.push({ ...c, walkProgress: nextWalk });
                }
              }
            }

            if (changed) {
              customersRef.current = nextCustomers;
              setCustomers(nextCustomers);
            }
            if (deliveredEvents.length > 0) {
              deliveredEvents.forEach((cust) => onServeDeliveryImpact(cust));
            }
            if (expiredEvents.length > 0 && onCustomerPatienceExpired) {
              expiredEvents.forEach((cust) => onCustomerPatienceExpired(cust));
            }
            if (exitedCount > 0) {
              onCustomerWalkedOut(nextCustomers.length);
            }
          }

          // Street queue step-forward & newcomer joining animation (pause-safe via dt!)
          const curQueue = streetQueueRef.current;
          if (curQueue.some((q) => q.stepProgress < 1)) {
            const nextQueue = curQueue.map((q) => {
              if (q.stepProgress >= 1) return q;
              const nextStep = reducedMotion ? 1 : Math.min(1, q.stepProgress + dt / 660);
              return {
                ...q,
                stepProgress: nextStep,
                prevSlotIndex: nextStep >= 1 ? q.slotIndex : q.prevSlotIndex,
                isJoining: nextStep >= 1 ? false : q.isJoining,
              };
            });
            streetQueueRef.current = nextQueue;
            setStreetQueue(nextQueue);
          }

          // Pull next customer from the front of the street queue into an open, non-overlapping seat
          const endless = Boolean(isEndlessRef?.current);
          const monsoon = Boolean(isMonsoonRef?.current);
          const targetOrders = getOrdersForDay(day);
          const maxConcurrent = getMaxConcurrentCustomers(day, up, saveRef.current.mode);
          const activeCount = customersRef.current.length;
          if (activeCount < maxConcurrent && (endless || spawnedRef.current < targetOrders)) {
            spawnCooldownRef.current -= dt;
            if (spawnCooldownRef.current <= 0) {
              const taken = new Set(customersRef.current.map((c) => c.seatIndex));
              const seatOrder: Array<0 | 1 | 2 | 3> =
                maxConcurrent === 1
                  ? [1, 0, 2, 3]
                  : maxConcurrent === 4
                  ? [0, 1, 2, 3]
                  : [0, 1, 2];
              const openSeat = seatOrder.find((s) => !taken.has(s));
              if (openSeat !== undefined) {
                spawnCustomer(openSeat);
              }
              const baseCooldown = endless
                ? Math.max(850, 1750 - spawnedRef.current * 24)
                : getSpawnPacingMs(
                    day,
                    spawnedRef.current,
                    targetOrders,
                    saveRef.current.mode
                  );
              spawnCooldownRef.current = monsoon ? Math.round(baseCooldown * 0.78) : baseCooldown;
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.setGrillSizzleIntensity(0);
      soundEngine.setStreetAmbience(false);
    };
  }, [
    customersRef,
    forcePausedRef,
    glassRef,
    introDishRef,
    modalRef,
    onCustomerPatienceExpired,
    onCustomerWalkedOut,
    onHelperRestock,
    onPorkBurnWarning,
    onServeDeliveryImpact,
    pourTickRef,
    saveRef,
    screenRef,
    servedRef,
    setBoards,
    setBrewer,
    setCustomers,
    setGlass,
    setGravyPot,
    setGrillItems,
    setRestingItems,
    setSteamer,
    setStokedRemainingMs,
    setStreetQueue,
    spawnCooldownRef,
    spawnCustomer,
    spawnedRef,
    stokedRef,
    streetQueueRef,
    feverRemainingRef,
    setFeverRemainingMs,
  ]);
}
