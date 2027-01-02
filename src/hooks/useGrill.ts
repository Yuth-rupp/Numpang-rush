import { useCallback, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  CHAR_LIMIT,
  getGrillSlotCount,
  getSearWindow,
  getWarmingRackCapacity,
  hasToastRack,
} from '../data/culinaryCatalog';
import {
  computePorkOverallSear,
  computeSingleSideScore,
  getUnservedOrderItems,
} from '../engine/craftEvaluator';
import type { ActiveCustomer, GameMode, GrillItemType, GrillSlotItem, RestingItem } from '../types/game';

const GRILL_TAP_GUARD_MS = 240;

interface UseGrillOptions {
  mode?: GameMode;
  upgrades: Record<string, number>;
  nextUidRef: React.MutableRefObject<number>;
  customersRef?: React.MutableRefObject<ActiveCustomer[]>;
  placeCookedOntoBoard: (item: RestingItem, preferredBoardIdx?: number) => boolean;
  placeCozyBread?: () => boolean;
  placeCozyPork?: () => 'plated' | 'full' | 'none';
  chargeWaste: (reason: string) => void;
  showToast: (msg: string, ms?: number) => void;
  onSoftShake?: (targetId?: string) => void;
}

export function useGrill({
  mode = 'chef',
  upgrades,
  nextUidRef,
  customersRef,
  placeCookedOntoBoard,
  placeCozyBread,
  placeCozyPork,
  chargeWaste,
  showToast,
  onSoftShake,
}: UseGrillOptions) {
  const [grillItems, setGrillItems] = useState<GrillSlotItem[]>([]);
  const [restingItems, setRestingItems] = useState<RestingItem[]>([]);
  const [stokedRemainingMs, setStokedRemainingMs] = useState(0);
  const [sizzleBurstAt, setSizzleBurstAt] = useState(0);
  const lastTapRef = useRef<Record<string, number>>({});

  const allowTap = useCallback((key: string, ms = GRILL_TAP_GUARD_MS): boolean => {
    const now = performance.now();
    const prev = lastTapRef.current[key] || 0;
    if (now - prev < ms) return false;
    lastTapRef.current[key] = now;
    return true;
  }, []);

  const resetGrill = useCallback(() => {
    setGrillItems([]);
    setRestingItems([]);
    setStokedRemainingMs(0);
    lastTapRef.current = {};
  }, []);

  const handleAddRawToGrill = useCallback(
    (type: GrillItemType) => {
      soundEngine.unlock();
      if (!allowTap(`add-${type}`)) return;

      // Cozy Mode Num Pang 4-tap magic: Bread & Pork auto-toast/slice/sear/glaze straight onto the board!
      if (mode === 'cozy' && type === 'baguette' && placeCozyBread) {
        if (placeCozyBread()) {
          setSizzleBurstAt(performance.now());
        }
        return;
      }
      if (mode === 'cozy' && type === 'pork' && placeCozyPork) {
        const res = placeCozyPork();
        if (res === 'plated') {
          setSizzleBurstAt(performance.now());
          return;
        }
        if (res === 'full') {
          return;
        }
      }

      if (type === 'egg') {
        if (grillItems.some((g) => g.slotIndex === 3)) {
          showToast('Cast-iron skillet already has an egg frying.');
          return;
        }
        soundEngine.playPorkDrop();
        setSizzleBurstAt(performance.now());
        setGrillItems((prev) => [
          ...prev,
          {
            uid: nextUidRef.current++,
            type: 'egg',
            slotIndex: 3,
            side: 1,
            side1Progress: 0,
            side2Progress: 0,
            flipped: true,
          },
        ]);
        return;
      }

      if (type === 'baguette' && hasToastRack(upgrades)) {
        if (grillItems.some((g) => g.slotIndex === 4)) {
          showToast('Toasting rack already has a baguette — tap to pull it.');
          return;
        }
        soundEngine.playBreadCrunch();
        setSizzleBurstAt(performance.now());
        setGrillItems((prev) => [
          ...prev,
          {
            uid: nextUidRef.current++,
            type: 'baguette',
            slotIndex: 4,
            side: 1,
            side1Progress: 0,
            side2Progress: 0,
            flipped: true,
          },
        ]);
        return;
      }

      const maxSlots = getGrillSlotCount(upgrades);
      const freeSlots = Array.from({ length: maxSlots }, (_, i) => i).filter(
        (idx) => !grillItems.some((g) => g.slotIndex === idx)
      );
      if (freeSlots.length === 0) {
        showToast('Grill grate is full — tap a golden item to pull it.');
        return;
      }

      // One tap = full pork amount the ticket asks for (up to 2 slices if free slots allow)
      let wantCount = 1;
      if (type === 'pork') {
        const waiting = (customersRef?.current || []).filter((c) => c.status === 'waiting');
        let ticketReqPork = 1;
        for (const c of waiting) {
          for (const it of getUnservedOrderItems(c.order)) {
            if (it.dishId === 'num_pang_special' || it.modifiers.includes('double_pork')) {
              ticketReqPork = 2;
              break;
            }
          }
          if (ticketReqPork === 2) break;
        }
        const existingPork =
          grillItems.filter((g) => g.type === 'pork').length +
          restingItems.filter((r) => r.type === 'pork').length;
        const needed = Math.max(1, ticketReqPork - existingPork);
        wantCount = Math.min(needed, freeSlots.length);
      }

      if (type === 'pork') soundEngine.playPorkDrop();
      else soundEngine.playBreadCrunch();
      setSizzleBurstAt(performance.now());

      const additions: GrillSlotItem[] = [];
      for (let i = 0; i < wantCount; i++) {
        additions.push({
          uid: nextUidRef.current++,
          type,
          slotIndex: freeSlots[i],
          side: 1,
          side1Progress: 0,
          side2Progress: 0,
          flipped: false,
          glazed: mode === 'cozy' && type === 'pork' ? true : undefined,
        });
      }

      setGrillItems((prev) => [...prev, ...additions]);
      if (wantCount >= 2) {
        showToast('2× lemongrass pork placed — flips itself!', 1300);
      }
    },
    [allowTap, customersRef, grillItems, mode, nextUidRef, placeCozyBread, placeCozyPork, restingItems, showToast, upgrades]
  );

  const handleGlazePork = useCallback(() => {
    if (!allowTap('glaze')) return;
    const hasUnglazed = grillItems.some((g) => g.type === 'pork' && !g.glazed);
    if (!hasUnglazed) {
      onSoftShake?.('obj-glaze');
      showToast('Put pork on the charcoal grate first, then brush glaze.');
      return;
    }
    soundEngine.playGlazeBaste();
    const now = performance.now();
    setGrillItems((prev) =>
      prev.map((g) => (g.type === 'pork' && !g.glazed ? { ...g, glazed: true, glazeAnimAt: now } : g))
    );
    showToast('Lemongrass-honey glaze brushed!', 1300);
  }, [allowTap, grillItems, onSoftShake, showToast]);

  const handleStokeCoals = useCallback(() => {
    if (!allowTap('stoke')) return;
    soundEngine.playStokeBellows();
    setStokedRemainingMs(3200);
    showToast('Mangrove coals stoked — 1.45× heat!', 1400);
  }, [allowTap, showToast]);

  const handleGrillSlotClick = useCallback(
    (item: GrillSlotItem) => {
      if (!allowTap(`slot-${item.uid}`, 200)) return;
      const searWindow = getSearWindow(upgrades);
      const goldenMid = Math.round((searWindow[0] + searWindow[1]) * 0.5);
      const curProg = item.side === 1 ? item.side1Progress : item.side2Progress;

      if (item.burnt || curProg > CHAR_LIMIT) {
        soundEngine.playTrashToss();
        setGrillItems((prev) => prev.filter((g) => g.uid !== item.uid));
        showToast('Tossed burnt pork (0¢)', 1400);
        return;
      }

      // If pork is still early on side 1, allow optional manual early flip; otherwise one tap pulls when ready
      if (item.type === 'pork' && item.side === 1) {
        soundEngine.playTongFlip();
        setGrillItems((prev) =>
          prev.map((g) =>
            g.uid === item.uid
              ? {
                  ...g,
                  side: 2,
                  flipped: true,
                  side1Progress: Math.max(g.side1Progress, goldenMid),
                  flipAnimAt: performance.now(),
                }
              : g
          )
        );
        return;
      }

      const evalRes =
        item.type === 'pork'
          ? computePorkOverallSear(item.side1Progress, item.side2Progress, item.flipped, searWindow)
          : (() => {
              const s = computeSingleSideScore(item.side1Progress, searWindow);
              return {
                score: s.score,
                appearance: (s.appearance === 'charred'
                  ? 'charred'
                  : s.appearance === 'golden'
                  ? 'golden'
                  : 'under') as 'under' | 'golden' | 'charred',
              };
            })();

      const cooked: RestingItem = {
        uid: item.uid,
        type: item.type,
        searScore: evalRes.score,
        appearance: evalRes.appearance,
        temperature: 100,
        glazed: item.glazed,
      };

      const placed = placeCookedOntoBoard(cooked);
      if (placed) {
        setGrillItems((prev) => prev.filter((g) => g.uid !== item.uid));
        showToast(
          cooked.appearance === 'golden'
            ? `Golden ${item.glazed ? 'glazed ' : ''}${item.type} plated hot!`
            : `Plated ${item.type} (${cooked.appearance})`,
          1300
        );
        return;
      }

      const rackCap = getWarmingRackCapacity(upgrades);
      if (restingItems.length >= rackCap) {
        showToast('Warming rack is full — plate an item onto the board first.');
        return;
      }
      soundEngine.playClick();
      setGrillItems((prev) => prev.filter((g) => g.uid !== item.uid));
      setRestingItems((prev) => [...prev, cooked]);
      showToast(`Set warm ${item.type} on the resting rack`, 1200);
    },
    [allowTap, chargeWaste, placeCookedOntoBoard, restingItems.length, showToast, upgrades]
  );

  const handleTrashGrillItem = useCallback(
    (uid: number) => {
      const target = grillItems.find((g) => g.uid === uid);
      setGrillItems((prev) => prev.filter((g) => g.uid !== uid));
      if (mode === 'cozy') {
        soundEngine.playTrashToss();
        showToast('Cleared (0¢)', 1300);
        return;
      }
      if (target?.burnt) {
        soundEngine.playTrashToss();
        showToast('Tossed burnt pork (0¢)', 1400);
        return;
      }
      chargeWaste('Item tossed from grill');
    },
    [chargeWaste, grillItems, mode, showToast]
  );

  const handleRestingItemClick = useCallback(
    (item: RestingItem) => {
      if (placeCookedOntoBoard(item)) {
        setRestingItems((prev) => prev.filter((r) => r.uid !== item.uid));
      } else if (item.type === 'baguette') {
        onSoftShake?.(`obj-rest-${item.uid}`);
        showToast('Clear the board first to place a toasted baguette.');
      } else {
        onSoftShake?.(`obj-rest-${item.uid}`);
        showToast('Place a baguette or rice plate on the board first!');
      }
    },
    [onSoftShake, placeCookedOntoBoard, showToast]
  );

  const handleTrashRestingItem = useCallback(
    (uid: number) => {
      setRestingItems((prev) => prev.filter((r) => r.uid !== uid));
      if (mode === 'cozy') {
        soundEngine.playTrashToss();
        showToast('Cleared (0¢)', 1300);
        return;
      }
      chargeWaste('Warming rack item tossed');
    },
    [chargeWaste, mode, showToast]
  );

  return {
    grillItems,
    setGrillItems,
    restingItems,
    setRestingItems,
    stokedRemainingMs,
    setStokedRemainingMs,
    sizzleBurstAt,
    resetGrill,
    handleAddRawToGrill,
    handleGlazePork,
    handleStokeCoals,
    handleGrillSlotClick,
    handleTrashGrillItem,
    handleRestingItemClick,
    handleTrashRestingItem,
  };
}
