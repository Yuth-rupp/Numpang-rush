import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  PREP_INGREDIENTS,
  getBoardCount,
  getPanCapacity,
} from '../data/culinaryCatalog';
import { getUi } from '../data/i18n';
import { getUnservedOrderItems } from '../engine/craftEvaluator';
import type {
  ActiveCustomer,
  ChoppableId,
  ChoppingTask,
  FoodBoardState,
  GravyPotState,
  LanguageCode,
  PrepBinState,
  PrepIngredientId,
  RestingItem,
  SaveData,
} from '../types/game';

export const GRAVY_COLD_WARMTH = 65;
const GRAVY_CONFIRM_MS = 4500;
const TAP_GUARD_MS = 240;

export function createEmptyBoard(slotIndex: number): FoodBoardState {
  return {
    slotIndex,
    base: null,
    baseToasted: false,
    baseToastScore: 0,
    isSplit: false,
    pateSpread: 0,
    porkSlices: [],
    hasEgg: false,
    eggScore: 0,
    hasRice: false,
    riceWarmth: 0,
    hasNoodles: false,
    noodleVegCount: 0,
    gravyLadles: 0,
    gravyWarmth: 0,
    counts: {},
    freshCutCount: 0,
    coconutDrizzled: false,
    sauceDrizzled: false,
    isWrapped: false,
    lastActionAt: 0,
  };
}

export function createInitialBins(upgrades: Record<string, number>): PrepBinState[] {
  const cap = getPanCapacity(upgrades);
  return [
    { id: 'pate', portions: 99, maxPortions: 99 },
    { id: 'pickles', portions: Math.min(cap, 4), maxPortions: cap },
    { id: 'herbs', portions: Math.min(cap, 4), maxPortions: cap },
    { id: 'chili', portions: Math.min(cap, 4), maxPortions: cap },
    { id: 'mango', portions: Math.min(cap, 4), maxPortions: cap },
  ];
}

interface UseAssemblyOptions {
  language: LanguageCode;
  upgrades: Record<string, number>;
  saveRef: React.MutableRefObject<SaveData>;
  customersRef?: React.MutableRefObject<ActiveCustomer[]>;
  selectedCustomerUidRef?: React.MutableRefObject<number | null>;
  updateSave: (mutator: (prev: SaveData) => SaveData) => void;
  unlockBadge: (id: string) => void;
  chargeWaste: (reason: string) => void;
  showToast: (msg: string, ms?: number) => void;
  onSoftShake?: (targetId?: string) => void;
}

export function createInitialGravyPot(initialLadles = 0): GravyPotState {
  return {
    status: initialLadles > 0 ? 'ready' : 'idle',
    elapsed: initialLadles > 0 ? 1500 : 0,
    duration: 1500,
    ladlesRemaining: initialLadles,
    maxLadles: 4,
    warmth: 100,
  };
}

export function useAssembly({
  language,
  upgrades,
  saveRef,
  customersRef,
  selectedCustomerUidRef,
  updateSave,
  unlockBadge,
  chargeWaste,
  showToast,
  onSoftShake,
}: UseAssemblyOptions) {
  const [bins, setBins] = useState<PrepBinState[]>(() => createInitialBins(upgrades));
  const [choppingTask, setChoppingTask] = useState<ChoppingTask | null>(null);
  const [boards, setBoards] = useState<FoodBoardState[]>(() =>
    Array.from({ length: getBoardCount(upgrades) }, (_, i) => createEmptyBoard(i))
  );
  const [boardHistory, setBoardHistory] = useState<Array<FoodBoardState | null>>(() =>
    Array.from({ length: getBoardCount(upgrades) }, () => null)
  );
  const [activeBoardIndex, setActiveBoardIndex] = useState(0);
  const [gravyPot, setGravyPot] = useState<GravyPotState>(() => createInitialGravyPot(0));
  const [gravyConfirmArmed, setGravyConfirmArmed] = useState(false);

  const gravyPotRef = useRef(gravyPot);
  gravyPotRef.current = gravyPot;
  const languageRef = useRef(language);
  languageRef.current = language;
  const gravyConfirmUntilRef = useRef(0);
  const gravyConfirmTimerRef = useRef<number | null>(null);
  const lastTapAtRef = useRef<Record<string, number>>({});

  const allowTap = useCallback((key: string, ms = TAP_GUARD_MS): boolean => {
    const now = performance.now();
    const last = lastTapAtRef.current[key] || 0;
    if (now - last < ms) return false;
    lastTapAtRef.current[key] = now;
    return true;
  }, []);

  const getTicketNeedForIngredient = useCallback(
    (base: FoodBoardState['base'], id: PrepIngredientId): number => {
      const custs = customersRef?.current || [];
      const waiting = custs.filter((c) => c.status === 'waiting');
      const selUid = selectedCustomerUidRef?.current;
      const ordered =
        selUid != null
          ? [...waiting].sort((a, b) => (a.uid === selUid ? -1 : b.uid === selUid ? 1 : 0))
          : waiting;
      for (const c of ordered) {
        const items = getUnservedOrderItems(c.order);
        for (const it of items) {
          const matchesBase =
            (base === 'baguette' && (it.dishId === 'num_pang' || it.dishId === 'num_pang_special')) ||
            (base === 'plate' && it.dishId === 'bai_sach_chrouk') ||
            (base === 'bowl' && it.dishId === 'mango_rice') ||
            (base === 'noodle_bowl' && it.dishId === 'num_banh_chok');
          if (!matchesBase) continue;
          if (id === 'pickles') {
            if (it.modifiers.includes('no_pickles')) return 0;
            return it.modifiers.includes('extra_pickles') ? 2 : 1;
          }
          if (id === 'herbs') {
            return it.modifiers.includes('no_herbs') ? 0 : 1;
          }
          if (id === 'chili') {
            if (it.modifiers.includes('no_chili')) return 0;
            return it.modifiers.includes('extra_spicy') ? 2 : 1;
          }
          if (id === 'mango') {
            return it.modifiers.includes('extra_mango') ? 2 : 1;
          }
        }
      }
      return 1;
    },
    [customersRef, selectedCustomerUidRef]
  );

  const getTicketNeedForNbc = useCallback(
    (kind: 'veg' | 'gravy'): number => {
      const custs = customersRef?.current || [];
      const waiting = custs.filter((c) => c.status === 'waiting');
      let req = 1;
      for (const c of waiting) {
        const items = getUnservedOrderItems(c.order);
        for (const it of items) {
          if (it.dishId !== 'num_banh_chok') continue;
          if (kind === 'veg' && it.modifiers.includes('extra_veg')) req = Math.max(req, 2);
          if (kind === 'gravy' && it.modifiers.includes('extra_gravy')) req = Math.max(req, 2);
        }
      }
      return req;
    },
    [customersRef]
  );

  const clearGravyConfirm = useCallback(() => {
    gravyConfirmUntilRef.current = 0;
    setGravyConfirmArmed(false);
    if (gravyConfirmTimerRef.current) {
      window.clearTimeout(gravyConfirmTimerRef.current);
      gravyConfirmTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (gravyConfirmTimerRef.current) window.clearTimeout(gravyConfirmTimerRef.current);
    };
  }, []);

  const snapshotBoard = useCallback((idx: number, current: FoodBoardState) => {
    setBoardHistory((prev) => {
      const next = [...prev];
      next[idx] = {
        ...current,
        porkSlices: [...current.porkSlices],
        counts: { ...current.counts },
      };
      return next;
    });
  }, []);

  const resetAssembly = useCallback(
    (up: Record<string, number>, initialGravyLadles = 0) => {
      const count = getBoardCount(up);
      clearGravyConfirm();
      setBins(createInitialBins(up));
      setChoppingTask(null);
      setBoards(Array.from({ length: count }, (_, i) => createEmptyBoard(i)));
      setBoardHistory(Array.from({ length: count }, () => null));
      setActiveBoardIndex(0);
      setGravyPot(createInitialGravyPot(initialGravyLadles));
    },
    [clearGravyConfirm]
  );

  const clearBoardSlot = useCallback((idx: number) => {
    setBoards((prev) => prev.map((b, i) => (i === idx ? createEmptyBoard(idx) : b)));
    setBoardHistory((prev) => prev.map((h, i) => (i === idx ? null : h)));
  }, []);

  const handleStartChop = useCallback(
    (id: ChoppableId) => {
      if (!allowTap(`chop-${id}`)) return;
      soundEngine.playKnifeChop(1);
      const cap = getPanCapacity(saveRef.current.upgrades);
      setBins((old) =>
        old.map((b) =>
          b.id === id
            ? { ...b, portions: Math.min(cap, b.portions + 4), freshCutLeft: 5 }
            : b
        )
      );
      const totalChopped = saveRef.current.choppedBatches + 1;
      updateSave((s) => ({ ...s, choppedBatches: totalChopped }));
      if (totalChopped >= 10) unlockBadge('prep_master');
      setChoppingTask(null);
      showToast(getUi(languageRef.current).freshCutBuffToast(PREP_INGREDIENTS[id].short), 1600);
    },
    [allowTap, saveRef, showToast, unlockBadge, updateSave]
  );

  const handlePerformCut = useCallback(() => {
    setChoppingTask((prev) => {
      if (!prev) return null;
      const nextCuts = prev.cutsDone + 1;
      soundEngine.playKnifeChop(nextCuts);
      if (nextCuts >= prev.cutsRequired) {
        const cap = getPanCapacity(saveRef.current.upgrades);
        setBins((old) =>
          old.map((b) =>
            b.id === prev.ingredientId
              ? { ...b, portions: Math.min(cap, b.portions + 4), freshCutLeft: 5 }
              : b
          )
        );
        const totalChopped = saveRef.current.choppedBatches + 1;
        updateSave((s) => ({ ...s, choppedBatches: totalChopped }));
        if (totalChopped >= 10) unlockBadge('prep_master');
        showToast(
          getUi(languageRef.current).freshCutBuffToast(PREP_INGREDIENTS[prev.ingredientId].short),
          1600
        );
        return null;
      }
      return { ...prev, cutsDone: nextCuts, lastCutAt: performance.now() };
    });
  }, [saveRef, showToast, unlockBadge, updateSave]);

  const placeCookedOntoBoard = useCallback(
    (item: RestingItem, preferredBoardIdx?: number): boolean => {
      const targetOrder =
        preferredBoardIdx !== undefined
          ? [preferredBoardIdx]
          : [activeBoardIndex, ...boards.map((_, i) => i).filter((i) => i !== activeBoardIndex)];

      for (const bi of targetOrder) {
        const b = boards[bi];
        if (!b) continue;
        if (item.type === 'baguette' && !b.base) {
          soundEngine.playBreadCrunch();
          snapshotBoard(bi, b);
          setBoards((prev) =>
            prev.map((x, idx) =>
              idx === bi
                ? {
                    ...x,
                    base: 'baguette',
                    baseToasted: true,
                    baseToastScore: item.searScore,
                    lastActionAt: performance.now(),
                  }
                : x
            )
          );
          setActiveBoardIndex(bi);
          return true;
        }
        if (item.type === 'pork' && ((b.base === 'baguette' && b.isSplit && !b.isWrapped) || b.base === 'plate')) {
          soundEngine.playClick();
          snapshotBoard(bi, b);
          setBoards((prev) =>
            prev.map((x, idx) =>
              idx === bi
                ? {
                    ...x,
                    porkSlices: [
                      ...x.porkSlices,
                      {
                        searScore: item.searScore,
                        appearance: item.appearance,
                        temp: item.temperature,
                        glazed: item.glazed,
                      },
                    ],
                    lastActionAt: performance.now(),
                  }
                : x
            )
          );
          setActiveBoardIndex(bi);
          return true;
        }
        if (item.type === 'egg' && ((b.base === 'baguette' && b.isSplit && !b.isWrapped) || b.base === 'plate')) {
          soundEngine.playClick();
          snapshotBoard(bi, b);
          setBoards((prev) =>
            prev.map((x, idx) =>
              idx === bi
                ? { ...x, hasEgg: true, eggScore: item.searScore, lastActionAt: performance.now() }
                : x
            )
          );
          setActiveBoardIndex(bi);
          return true;
        }
      }
      return false;
    },
    [activeBoardIndex, boards, snapshotBoard]
  );

  const handleUsePrepPan = useCallback(
    (id: PrepIngredientId) => {
      soundEngine.unlock();
      if (!allowTap(`pan-${id}`)) return;
      const board = boards[activeBoardIndex];
      if (!board) return;

      if (id === 'pate') {
        if (board.base !== 'baguette') {
          onSoftShake?.('obj-prep-pate');
          showToast('Place a baguette on the board first to spread pâté.');
          return;
        }
        if (!board.isSplit) {
          onSoftShake?.('obj-prep-pate');
          showToast('Tap the baguette to slice it open first so pâté fits inside!');
          return;
        }
        if (board.isWrapped) {
          onSoftShake?.('obj-prep-pate');
          showToast('Sandwich is already wrapped!');
          return;
        }
        if (board.pateSpread >= 100) return;
        soundEngine.playSpread();
        snapshotBoard(activeBoardIndex, board);
        setBoards((prev) =>
          prev.map((b, i) =>
            i === activeBoardIndex
              ? { ...b, pateSpread: 100, lastActionAt: performance.now() }
              : b
          )
        );
        return;
      }

      if (id === 'mango') {
        if (board.base !== 'bowl') {
          onSoftShake?.('obj-prep-mango');
          showToast('Place a Banana-Leaf Bowl on the board first for Mango Sticky Rice!');
          return;
        }
      } else if (id === 'chili' && board.base === 'noodle_bowl') {
        // Optional spicy chili garnish allowed on Num Banh Chok (penalized if customer asked No Chili)
      } else if (board.base !== 'baguette' && board.base !== 'plate') {
        onSoftShake?.(`obj-prep-${id}`);
        showToast('Start a Num Pang baguette or Rice Plate on the board first.');
        return;
      } else if (board.base === 'baguette' && !board.isSplit) {
        onSoftShake?.(`obj-prep-${id}`);
        showToast('Tap the baguette to slice it open before adding toppings!');
        return;
      } else if (board.base === 'baguette' && board.isWrapped) {
        onSoftShake?.(`obj-prep-${id}`);
        showToast('Already wrapped!');
        return;
      }

      const currentCount = board.counts[id] || 0;
      const ticketNeed = getTicketNeedForIngredient(board.base, id);
      const isToggleTopping = id === 'pickles' || id === 'herbs' || id === 'chili';
      const isCozyMode = saveRef.current.mode === 'cozy';

      // Street Rush toggle-to-remove: tapping an already-added topping removes it cleanly before serving
      if (
        !isCozyMode &&
        isToggleTopping &&
        currentCount > 0 &&
        (currentCount >= ticketNeed || ticketNeed === 0)
      ) {
        soundEngine.playClick();
        snapshotBoard(activeBoardIndex, board);
        setBoards((prev) =>
          prev.map((b, i) =>
            i === activeBoardIndex
              ? {
                  ...b,
                  counts: { ...b.counts, [id]: 0 },
                  lastActionAt: performance.now(),
                }
              : b
          )
        );
        showToast(
          getUi(languageRef.current).removedToppingToast(PREP_INGREDIENTS[id].short),
          1100
        );
        return;
      }

      const addAmount =
        ticketNeed === 0
          ? 1
          : currentCount < ticketNeed
          ? ticketNeed - currentCount
          : 1;

      if (currentCount >= 2) {
        showToast(`${PREP_INGREDIENTS[id].short} already added!`);
        return;
      }

      const bin = bins.find((b) => b.id === id);
      const cap = getPanCapacity(saveRef.current.upgrades);
      const wasEmpty = !bin || bin.portions < addAmount;

      if (wasEmpty) {
        soundEngine.playKnifeChop(1);
        const totalChopped = saveRef.current.choppedBatches + 1;
        updateSave((s) => ({ ...s, choppedBatches: totalChopped }));
        if (totalChopped >= 10) unlockBadge('prep_master');
      } else {
        soundEngine.playClick();
      }

      const usedFreshCut = Boolean(bin && (bin.freshCutLeft || 0) > 0);
      const isCozy = saveRef.current.mode === 'cozy';
      snapshotBoard(activeBoardIndex, board);
      if (!isCozy || usedFreshCut) {
        setBins((prev) =>
          prev.map((b) => {
            if (b.id !== id) return b;
            const nextFresh =
              (b.freshCutLeft || 0) > 0 ? Math.max(0, (b.freshCutLeft || 0) - 1) : 0;
            if (isCozy) {
              return { ...b, freshCutLeft: nextFresh };
            }
            if (b.portions < addAmount) {
              return {
                ...b,
                portions: Math.max(0, Math.min(cap, 4) - addAmount),
                freshCutLeft: nextFresh,
              };
            }
            return {
              ...b,
              portions: Math.max(0, b.portions - addAmount),
              freshCutLeft: nextFresh,
            };
          })
        );
      }
      setBoards((prev) =>
        prev.map((b, i) =>
          i === activeBoardIndex
            ? {
                ...b,
                counts: { ...b.counts, [id]: Math.min(2, (b.counts[id] || 0) + addAmount) },
                freshCutCount: (b.freshCutCount || 0) + (usedFreshCut ? 1 : 0),
                lastActionAt: performance.now(),
              }
            : b
        )
      );
      if (addAmount >= 2) {
        showToast(`Added ${addAmount}× ${PREP_INGREDIENTS[id].short}!`, 1100);
      }
    },
    [
      activeBoardIndex,
      allowTap,
      bins,
      boards,
      getTicketNeedForIngredient,
      onSoftShake,
      saveRef,
      showToast,
      snapshotBoard,
      unlockBadge,
      updateSave,
    ]
  );

  const handlePlaceBase = useCallback(
    (base: 'baguette' | 'bowl' | 'plate' | 'noodle_bowl', idx: number) => {
      if (!allowTap(`base-${idx}-${base}`)) return;
      const isCozyBag = saveRef.current.mode === 'cozy' && base === 'baguette';
      if (isCozyBag) soundEngine.playBreadCrunch();
      else soundEngine.playClick();
      setBoardHistory((prev) => prev.map((h, i) => (i === idx ? null : h)));
      setBoards((prev) =>
        prev.map((b, i) =>
          i === idx
            ? {
                ...createEmptyBoard(idx),
                base,
                ...(isCozyBag ? { baseToasted: true, baseToastScore: 1, isSplit: true } : {}),
                lastActionAt: performance.now(),
              }
            : b
        )
      );
      setActiveBoardIndex(idx);
    },
    [allowTap, saveRef]
  );

  // Cozy Mode Tap 1 (Bread): 1 tap places a golden toasted, pre-sliced baguette onto the cutting board
  const placeCozyBread = useCallback((): boolean => {
    const emptyIdx = boards.findIndex((b) => b.base === null);
    if (emptyIdx === -1) {
      onSoftShake?.('obj-grill-baguette');
      return false;
    }
    soundEngine.playBreadCrunch();
    setBoardHistory((prev) => prev.map((h, i) => (i === emptyIdx ? null : h)));
    setBoards((prev) =>
      prev.map((b, i) =>
        i === emptyIdx
          ? {
              ...createEmptyBoard(emptyIdx),
              base: 'baguette',
              baseToasted: true,
              baseToastScore: 1,
              isSplit: true,
              lastActionAt: performance.now(),
            }
          : b
      )
    );
    setActiveBoardIndex(emptyIdx);
    return true;
  }, [boards, onSoftShake]);

  // Cozy Mode Tap 3 (Pork): if a baguette is open on the board, 1 tap grills, glazes & plates the exact pork amount!
  const placeCozyPork = useCallback((): 'plated' | 'full' | 'none' => {
    const active = boards[activeBoardIndex];
    const targetIdx =
      active?.base === 'baguette' && !active.isWrapped
        ? activeBoardIndex
        : boards.findIndex((b) => b.base === 'baguette' && !b.isWrapped);
    if (targetIdx === -1) return 'none';

    const board = boards[targetIdx];
    const custs = (customersRef?.current || []).filter((c) => c.status === 'waiting');
    const selUid = selectedCustomerUidRef?.current;
    const ordered =
      selUid != null
        ? [...custs].sort((a, b) => (a.uid === selUid ? -1 : b.uid === selUid ? 1 : 0))
        : custs;

    let reqPork = 1;
    for (const c of ordered) {
      const npItem = getUnservedOrderItems(c.order).find(
        (it) => it.dishId === 'num_pang' || it.dishId === 'num_pang_special'
      );
      if (npItem) {
        reqPork = npItem.dishId === 'num_pang_special' || npItem.modifiers.includes('double_pork') ? 2 : 1;
        break;
      }
    }

    const needed = reqPork - board.porkSlices.length;
    if (needed <= 0) {
      onSoftShake?.('obj-pork-tray');
      return 'full';
    }

    soundEngine.playPorkDrop();
    soundEngine.playGlazeBaste();
    snapshotBoard(targetIdx, board);
    const now = performance.now();
    const newSlices = Array.from({ length: needed }, () => ({
      searScore: 1,
      appearance: 'golden' as const,
      temp: 100,
      glazed: true,
    }));
    setBoards((prev) =>
      prev.map((x, i) =>
        i === targetIdx
          ? {
              ...x,
              isSplit: true,
              porkSlices: [...x.porkSlices, ...newSlices],
              lastActionAt: now,
            }
          : x
      )
    );
    setActiveBoardIndex(targetIdx);
    return 'plated';
  }, [activeBoardIndex, boards, customersRef, onSoftShake, selectedCustomerUidRef, snapshotBoard]);

  // Cozy Mode Tap 4 (Veggies): 1 tap adds pickles, herbs, and ticket-matched chili (skips chili on No Chili!) + auto-sauces Num Pang
  const handleUseCozyVeggies = useCallback(() => {
    soundEngine.unlock();
    if (!allowTap('pan-cozy-veggies')) return;
    const active = boards[activeBoardIndex];
    const targetIdx =
      active && (active.base === 'baguette' || active.base === 'plate') && !active.isWrapped
        ? activeBoardIndex
        : boards.findIndex((b) => (b.base === 'baguette' || b.base === 'plate') && !b.isWrapped);

    if (targetIdx === -1) {
      onSoftShake?.('obj-pan-veggies');
      return;
    }

    const board = boards[targetIdx];
    if (board.base === 'baguette' && !board.isSplit) {
      onSoftShake?.('obj-pan-veggies');
      return;
    }

    const waiting = (customersRef?.current || []).filter((c) => c.status === 'waiting');
    const selUid = selectedCustomerUidRef?.current;
    const ordered =
      selUid != null
        ? [...waiting].sort((a, b) => (a.uid === selUid ? -1 : b.uid === selUid ? 1 : 0))
        : waiting;

    let reqPickles = 1;
    let reqHerbs = 1;
    let reqChili = 1;
    for (const c of ordered) {
      const match = getUnservedOrderItems(c.order).find((it) =>
        board.base === 'baguette'
          ? it.dishId === 'num_pang' || it.dishId === 'num_pang_special'
          : it.dishId === 'bai_sach_chrouk'
      );
      if (match) {
        reqPickles = match.modifiers.includes('no_pickles')
          ? 0
          : match.modifiers.includes('extra_pickles')
          ? 2
          : 1;
        reqHerbs = match.modifiers.includes('no_herbs') ? 0 : 1;
        reqChili = match.modifiers.includes('no_chili')
          ? 0
          : match.modifiers.includes('extra_spicy')
          ? 2
          : 1;
        break;
      }
    }

    const curPickles = board.counts.pickles || 0;
    const curHerbs = board.counts.herbs || 0;
    const curChili = board.counts.chili || 0;
    const alreadyDone =
      (reqPickles === 0 ? curPickles === 0 : curPickles >= reqPickles) &&
      (reqHerbs === 0 ? curHerbs === 0 : curHerbs >= reqHerbs) &&
      (reqChili === 0 ? curChili === 0 : curChili >= reqChili);

    if (alreadyDone) {
      onSoftShake?.('obj-pan-veggies');
      return;
    }

    soundEngine.playClick();
    if (board.base === 'baguette') {
      soundEngine.playSauceDrizzle();
    }
    snapshotBoard(targetIdx, board);
    const now = performance.now();
    setBoards((prev) =>
      prev.map((b, i) =>
        i === targetIdx
          ? {
              ...b,
              counts: {
                ...b.counts,
                pickles: reqPickles === 0 ? 0 : Math.max(curPickles, reqPickles),
                herbs: reqHerbs === 0 ? 0 : Math.max(curHerbs, reqHerbs),
                chili: reqChili === 0 ? 0 : Math.max(curChili, reqChili),
              },
              sauceDrizzled: b.base === 'baguette' ? true : b.sauceDrizzled,
              lastActionAt: now,
            }
          : b
      )
    );
    setActiveBoardIndex(targetIdx);
  }, [activeBoardIndex, allowTap, boards, customersRef, onSoftShake, selectedCustomerUidRef, snapshotBoard]);

  const handlePlaceNoodles = useCallback(() => {
    soundEngine.unlock();
    if (!allowTap('nbc-noodles')) return;
    const targetIdx =
      boards[activeBoardIndex]?.base === 'noodle_bowl'
        ? activeBoardIndex
        : boards.findIndex((b) => b.base === 'noodle_bowl');
    if (targetIdx === -1) {
      onSoftShake?.('obj-nbc-noodles');
      showToast('Set a Noodle Bowl on the board first!');
      return;
    }
    const b = boards[targetIdx];
    if (b.hasNoodles) {
      onSoftShake?.('obj-nbc-noodles');
      showToast('Rice noodles are already in the bowl!', 1200);
      return;
    }
    soundEngine.playClick();
    snapshotBoard(targetIdx, b);
    setBoards((prev) =>
      prev.map((x, i) =>
        i === targetIdx ? { ...x, hasNoodles: true, lastActionAt: performance.now() } : x
      )
    );
    setActiveBoardIndex(targetIdx);
    showToast('Fresh rice noodles added!', 1100);
  }, [activeBoardIndex, allowTap, boards, onSoftShake, showToast, snapshotBoard]);

  const handleAddNbcVeggies = useCallback(() => {
    soundEngine.unlock();
    if (!allowTap('nbc-veggies')) return;
    const targetIdx =
      boards[activeBoardIndex]?.base === 'noodle_bowl'
        ? activeBoardIndex
        : boards.findIndex((b) => b.base === 'noodle_bowl');
    if (targetIdx === -1) {
      onSoftShake?.('obj-nbc-veg');
      showToast('Set a Noodle Bowl on the board first!');
      return;
    }
    const b = boards[targetIdx];
    if (!b.hasNoodles) {
      onSoftShake?.('obj-nbc-veg');
      showToast('Add fresh rice noodles first!');
      return;
    }
    const reqVeg = getTicketNeedForNbc('veg');
    const nextVeg = b.noodleVegCount < reqVeg ? reqVeg : Math.min(2, b.noodleVegCount + 1);
    if (nextVeg === b.noodleVegCount) {
      onSoftShake?.('obj-nbc-veg');
      showToast('Vegetables & herbs already added!', 1100);
      return;
    }
    soundEngine.playClick();
    snapshotBoard(targetIdx, b);
    setBoards((prev) =>
      prev.map((x, i) =>
        i === targetIdx
          ? {
              ...x,
              noodleVegCount: nextVeg,
              lastActionAt: performance.now(),
            }
          : x
      )
    );
    setActiveBoardIndex(targetIdx);
    showToast(nextVeg >= 2 ? 'Extra vegetables & herbs added (2×)!' : 'Cucumber, sprouts & herbs added!', 1100);
  }, [activeBoardIndex, allowTap, boards, getTicketNeedForNbc, onSoftShake, showToast, snapshotBoard]);

  const handleGravyPotClick = useCallback(() => {
    soundEngine.unlock();
    if (!allowTap('gravy-pot')) return;
    const cur = gravyPotRef.current;
    const ui = getUi(languageRef.current);

    // Never restart progress while simmering
    if (cur.status === 'simmering') {
      showToast(ui.stillSimmering, 1300);
      return;
    }

    // If pot holds gravy, try ladling onto a matching noodle bowl first (one tap = full ticket ladles!)
    if (cur.ladlesRemaining > 0) {
      const targetIdx =
        boards[activeBoardIndex]?.base === 'noodle_bowl'
          ? activeBoardIndex
          : boards.findIndex((b) => b.base === 'noodle_bowl');
      if (targetIdx !== -1) {
        const b = boards[targetIdx];
        if (!b.hasNoodles) {
          onSoftShake?.('obj-gravy-pot');
          showToast('Add rice noodles to the bowl before ladling gravy!');
          return;
        }
        const reqGravy = getTicketNeedForNbc('gravy');
        const nextLadles = b.gravyLadles < reqGravy ? reqGravy : Math.min(2, b.gravyLadles + 1);
        if (nextLadles === b.gravyLadles) {
          onSoftShake?.('obj-gravy-pot');
          showToast('Fish curry gravy already ladled!', 1100);
          return;
        }
        const ladleDelta = nextLadles - b.gravyLadles;
        clearGravyConfirm();
        soundEngine.playLiquidPourTick(0.7);
        snapshotBoard(targetIdx, b);
        if (saveRef.current.mode !== 'cozy') {
          setGravyPot((prev) => ({
            ...prev,
            ladlesRemaining: Math.max(0, prev.ladlesRemaining - Math.min(prev.ladlesRemaining, ladleDelta)),
          }));
        }
        setBoards((prev) =>
          prev.map((x, i) =>
            i === targetIdx
              ? {
                  ...x,
                  gravyLadles: nextLadles,
                  gravyWarmth: cur.warmth,
                  lastActionAt: performance.now(),
                }
              : x
          )
        );
        setActiveBoardIndex(targetIdx);
        showToast(nextLadles >= 2 ? 'Extra fish curry gravy ladled (2×)!' : 'Hot fish curry gravy ladled!', 1200);
        return;
      }

      // No noodle bowl on board: never discard hot gravy; allow re-simmer only when cold after confirm tap
      if (cur.warmth >= GRAVY_COLD_WARMTH) {
        clearGravyConfirm();
        showToast(ui.gravyStillHot(cur.ladlesRemaining), 1800);
        return;
      }
      const now = performance.now();
      if (gravyConfirmUntilRef.current <= now) {
        gravyConfirmUntilRef.current = now + GRAVY_CONFIRM_MS;
        setGravyConfirmArmed(true);
        if (gravyConfirmTimerRef.current) window.clearTimeout(gravyConfirmTimerRef.current);
        gravyConfirmTimerRef.current = window.setTimeout(() => {
          gravyConfirmUntilRef.current = 0;
          setGravyConfirmArmed(false);
        }, GRAVY_CONFIRM_MS);
        soundEngine.playClick();
        showToast(ui.gravyColdConfirm, 2400);
        return;
      }
    }

    clearGravyConfirm();
    soundEngine.playSteamHiss();
    setGravyPot((prev) => ({
      ...prev,
      status: 'simmering',
      elapsed: 0,
      ladlesRemaining: 0,
      warmth: 100,
    }));
  }, [activeBoardIndex, allowTap, boards, clearGravyConfirm, getTicketNeedForNbc, onSoftShake, saveRef, showToast, snapshotBoard]);

  const handleSplitBread = useCallback(
    (idx: number) => {
      if (!allowTap(`split-${idx}`)) return;
      const b = boards[idx];
      if (!b || b.base !== 'baguette' || b.isSplit) return;
      soundEngine.playBreadCrunch();
      snapshotBoard(idx, b);
      setBoards((prev) =>
        prev.map((x, i) => (i === idx ? { ...x, isSplit: true, lastActionAt: performance.now() } : x))
      );
    },
    [allowTap, boards, snapshotBoard]
  );

  const handleSpreadPateSwipe = useCallback((idx: number, _delta: number) => {
    if (!allowTap(`pate-swipe-${idx}`)) return;
    soundEngine.playSpread();
    setBoards((prev) =>
      prev.map((b, i) =>
        i === idx && b.pateSpread < 100 ? { ...b, pateSpread: 100, lastActionAt: performance.now() } : b
      )
    );
  }, [allowTap]);

  const handleDrizzleSauce = useCallback(
    (idx: number) => {
      if (!allowTap(`sauce-${idx}`)) return;
      const b = boards[idx];
      if (!b || b.sauceDrizzled) return;
      soundEngine.playSauceDrizzle();
      snapshotBoard(idx, b);
      setBoards((prev) =>
        prev.map((x, i) => (i === idx ? { ...x, sauceDrizzled: true, lastActionAt: performance.now() } : x))
      );
      showToast('House tuk trey sauce drizzled!', 1200);
    },
    [allowTap, boards, showToast, snapshotBoard]
  );

  const handleDrizzleCoconut = useCallback(
    (idx: number) => {
      if (!allowTap(`coco-${idx}`)) return;
      const b = boards[idx];
      if (!b || b.coconutDrizzled) return;
      soundEngine.playLiquidPourTick(0.6);
      snapshotBoard(idx, b);
      setBoards((prev) =>
        prev.map((x, i) => (i === idx ? { ...x, coconutDrizzled: true, lastActionAt: performance.now() } : x))
      );
      showToast('Salted coconut cream drizzled!', 1200);
    },
    [allowTap, boards, showToast, snapshotBoard]
  );

  const handleWrapSandwich = useCallback(
    (idx: number) => {
      if (!allowTap(`wrap-${idx}`)) return;
      const b = boards[idx];
      if (!b || b.isWrapped) return;
      soundEngine.playWrapPaper();
      snapshotBoard(idx, b);
      const now = performance.now();
      setBoards((prev) =>
        prev.map((x, i) => (i === idx ? { ...x, isWrapped: true, wrappedAt: now, lastActionAt: now } : x))
      );
    },
    [allowTap, boards, snapshotBoard]
  );

  const handleUndoBoard = useCallback(
    (idx: number) => {
      const prevBoard = boardHistory[idx];
      if (!prevBoard) {
        showToast('Nothing to undo on this board.');
        return;
      }
      soundEngine.playClick();
      setBoards((curr) => curr.map((b, i) => (i === idx ? prevBoard : b)));
      setBoardHistory((curr) => curr.map((h, i) => (i === idx ? null : h)));
      showToast('Undid last step on board', 1200);
    },
    [boardHistory, showToast]
  );

  const handleClearBoard = useCallback(
    (idx: number) => {
      if (saveRef.current.mode === 'cozy') {
        onSoftShake?.(`obj-board-${idx}`);
        return;
      }
      clearBoardSlot(idx);
      chargeWaste('Board cleared');
    },
    [chargeWaste, clearBoardSlot, onSoftShake, saveRef]
  );

  return {
    bins,
    setBins,
    choppingTask,
    setChoppingTask,
    boards,
    setBoards,
    boardHistory,
    activeBoardIndex,
    setActiveBoardIndex,
    gravyPot,
    setGravyPot,
    gravyConfirmArmed,
    resetAssembly,
    clearBoardSlot,
    handleStartChop,
    handlePerformCut,
    placeCookedOntoBoard,
    placeCozyBread,
    placeCozyPork,
    handleUsePrepPan,
    handleUseCozyVeggies,
    handlePlaceBase,
    handlePlaceNoodles,
    handleAddNbcVeggies,
    handleGravyPotClick,
    handleSplitBread,
    handleSpreadPateSwipe,
    handleDrizzleSauce,
    handleDrizzleCoconut,
    handleWrapSandwich,
    handleUndoBoard,
    handleClearBoard,
  };
}
