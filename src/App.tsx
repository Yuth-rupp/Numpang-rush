import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CloudRain,
  Coins,
  Coffee,
  Flame,
  HelpCircle,
  Home,
  Moon,
  Pause,
  Sparkles,
  Star,
  Target,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import type { MusicTrackId } from './audio/soundEngine';
import { CustomerCounter } from './components/CustomerCounter';
import { CuttingAssemblyStation } from './components/CuttingAssemblyStation';
import { DrinkSteamerStation } from './components/DrinkSteamerStation';
import { GrillStation } from './components/GrillStation';
import { Modals } from './components/Modals';
import { PaintedDishPreview } from './components/PaintedFoodArt';
import titleHeroImg from './assets/images/title_cart_hero.webp';
import { ALL_CUSTOMER_PORTRAIT_URLS } from './data/customerPortraits';
import { ALL_FOOD_ART_URLS, FOOD_ART, GLOSSY_ASSETS } from './data/foodArtAssets';
import {
  DAILY_SPECIAL_BONUS,
  DISH_SPECS,
  PREP_INGREDIENTS,
  UPGRADES,
  defaultSave,
  getBoardCount,
  getBrewerSpecs,
  getDailySpecial,
  getDayStarTargets,
  getOrdersForDay,
  getPanCapacity,
  getSearWindow,
  getUnlockedCounterFeatures,
  isKhmerNewYearDay,
} from './data/culinaryCatalog';
import {
  applyGlobalPrefs,
  createNewSlot,
  decodeSaveCode,
  deleteSlot,
  extractGlobalPrefs,
  getActiveSlot,
  loadSaveStore,
  persistSaveStore,
  renameSlot,
  saveDataToSlot,
  saveGlobalPrefs,
} from './data/saveStore';
import { getUi, localizeGuideInstruction } from './data/i18n';
import {
  CHEF_GOALS,
  MAP_TOTAL_LEVELS,
  getChefGoalProgress,
  isMonsoonLevel,
} from './data/phnomPenhMap';
import {
  evaluateSingleItemReadiness,
  getUnservedOrderItems,
  isDrinkDish,
} from './engine/craftEvaluator';
import { computeNextStepHint } from './engine/nextStepGuide';
import { createEmptyBoard, useAssembly } from './hooks/useAssembly';
import { useCustomers } from './hooks/useCustomers';
import { createEmptyGlass, useDrinks } from './hooks/useDrinks';
import { useGameLoop } from './hooks/useGameLoop';
import { useGrill } from './hooks/useGrill';
import type {
  ActiveCustomer,
  DishId,
  DragPayload,
  FlyingIngredient,
  GameMode,
  LanguageCode,
  ModalType,
  SaveData,
  SaveSlotId,
  SaveStore,
  ScreenMode,
  StationTab,
} from './types/game';

export default function App(): React.ReactElement {
  const initialStoreRef = useRef<SaveStore | null>(null);
  if (!initialStoreRef.current) {
    initialStoreRef.current = loadSaveStore();
  }
  const [saveStore, setSaveStore] = useState<SaveStore>(() => initialStoreRef.current!);
  const [save, setSave] = useState<SaveData>(() =>
    applyGlobalPrefs(getActiveSlot(initialStoreRef.current!)?.data ?? defaultSave())
  );
  const [savedIndicator, setSavedIndicator] = useState(false);
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [modal, setModal] = useState<ModalType>(null);
  const [introDish, setIntroDish] = useState<DishId | null>(null);
  const [mobileTab, setMobileTab] = useState<StationTab>('drinks');
  const [toast, setToast] = useState<string | null>(null);
  const [debugHotspots, setDebugHotspots] = useState(false);
  const [goalPopoverOpen, setGoalPopoverOpen] = useState(false);
  const [helperPulseAt, setHelperPulseAt] = useState(0);
  const [lastInteractedStation, setLastInteractedStation] = useState<StationTab | null>(null);
  const [selectedCustomerUid, setSelectedCustomerUid] = useState<number | null>(null);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [closeDrawerSeq, setCloseDrawerSeq] = useState(0);
  const [tutorialReplayForced, setTutorialReplayForced] = useState(false);
  const [hintBurstActive, setHintBurstActive] = useState(false);
  const [tutorialCompleteBanner, setTutorialCompleteBanner] = useState(false);
  const [milestoneBanner, setMilestoneBanner] = useState<{
    kind: 'star' | 'fever';
    text: string;
    stars?: 1 | 2 | 3;
    key: number;
  } | null>(null);
  const [justLitStar, setJustLitStar] = useState<0 | 1 | 2 | 3>(0);
  const [isEndless, setIsEndless] = useState(false);
  const [tutorialRect, setTutorialRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [isPhonePortrait, setIsPhonePortrait] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 600px) and (orientation: portrait)').matches
      : false
  );

  // Pointer drag state (optional extra alongside 100% tap-to-play)
  const [activeDrag, setActiveDrag] = useState<DragPayload | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [flyingIngredients, setFlyingIngredients] = useState<FlyingIngredient[]>([]);
  const dragOriginRef = useRef<{ x: number; y: number; payload: DragPayload } | null>(null);

  const nextUidRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const hintBurstTimerRef = useRef<number | null>(null);
  const tutorialBannerTimerRef = useRef<number | null>(null);
  const milestoneTimerRef = useRef<number | null>(null);
  const prevEarnedStarsRef = useRef<number>(0);
  const prevFeverActiveRef = useRef<boolean>(false);
  const autoServedKeysRef = useRef<Set<string>>(new Set());
  const autoServeTimersRef = useRef<Map<string, number>>(new Map());
  const autoWrapTimersRef = useRef<Map<number, number>>(new Map());
  const shakeTimersRef = useRef<WeakMap<HTMLElement, number>>(new WeakMap());
  const bounceTimersRef = useRef<WeakMap<HTMLElement, number>>(new WeakMap());

  const saveStoreRef = useRef(saveStore);
  saveStoreRef.current = saveStore;
  const saveRef = useRef(save);
  saveRef.current = save;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const modalRef = useRef(modal);
  modalRef.current = modal;
  const introDishRef = useRef(introDish);
  introDishRef.current = introDish;
  const selectedCustomerUidRef = useRef<number | null>(selectedCustomerUid);
  selectedCustomerUidRef.current = selectedCustomerUid;
  const sharedCustomersRef = useRef<ActiveCustomer[]>([]);
  const forcePausedRef = useRef(false);
  forcePausedRef.current = isPhonePortrait && screen === 'playing';
  const isEndlessRef = useRef(false);
  isEndlessRef.current = isEndless;
  const isMonsoonRef = useRef(false);

  // Detect phone portrait mode without relying on screen.orientation.lock
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px) and (orientation: portrait)');
    const sync = () => setIsPhonePortrait(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  useEffect(() => {
    soundEngine.setPrefs(save.muted, save.volume, save.ambienceVolume, save.musicVolume);
  }, [save.muted, save.volume, save.ambienceVolume, save.musicVolume]);

  useEffect(() => {
    const isReduced = Boolean(save.reducedMotion);
    document.documentElement.classList.toggle('reduced-motion', isReduced);
    if (isReduced) {
      document.documentElement.dataset.reducedMotion = 'true';
    } else {
      delete document.documentElement.dataset.reducedMotion;
    }
    return () => {
      document.documentElement.classList.remove('reduced-motion');
      delete document.documentElement.dataset.reducedMotion;
    };
  }, [save.reducedMotion]);

  // Start chill Khmer lo-fi music gently after the player's very first tap or key press
  useEffect(() => {
    const handleFirstGesture = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture);
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Preload title hero, sunny glossy street, worktop, customers, and food art
  useEffect(() => {
    [
      titleHeroImg,
      GLOSSY_ASSETS.streetBackdrop,
      GLOSSY_ASSETS.woodWorktop,
      ...ALL_CUSTOMER_PORTRAIT_URLS,
      ...ALL_FOOD_ART_URLS,
    ].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const showToast = useCallback((msg: string, ms = 1900) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  const flashSaved = useCallback(() => {
    setSavedIndicator(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedIndicator(false), 1500);
  }, []);

  const updateSave = useCallback((mutator: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = mutator(prev);
      saveRef.current = next;
      saveGlobalPrefs(extractGlobalPrefs(next));
      const activeId = saveStoreRef.current.activeSlotId;
      if (activeId) {
        const nextStore = saveDataToSlot(saveStoreRef.current, activeId, next);
        saveStoreRef.current = nextStore;
        setSaveStore(nextStore);
      }
      return next;
    });
  }, []);

  const unlockBadge = useCallback(
    (id: string) => {
      if (saveRef.current.badges[id]) return;
      updateSave((prev) => ({ ...prev, badges: { ...prev.badges, [id]: true } }));
      showToast('New Chef Badge unlocked!', 2400);
    },
    [showToast, updateSave]
  );

  // Waste cost tracker shared by grill, board, and drinks (persisted in activeShift)
  const wasteRecorderRef = useRef<((amount: number) => void) | null>(null);
  const chargeWaste = useCallback(
    (reason: string) => {
      soundEngine.playTrashToss();
      if (saveRef.current.mode === 'chef') {
        wasteRecorderRef.current?.(2);
        showToast(`${reason} (-2¢)`, 1500);
      } else {
        showToast(reason, 1300);
      }
    },
    [showToast]
  );

  const softShake = useCallback((targetId?: string) => {
    const el =
      (targetId ? document.getElementById(targetId) : null) ||
      (document.querySelector('.counter-workbench') as HTMLElement | null);
    if (!el) return;
    const prevTimer = shakeTimersRef.current.get(el);
    if (prevTimer) window.clearTimeout(prevTimer);
    el.classList.remove('soft-shake');
    // Force reflow so rapid wrong taps replay the gentle shake
    void el.offsetWidth;
    el.classList.add('soft-shake');
    const tid = window.setTimeout(() => {
      el.classList.remove('soft-shake');
    }, 340);
    shakeTimersRef.current.set(el, tid);
  }, []);

  // Squash-and-bounce every tapped prop + arc a juicy sprite straight into the active dish
  const handleWorkbenchTapCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const btn = (e.target as HTMLElement | null)?.closest('button') as HTMLButtonElement | null;
      if (!btn || btn.disabled) return;

      // 1) Tactile squash-and-bounce on the tapped prop
      const prevBounce = bounceTimersRef.current.get(btn);
      if (prevBounce) window.clearTimeout(prevBounce);
      btn.classList.remove('prop-tap-bounce');
      void btn.offsetWidth;
      btn.classList.add('prop-tap-bounce');
      const bTid = window.setTimeout(() => {
        btn.classList.remove('prop-tap-bounce');
      }, 340);
      bounceTimersRef.current.set(btn, bTid);

      if (
        saveRef.current.reducedMotion ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      ) {
        return;
      }

      // 2) Fly ingredient image to the central dish (board) or drink glass (coaster)
      const id = btn.id || '';
      const FOOD_FLY_MAP: Record<string, string> = {
        'obj-grill-baguette': FOOD_ART.breadBasket,
        'obj-pork-tray': FOOD_ART.porkGrill,
        'obj-egg-carton': FOOD_ART.eggSkillet,
        'obj-pan-pate': FOOD_ART.pateBowl,
        'obj-pan-veggies': FOOD_ART.veggieTray,
        'obj-pan-pickles': FOOD_ART.veggieTray,
        'obj-pan-herbs': FOOD_ART.veggieTray,
        'obj-pan-chili': FOOD_ART.veggieTray,
        'obj-pan-mango': FOOD_ART.mangoFinished,
        'obj-nbc-noodles': FOOD_ART.nbcNoodlesBasket,
        'obj-nbc-veggies': FOOD_ART.nbcVeggiesTray,
        'obj-gravy-pot': FOOD_ART.gravyPot,
        'obj-steamer-scoop': FOOD_ART.ricePlate,
      };
      const DRINK_FLY_MAP: Record<string, string> = {
        'obj-glass-stack': FOOD_ART.glassesRow,
        'obj-milk-pour': FOOD_ART.milkCan,
        'obj-ice-bucket': FOOD_ART.iceBucket,
        'obj-pour-espresso': FOOD_ART.coffeePot,
        'obj-pour-tea': FOOD_ART.drinkTea,
        'obj-lime-basket': FOOD_ART.drinkTea,
      };

      let targetEl: Element | null = null;
      let imgSrc: string | undefined;

      if (id in FOOD_FLY_MAP) {
        imgSrc = FOOD_FLY_MAP[id];
        targetEl =
          document.querySelector('.wb-board-slot.active') ||
          document.getElementById('obj-board-0');
      } else if (id in DRINK_FLY_MAP) {
        imgSrc = DRINK_FLY_MAP[id];
        targetEl =
          document.querySelector('.wb-coaster-wrap.is-active-coaster') ||
          document.querySelector('.wb-coaster-wrap');
      }

      if (!imgSrc || !targetEl) return;
      const fromRect = btn.getBoundingClientRect();
      const toRect = targetEl.getBoundingClientRect();
      if (fromRect.width < 10 || toRect.width < 10) return;

      const fromX = fromRect.left + fromRect.width * 0.5;
      const fromY = fromRect.top + fromRect.height * 0.42;
      const toX = toRect.left + toRect.width * 0.5;
      const toY = toRect.top + toRect.height * 0.5;

      const flyId = nextUidRef.current++;
      setFlyingIngredients((prev) => [
        ...prev,
        {
          id: flyId,
          imgSrc: imgSrc!,
          fromX,
          fromY,
          dx: toX - fromX,
          dy: toY - fromY,
        },
      ]);
      window.setTimeout(() => {
        setFlyingIngredients((prev) => prev.filter((item) => item.id !== flyId));
      }, 330);
    },
    []
  );

  // Modular station hooks
  const assembly = useAssembly({
    language: save.language,
    upgrades: save.upgrades,
    saveRef,
    customersRef: sharedCustomersRef,
    selectedCustomerUidRef,
    updateSave,
    unlockBadge,
    chargeWaste,
    showToast,
    onSoftShake: softShake,
  });

  const grill = useGrill({
    mode: save.mode,
    upgrades: save.upgrades,
    nextUidRef,
    customersRef: sharedCustomersRef,
    placeCookedOntoBoard: assembly.placeCookedOntoBoard,
    placeCozyBread: assembly.placeCozyBread,
    placeCozyPork: assembly.placeCozyPork,
    chargeWaste,
    showToast,
    onSoftShake: softShake,
  });

  const stokedRef = useRef(grill.stokedRemainingMs);
  stokedRef.current = grill.stokedRemainingMs;

  const customersPlaceholderRef = useRef<ReturnType<typeof useCustomers> | null>(null);

  const drinks = useDrinks({
    mode: save.mode,
    language: save.language,
    upgrades: save.upgrades,
    customers: customersPlaceholderRef.current?.customers || [],
    boards: assembly.boards,
    setBoards: assembly.setBoards,
    setActiveBoardIndex: assembly.setActiveBoardIndex,
    chargeWaste,
    showToast,
    onSoftShake: softShake,
  });

  const handleDishIntroduced = useCallback((dishId: DishId) => {
    setIntroDish(dishId);
  }, []);

  const clearGlass = useCallback(() => {
    drinks.setGlass(createEmptyGlass());
  }, [drinks]);

  const customers = useCustomers({
    saveRef,
    nextUidRef,
    boards: assembly.boards,
    glassRef: drinks.glassRef,
    glassesRef: drinks.glassesRef,
    clearBoardSlot: assembly.clearBoardSlot,
    clearGlass,
    clearGlassAt: drinks.clearGlassSlotAt,
    updateSave,
    unlockBadge,
    showToast,
    setScreen,
    onDishIntroduced: handleDishIntroduced,
    isEndlessRef,
    isMonsoonRef,
  });

  sharedCustomersRef.current = customers.customers;
  customersPlaceholderRef.current = customers;
  wasteRecorderRef.current = customers.recordWaste;

  const ui = getUi(save.language);

  const unlockedFeatures = useMemo(
    () =>
      getUnlockedCounterFeatures(
        save.day,
        save.mode,
        customers.customers.filter((c) => c.status === 'waiting').map((c) => c.order),
        save.upgrades,
        save.seenDishes
      ),
    [save.day, save.mode, customers.customers, save.upgrades, save.seenDishes]
  );

  // Cart Apprentice automatic restocker callback (pause-safe, driven by useGameLoop)
  const handleHelperRestock = useCallback(() => {
    const up = saveRef.current.upgrades;
    const lvl = up.helper_restock || 0;
    if (lvl <= 0) return;
    const refillAmount = lvl >= 2 ? 3 : 2;
    const day = saveRef.current.day;

    const currentBins = assembly.bins;
    const candidates = currentBins
      .filter((b) => {
        if (b.id === 'pate') return false;
        if (PREP_INGREDIENTS[b.id].unlockDay > day) return false;
        return b.portions < Math.max(2, b.maxPortions - 1);
      })
      .sort((a, b) => a.portions - b.portions);

    if (candidates.length > 0) {
      const target = candidates[0];
      const added = Math.min(refillAmount, target.maxPortions - target.portions);
      if (added > 0) {
        assembly.setBins((prev) =>
          prev.map((b) =>
            b.id === target.id ? { ...b, portions: Math.min(b.maxPortions, b.portions + added) } : b
          )
        );
        setHelperPulseAt(Date.now());
        showToast(
          getUi(saveRef.current.language).helperRestockToast(
            PREP_INGREDIENTS[target.id].short,
            added
          ),
          1900
        );
        return;
      }
    }

    // Level 2 apprentice also starts an idle empty kettle/gravy/steamer when pans are already stocked
    if (lvl >= 2) {
      if (drinks.brewer.status === 'idle' && drinks.brewer.shotsRemaining === 0) {
        drinks.setBrewer((prev) => ({ ...prev, status: 'brewing', elapsed: 0 }));
        setHelperPulseAt(Date.now());
      } else if (day >= 2 && assembly.gravyPot.status === 'idle' && assembly.gravyPot.ladlesRemaining === 0) {
        assembly.setGravyPot((prev) => ({ ...prev, status: 'simmering', elapsed: 0 }));
        setHelperPulseAt(Date.now());
      } else if (day >= 2 && drinks.steamer.status === 'idle' && drinks.steamer.portionsRemaining === 0) {
        drinks.setSteamer((prev) => ({ ...prev, status: 'steaming', elapsed: 0 }));
        setHelperPulseAt(Date.now());
      }
    }
  }, [assembly, drinks, showToast]);

  const handleHelperRestockRef = useRef(handleHelperRestock);
  handleHelperRestockRef.current = handleHelperRestock;
  const stableHelperRestock = useCallback(() => {
    handleHelperRestockRef.current();
  }, []);

  // Main ~31Hz simulation loop
  useGameLoop({
    saveRef,
    screenRef,
    modalRef,
    introDishRef,
    forcePausedRef,
    stokedRef,
    glassRef: drinks.glassRef,
    customersRef: customers.customersRef,
    streetQueueRef: customers.streetQueueRef,
    spawnedRef: customers.spawnedRef,
    servedRef: customers.servedRef,
    spawnCooldownRef: customers.spawnCooldownRef,
    pourTickRef: drinks.pourTickRef,
    setStokedRemainingMs: grill.setStokedRemainingMs,
    setGrillItems: grill.setGrillItems,
    setRestingItems: grill.setRestingItems,
    setBoards: assembly.setBoards,
    setGravyPot: assembly.setGravyPot,
    setBrewer: drinks.setBrewer,
    setSteamer: drinks.setSteamer,
    setGlass: drinks.setGlass,
    setCustomers: customers.setCustomers,
    setStreetQueue: customers.setStreetQueue,
    spawnCustomer: customers.spawnCustomer,
    onServeDeliveryImpact: customers.handleServeDeliveryImpact,
    onCustomerPatienceExpired: customers.handleCustomerPatienceExpired,
    onCustomerWalkedOut: customers.handleCustomerWalkedOut,
    onPorkBurnWarning: () =>
      showToast(getUi(saveRef.current.language).burnWarnToast, 2200),
    onHelperRestock: stableHelperRestock,
    feverRemainingRef: customers.feverRemainingRef,
    setFeverRemainingMs: customers.setFeverRemainingMs,
    isEndlessRef,
    isMonsoonRef,
  });

  // Close goal popover whenever screen or modal changes
  useEffect(() => {
    if (screen !== 'playing' || modal || introDish) {
      setGoalPopoverOpen(false);
    }
  }, [introDish, modal, screen]);

  // Clear selected ticket if that customer is no longer waiting at the counter
  useEffect(() => {
    if (selectedCustomerUid === null) return;
    const stillWaiting = customers.customers.some(
      (c) => c.uid === selectedCustomerUid && c.status === 'waiting'
    );
    if (!stillWaiting) {
      setSelectedCustomerUid(null);
    }
  }, [customers.customers, selectedCustomerUid]);

  // Phase 1: Only Level 1 (Day 1) runs automatic guided hints/arrows/glow (or replay);
  // Day 2+ plays independently in BOTH Street Rush & Cozy unless the ? hint button is tapped (4s burst).
  const isTutorialActive =
    (tutorialReplayForced || (save.day === 1 && !save.tutorialSeen)) &&
    screen === 'playing' &&
    !modal &&
    !introDish &&
    !isPhonePortrait;
  const effectiveHints = isTutorialActive || hintBurstActive;

  // Compute single glowing next-step guide hint (localized to current UI language)
  const nextStepHint = useMemo(() => {
    if (screen !== 'playing' || !effectiveHints || modal || introDish) return null;
    const rawHint = computeNextStepHint({
      mode: save.mode,
      customers: customers.customers,
      selectedCustomerUid,
      grillItems: grill.grillItems,
      restingItems: grill.restingItems,
      bins: assembly.bins,
      boards: assembly.boards,
      activeBoardIndex: assembly.activeBoardIndex,
      brewer: drinks.brewer,
      glass: drinks.glass,
      steamer: drinks.steamer,
      gravyPot: assembly.gravyPot,
      upgrades: save.upgrades,
    });
    if (!rawHint) return null;
    return {
      ...rawHint,
      instruction: localizeGuideInstruction(rawHint.instruction, save.language),
    };
  }, [
    assembly.activeBoardIndex,
    assembly.bins,
    assembly.boards,
    assembly.gravyPot,
    customers.customers,
    drinks.brewer,
    drinks.glass,
    drinks.steamer,
    effectiveHints,
    grill.grillItems,
    grill.restingItems,
    introDish,
    modal,
    save.language,
    save.mode,
    save.upgrades,
    screen,
    selectedCustomerUid,
  ]);

  // Mobile & phone landscape: auto-switch the active station tab to where the next step lives
  const lastAutoStationRef = useRef<StationTab | null>(null);
  useEffect(() => {
    if (!effectiveHints || !nextStepHint) return;
    if (nextStepHint.station === 'counter') return;
    if (window.innerWidth > 900 && window.innerHeight > 500) return;
    if (lastAutoStationRef.current !== nextStepHint.station) {
      lastAutoStationRef.current = nextStepHint.station;
      setMobileTab(nextStepHint.station);
    }
  }, [effectiveHints, nextStepHint]);

  // Clean up pending auto-serve, auto-wrap, hint burst, saved chip, and banner timers on unmount
  useEffect(() => {
    const timers = autoServeTimersRef.current;
    const wrapTimers = autoWrapTimersRef.current;
    return () => {
      timers.forEach((tid) => window.clearTimeout(tid));
      timers.clear();
      wrapTimers.forEach((tid) => window.clearTimeout(tid));
      wrapTimers.clear();
      if (hintBurstTimerRef.current) window.clearTimeout(hintBurstTimerRef.current);
      if (tutorialBannerTimerRef.current) window.clearTimeout(tutorialBannerTimerRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  // Flash "Saved ✓" indicator when a shift ends and saves to the active slot
  const prevScreenRef = useRef<ScreenMode>(screen);
  useEffect(() => {
    if (screen === 'dayend' && prevScreenRef.current !== 'dayend') {
      flashSaved();
    }
    prevScreenRef.current = screen;
  }, [flashSaved, screen]);

  // Cozy mode: auto-sauce & auto-wrap finished Num Pang after the 4th tap (Veggies)
  useEffect(() => {
    if (save.mode !== 'cozy' || screen !== 'playing' || modal || introDish || isPhonePortrait) {
      return;
    }
    const waiting = customers.customers.filter((c) => c.status === 'waiting');
    if (waiting.length === 0) return;

    const orderedWaiting =
      selectedCustomerUid !== null
        ? [...waiting].sort((a, b) =>
            a.uid === selectedCustomerUid ? -1 : b.uid === selectedCustomerUid ? 1 : 0
          )
        : waiting;

    for (const cust of orderedWaiting) {
      const unserved = getUnservedOrderItems(cust.order);
      for (const item of unserved) {
        if (item.dishId !== 'num_pang' && item.dishId !== 'num_pang_special') continue;
        const check = evaluateSingleItemReadiness(
          item.dishId,
          item.modifiers,
          assembly.boards,
          drinks.glass,
          undefined,
          'cozy'
        );
        if (!check.isComplete || check.matchedBoardIdx === undefined) continue;
        const idx = check.matchedBoardIdx;
        const board = assembly.boards[idx];
        if (!board || board.base !== 'baguette' || board.isWrapped) continue;
        if (autoWrapTimersRef.current.has(idx)) continue;

        const tid = window.setTimeout(() => {
          autoWrapTimersRef.current.delete(idx);
          if (
            saveRef.current.mode !== 'cozy' ||
            screenRef.current !== 'playing' ||
            modalRef.current ||
            introDishRef.current ||
            forcePausedRef.current
          ) {
            return;
          }
          let wrapped = false;
          assembly.setBoards((prev) => {
            const cur = prev[idx];
            if (!cur || cur.base !== 'baguette' || cur.isWrapped) return prev;
            wrapped = true;
            const now = performance.now();
            return prev.map((b, i) =>
              i === idx
                ? {
                    ...b,
                    sauceDrizzled: true,
                    isWrapped: true,
                    wrappedAt: now,
                    lastActionAt: now,
                  }
                : b
            );
          });
          if (wrapped) {
            soundEngine.playWrapPaper();
          }
        }, 200);
        autoWrapTimersRef.current.set(idx, tid);
      }
    }
  }, [
    assembly,
    customers.customers,
    drinks.glass,
    introDish,
    isPhonePortrait,
    modal,
    save.mode,
    screen,
    selectedCustomerUid,
  ]);

  // Cozy mode: auto-serve any finished dish to its matching waiting customer
  const executeServeRef = useRef(customers.executeServe);
  executeServeRef.current = customers.executeServe;

  useEffect(() => {
    if (save.mode !== 'cozy' || screen !== 'playing' || modal || introDish || isPhonePortrait) {
      return;
    }
    const waiting = customers.customers.filter((c) => c.status === 'waiting');
    if (waiting.length === 0) return;

    // Prioritize selected customer first if they have a finished item
    const orderedWaiting =
      selectedCustomerUid !== null
        ? [...waiting].sort((a, b) =>
            a.uid === selectedCustomerUid ? -1 : b.uid === selectedCustomerUid ? 1 : 0
          )
        : waiting;

    for (const cust of orderedWaiting) {
      const unserved = getUnservedOrderItems(cust.order);
      for (const item of unserved) {
        const key = `${cust.uid}-${item.slot}-${item.dishId}`;
        if (autoServedKeysRef.current.has(key)) continue;

        const check = evaluateSingleItemReadiness(
          item.dishId,
          item.modifiers,
          assembly.boards,
          drinks.glass,
          undefined,
          save.mode
        );
        if (!check.isComplete) continue;

        // Let Cozy Num Pang visibly auto-wrap in kraft paper first before sliding to the guest
        if (item.dishId === 'num_pang' || item.dishId === 'num_pang_special') {
          const matchedBoard = assembly.boards[check.matchedBoardIdx ?? 0];
          if (!matchedBoard?.isWrapped) continue;
        }

        const source = isDrinkDish(item.dishId)
          ? ({ kind: 'drink' } as const)
          : ({ kind: 'board', idx: check.matchedBoardIdx ?? 0 } as const);

        autoServedKeysRef.current.add(key);
        const tid = window.setTimeout(() => {
          autoServeTimersRef.current.delete(key);
          if (
            saveRef.current.mode !== 'cozy' ||
            screenRef.current !== 'playing' ||
            modalRef.current ||
            introDishRef.current ||
            forcePausedRef.current
          ) {
            autoServedKeysRef.current.delete(key);
            return;
          }
          executeServeRef.current(cust.uid, source);
        }, 340);
        autoServeTimersRef.current.set(key, tid);
        return;
      }
    }
  }, [
    assembly.boards,
    customers.customers,
    drinks.glass,
    introDish,
    isPhonePortrait,
    modal,
    save.mode,
    screen,
    selectedCustomerUid,
  ]);

  // Day 1 skippable, replayable pointing-arrow tutorial (applies in BOTH modes on Day 1 only)
  const isCozyTutorialActive = isTutorialActive;
  const prevTutorialActiveRef = useRef(false);

  const showChefNowBanner = useCallback(() => {
    setTutorialCompleteBanner(true);
    if (tutorialBannerTimerRef.current) window.clearTimeout(tutorialBannerTimerRef.current);
    tutorialBannerTimerRef.current = window.setTimeout(() => {
      setTutorialCompleteBanner(false);
    }, 3400);
  }, []);

  // Automatically complete the short Day 1 guide after serving 2 guests with a warm banner
  useEffect(() => {
    if (
      save.day === 1 &&
      !save.tutorialSeen &&
      !tutorialReplayForced &&
      customers.servedToday >= 2
    ) {
      updateSave((prev) => (prev.tutorialSeen ? prev : { ...prev, tutorialSeen: true }));
      showChefNowBanner();
    }
  }, [customers.servedToday, save.day, save.tutorialSeen, showChefNowBanner, tutorialReplayForced, updateSave]);

  // Clear replay tutorial cleanly after 2 served during replay
  useEffect(() => {
    if (tutorialReplayForced && screen === 'playing' && !modal && !introDish) {
      prevTutorialActiveRef.current = true;
    } else if (prevTutorialActiveRef.current && !isTutorialActive && screen === 'playing' && !modal && !introDish) {
      prevTutorialActiveRef.current = false;
    }
  }, [introDish, isTutorialActive, modal, screen, tutorialReplayForced]);

  // Measure glowing target rect so the pointing arrow stays aligned across resizes & station pans
  const tutorialTargetId = isCozyTutorialActive ? nextStepHint?.targetId ?? null : null;
  useEffect(() => {
    if (!tutorialTargetId) {
      setTutorialRect(null);
      return;
    }
    let rafId = 0;
    const measure = () => {
      const el = document.getElementById(tutorialTargetId);
      if (!el) {
        setTutorialRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) {
        setTutorialRect(null);
        return;
      }
      setTutorialRect((prev) => {
        if (
          prev &&
          Math.abs(prev.left - r.left) < 1.5 &&
          Math.abs(prev.top - r.top) < 1.5 &&
          Math.abs(prev.width - r.width) < 1.5 &&
          Math.abs(prev.height - r.height) < 1.5
        ) {
          return prev;
        }
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      });
    };
    const tick = () => {
      measure();
      rafId = window.requestAnimationFrame(tick);
    };
    measure();
    const timer = window.setTimeout(measure, 320);
    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener('resize', measure);
    };
  }, [mobileTab, tutorialTargetId]);

  const handleSkipTutorial = useCallback(() => {
    soundEngine.playClick();
    setTutorialReplayForced(false);
    updateSave((s) => ({ ...s, tutorialSeen: true }));
    showChefNowBanner();
  }, [showChefNowBanner, updateSave]);

  const handleReplayTutorial = useCallback(() => {
    soundEngine.playClick();
    setTutorialReplayForced(true);
    updateSave((s) => ({ ...s, tutorialSeen: false }));
    setModal(null);
    setIntroDish(null);
    setScreen('playing');
  }, [updateSave]);

  const handleTriggerHintBurst = useCallback(() => {
    soundEngine.playClick();
    setHintBurstActive(true);
    if (hintBurstTimerRef.current) window.clearTimeout(hintBurstTimerRef.current);
    hintBurstTimerRef.current = window.setTimeout(() => {
      setHintBurstActive(false);
      hintBurstTimerRef.current = null;
    }, 4000);
  }, []);

  // Mobile attention pulses for each station button
  const searWindow = getSearWindow(save.upgrades);
  const grillNeedsAttention =
    grill.grillItems.some((g) => {
      const p = g.side === 1 ? g.side1Progress : g.side2Progress;
      return (g.type !== 'pork' || g.side === 2) && p >= searWindow[0];
    }) || nextStepHint?.station === 'grill';
  const boardNeedsAttention = nextStepHint?.station === 'board';
  const drinksNeedsAttention = nextStepHint?.station === 'drinks';

  // Start a new shift day OR continue an in-progress saved shift (prevents refresh coin farming)
  const startDay = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const curSave = saveRef.current;
    const up = curSave.upgrades;
    const isDay1 = curSave.day === 1;
    const isCozy = curSave.mode === 'cozy';
    const savedShift =
      curSave.activeShift && curSave.activeShift.day === curSave.day
        ? curSave.activeShift
        : null;

    autoServeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoServeTimersRef.current.clear();
    autoWrapTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoWrapTimersRef.current.clear();
    autoServedKeysRef.current.clear();
    setSelectedCustomerUid(null);
    setIsEndless(false);
    isEndlessRef.current = false;

    grill.resetGrill();
    // Day 2+ starts with hot fish curry gravy ready to serve
    assembly.resetAssembly(up, curSave.day >= 2 ? (isCozy ? 4 : 2) : 0);
    // Cozy starts with kettle ready so the first drink flows smoothly; Chef Day 1 teaches brewing
    const initialShots = isCozy
      ? 3
      : isDay1 && (!savedShift || savedShift.servedToday === 0)
      ? 0
      : 2;
    drinks.resetDrinks(up, initialShots);
    setIntroDish(null);
    setModal(null);
    lastAutoStationRef.current = null;

    if (savedShift) {
      customers.restoreShiftCustomers(savedShift);
      const target = getOrdersForDay(curSave.day);
      if (savedShift.servedToday >= target) {
        // Shift was already completed right before refresh — finalize cleanly without spawning extra orders
        customers.finishShift(
          savedShift.servedToday,
          savedShift.grossSales,
          savedShift.craftTips,
          savedShift.streakBonusTotal,
          savedShift.wasteCost,
          savedShift.perfectToday,
          savedShift.bestStreakToday,
          savedShift.itemsSold,
          savedShift.comboBonusTotal || 0,
          savedShift.specialBonusTotal || 0,
          savedShift.deliveryBonusTotal || 0,
          savedShift.festivalBonusTotal || 0,
          savedShift.freshCutBonusTotal || 0
        );
        return;
      }
      setMobileTab(isDay1 && savedShift.servedToday < 2 ? 'drinks' : 'grill');
      setScreen('playing');
      customers.spawnCustomer(isDay1 ? 1 : 0);
      showToast(`Continuing Day ${curSave.day} (${savedShift.servedToday}/${target} served)`, 2200);
      return;
    }

    customers.resetShiftCustomers();
    setMobileTab(isDay1 ? 'drinks' : 'grill');
    setScreen('playing');
    // Spawn first guest right away (center seat on Day 1 for warm focus)
    customers.spawnCustomer(isDay1 ? 1 : 0);
  }, [assembly, customers, drinks, grill, showToast]);

  const startSpecificLevel = useCallback(
    (level: number) => {
      const clamped = Math.min(MAP_TOTAL_LEVELS, Math.max(1, Math.floor(level)));
      const nextSave: SaveData = {
        ...saveRef.current,
        day: clamped,
        activeShift: null,
      };
      saveRef.current = nextSave;
      updateSave(() => nextSave);
      startDay();
    },
    [startDay, updateSave]
  );

  const startEndlessShift = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const curSave = saveRef.current;
    const up = curSave.upgrades;
    const isCozy = curSave.mode === 'cozy';

    autoServeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoServeTimersRef.current.clear();
    autoWrapTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoWrapTimersRef.current.clear();
    autoServedKeysRef.current.clear();
    setSelectedCustomerUid(null);

    grill.resetGrill();
    assembly.resetAssembly(up, isCozy ? 4 : 3);
    drinks.resetDrinks(up, 3);
    setIntroDish(null);
    setModal(null);
    lastAutoStationRef.current = null;

    setIsEndless(true);
    isEndlessRef.current = true;
    customers.resetShiftCustomers();
    setMobileTab('grill');
    setScreen('playing');
    customers.spawnCustomer(0);
    showToast(getUi(curSave.language).endlessTitle, 2000);
  }, [assembly, customers, drinks, grill, showToast]);

  const endEndlessShift = useCallback(() => {
    soundEngine.playClick();
    customers.endEndlessShift();
    setModal(null);
  }, [customers]);

  const handleClaimGoal = useCallback(
    (goalId: string) => {
      const goal = CHEF_GOALS.find((g) => g.id === goalId);
      if (!goal) return;
      let claimedNow = false;
      updateSave((prev) => {
        const stars = Object.values(prev.levelStars || {}).reduce<number>(
          (sum, v) => sum + (v || 0),
          0
        );
        const prog = getChefGoalProgress(goal, prev, stars);
        if (!prog.completed || prog.claimed) return prev;
        claimedNow = true;
        return {
          ...prev,
          coins: prev.coins + goal.rewardCoins,
          claimedGoals: { ...(prev.claimedGoals || {}), [goalId]: true },
        };
      });
      if (claimedNow) {
        soundEngine.playUpgrade();
        flashSaved();
        showToast(
          `${saveRef.current.language === 'km' ? goal.titleKm : goal.titleEn} +${goal.rewardCoins}¢!`,
          2200
        );
      }
    },
    [flashSaved, showToast, updateSave]
  );

  const handleDismissIntro = useCallback(
    (dishId: DishId) => {
      soundEngine.playClick();
      updateSave((prev) => ({
        ...prev,
        introSeenDishes: { ...prev.introSeenDishes, [dishId]: true },
      }));
      setIntroDish(null);
    },
    [updateSave]
  );

  // Shop upgrades
  const handleBuyUpgrade = useCallback(
    (id: string) => {
      const spec = UPGRADES.find((u) => u.id === id);
      if (!spec) return;
      const curLvl = saveRef.current.upgrades[id] || 0;
      if (curLvl >= spec.costs.length) return;
      const cost = spec.costs[curLvl];
      if (saveRef.current.coins < cost) {
        showToast(`Need ${cost}¢ for ${spec.name}`);
        return;
      }
      const nextUpgrades: Record<string, number> = {
        ...saveRef.current.upgrades,
        [id]: curLvl + 1,
      };
      // Advance ref synchronously so rapid consecutive purchases never drop earlier upgrades
      saveRef.current = {
        ...saveRef.current,
        coins: saveRef.current.coins - cost,
        upgrades: nextUpgrades,
      };
      updateSave((prev) => {
        const pLvl = prev.upgrades[id] || 0;
        if (pLvl >= spec.costs.length) return prev;
        const pCost = spec.costs[pLvl];
        if (prev.coins < pCost) return prev;
        return {
          ...prev,
          coins: prev.coins - pCost,
          upgrades: { ...prev.upgrades, [id]: pLvl + 1 },
        };
      });
      soundEngine.playUpgrade();
      if (id === 'double_board') {
        assembly.setBoards((prev) =>
          prev.length < getBoardCount(nextUpgrades) ? [...prev, createEmptyBoard(1)] : prev
        );
      }
      if (id === 'damascus_cleaver') {
        const cap = getPanCapacity(nextUpgrades);
        assembly.setBins((prev) =>
          prev.map((b) =>
            b.id === 'pate' ? b : { ...b, maxPortions: cap, portions: Math.min(cap, b.portions + 2) }
          )
        );
      }
      if (id === 'brass_brewer') {
        const bspec = getBrewerSpecs(nextUpgrades);
        drinks.setBrewer((prev) => ({
          ...prev,
          duration: bspec.durationMs,
          maxShots: bspec.maxShots,
        }));
      }
      const totalBought = Object.values(nextUpgrades).reduce((acc, v) => acc + v, 0);
      if (totalBought >= 3) unlockBadge('cart_artisan');
      flashSaved();
      showToast(`${spec.name} installed on your cart!`, 2000);
    },
    [assembly, drinks, flashSaved, showToast, unlockBadge, updateSave]
  );

  const clearShiftTimers = useCallback(() => {
    autoServeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoServeTimersRef.current.clear();
    autoWrapTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    autoWrapTimersRef.current.clear();
    autoServedKeysRef.current.clear();
    setSelectedCustomerUid(null);
    setHintBurstActive(false);
    setTutorialCompleteBanner(false);
    setIsEndless(false);
    isEndlessRef.current = false;
  }, []);

  const handleContinueActive = useCallback(() => {
    if (!saveStoreRef.current.activeSlotId) return;
    startDay();
  }, [startDay]);

  const handleBackToTitle = useCallback(() => {
    soundEngine.playClick();
    soundEngine.setFeverMode(false);
    clearShiftTimers();
    saveGlobalPrefs(extractGlobalPrefs(saveRef.current));
    const activeId = saveStoreRef.current.activeSlotId;
    if (activeId) {
      const nextStore = saveDataToSlot(saveStoreRef.current, activeId, saveRef.current);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
    }
    setGoalPopoverOpen(false);
    setOrderDrawerOpen(false);
    setCloseDrawerSeq((n) => n + 1);
    setModal(null);
    setIntroDish(null);
    setScreen('title');
  }, [clearShiftTimers]);

  const handleCreateNewGame = useCallback(
    (slotId: SaveSlotId, name: string, mode: GameMode) => {
      soundEngine.unlock();
      soundEngine.playClick();
      clearShiftTimers();
      setTutorialReplayForced(false);
      const prefs = extractGlobalPrefs(saveRef.current);
      saveGlobalPrefs(prefs);
      const nextStore = createNewSlot(
        saveStoreRef.current,
        slotId,
        name,
        mode,
        prefs.language,
        {
          muted: prefs.muted,
          volume: prefs.volume,
          ambienceVolume: prefs.ambienceVolume,
          musicVolume: prefs.musicVolume,
          reducedMotion: prefs.reducedMotion,
        }
      );
      const fresh = applyGlobalPrefs(
        nextStore.slots[String(slotId) as '1' | '2' | '3']!.data,
        prefs
      );
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
      saveRef.current = fresh;
      setSave(fresh);
      flashSaved();
      startDay();
    },
    [clearShiftTimers, flashSaved, startDay]
  );

  const handleLoadSlot = useCallback(
    (slotId: SaveSlotId) => {
      const record = saveStoreRef.current.slots[String(slotId) as '1' | '2' | '3'];
      if (!record) return;
      soundEngine.unlock();
      soundEngine.playClick();
      clearShiftTimers();
      setTutorialReplayForced(false);
      const prefs = extractGlobalPrefs(saveRef.current);
      saveGlobalPrefs(prefs);
      const syncedData = applyGlobalPrefs(record.data, prefs);
      const nextStore = saveDataToSlot(saveStoreRef.current, slotId, syncedData, record.name);
      persistSaveStore(nextStore);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
      saveRef.current = syncedData;
      setSave(syncedData);
      flashSaved();
      startDay();
    },
    [clearShiftTimers, flashSaved, startDay]
  );

  const handleRenameSlot = useCallback(
    (slotId: SaveSlotId, name: string) => {
      const nextStore = renameSlot(saveStoreRef.current, slotId, name);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
      flashSaved();
    },
    [flashSaved]
  );

  const handleDeleteSlot = useCallback(
    (slotId: SaveSlotId) => {
      const wasActive = saveStoreRef.current.activeSlotId === slotId;
      const nextStore = deleteSlot(saveStoreRef.current, slotId);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
      if (wasActive) {
        const nextActive = getActiveSlot(nextStore);
        const prefs = extractGlobalPrefs(saveRef.current);
        saveGlobalPrefs(prefs);
        const nextSave: SaveData = applyGlobalPrefs(
          nextActive ? nextActive.data : defaultSave(),
          prefs
        );
        saveRef.current = nextSave;
        setSave(nextSave);
        clearShiftTimers();
        setTutorialReplayForced(false);
        customers.resetShiftCustomers();
        if (screenRef.current === 'playing' || screenRef.current === 'paused') {
          setScreen('title');
        }
      }
      flashSaved();
    },
    [clearShiftTimers, customers, flashSaved]
  );

  const handleManualSave = useCallback(() => {
    soundEngine.playClick();
    saveGlobalPrefs(extractGlobalPrefs(saveRef.current));
    const targetSlot: SaveSlotId = saveStoreRef.current.activeSlotId || 1;
    const nextStore = saveDataToSlot(saveStoreRef.current, targetSlot, saveRef.current);
    saveStoreRef.current = nextStore;
    setSaveStore(nextStore);
    flashSaved();
    showToast(getUi(saveRef.current.language).manualSavedToast, 1800);
  }, [flashSaved, showToast]);

  const handleImportSaveCode = useCallback(
    (slotId: SaveSlotId, code: string): { ok: boolean; error?: string } => {
      const decoded = decodeSaveCode(code);
      if (!decoded.ok) {
        return { ok: false, error: decoded.error };
      }
      const prefs = extractGlobalPrefs(saveRef.current);
      saveGlobalPrefs(prefs);
      const syncedData = applyGlobalPrefs(decoded.data, prefs);
      const nextStore = saveDataToSlot(saveStoreRef.current, slotId, syncedData, decoded.name);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
      saveRef.current = syncedData;
      setSave(syncedData);
      flashSaved();
      return { ok: true };
    },
    [flashSaved]
  );

  const handleResetSave = useCallback(() => {
    clearShiftTimers();
    setTutorialReplayForced(false);
    const cur = saveRef.current;
    const fresh: SaveData = {
      ...defaultSave(),
      language: cur.language,
      muted: cur.muted,
      volume: cur.volume,
      ambienceVolume: cur.ambienceVolume,
      musicVolume: cur.musicVolume,
      reducedMotion: cur.reducedMotion,
    };
    const targetSlot = saveStoreRef.current.activeSlotId;
    if (targetSlot) {
      const nextStore = saveDataToSlot(saveStoreRef.current, targetSlot, fresh);
      saveStoreRef.current = nextStore;
      setSaveStore(nextStore);
    }
    saveRef.current = fresh;
    setSave(fresh);
    customers.resetShiftCustomers();
    setModal(null);
    setIntroDish(null);
    setScreen('title');
    flashSaved();
    showToast('Progress reset to Day 1');
  }, [clearShiftTimers, customers, flashSaved, showToast]);

  // Optional pointer drag-and-drop
  const handleStartDrag = useCallback((payload: DragPayload, e: React.PointerEvent) => {
    dragOriginRef.current = { x: e.clientX, y: e.clientY, payload };
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragOriginRef.current) return;
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      if (!activeDrag && Math.hypot(dx, dy) > 10) {
        setActiveDrag(dragOriginRef.current.payload);
      }
      if (activeDrag || Math.hypot(dx, dy) > 10) {
        setDragPos({ x: e.clientX, y: e.clientY });
      }
    };
    const onUp = (e: PointerEvent) => {
      const origin = dragOriginRef.current;
      dragOriginRef.current = null;
      if (!activeDrag || !origin) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const boardDrop = el?.closest('[data-drop-board]') as HTMLElement | null;
      const custDrop = el?.closest('[data-drop-customer]') as HTMLElement | null;

      if (activeDrag.kind === 'grill' && activeDrag.uid !== undefined && boardDrop) {
        const gItem = grill.grillItems.find((g) => g.uid === activeDrag.uid);
        if (gItem) grill.handleGrillSlotClick(gItem);
      } else if (activeDrag.kind === 'resting' && activeDrag.uid !== undefined && boardDrop) {
        const rItem = grill.restingItems.find((r) => r.uid === activeDrag.uid);
        const targetBoard = parseInt(boardDrop.dataset.dropBoard || '0', 10);
        if (rItem && assembly.placeCookedOntoBoard(rItem, targetBoard)) {
          grill.setRestingItems((prev) => prev.filter((r) => r.uid !== rItem.uid));
        }
      } else if (activeDrag.kind === 'board' && activeDrag.slotIndex !== undefined && custDrop) {
        const uid = parseInt(custDrop.dataset.dropCustomer || '0', 10);
        if (uid) customers.executeServe(uid, { kind: 'board', idx: activeDrag.slotIndex });
      } else if (activeDrag.kind === 'drink' && custDrop) {
        const uid = parseInt(custDrop.dataset.dropCustomer || '0', 10);
        if (uid) customers.executeServe(uid, { kind: 'drink' });
      }
      setActiveDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [activeDrag, assembly, customers, grill]);

  // Preserve keyboard shortcuts (G, S, C, Space, P, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey && e.shiftKey && key === 'h') || (e.altKey && key === 'h')) {
        e.preventDefault();
        setDebugHotspots((v) => !v);
        return;
      }
      if (key === 'escape') {
        if (introDish) handleDismissIntro(introDish);
        else if (modal) setModal(null);
        else if (orderDrawerOpen) {
          setCloseDrawerSeq((n) => n + 1);
          setOrderDrawerOpen(false);
        } else if (screen === 'playing') setScreen('paused');
        else if (screen === 'paused') setScreen('playing');
        return;
      }
      if (key === 'p' && (screen === 'playing' || screen === 'paused') && !modal && !introDish) {
        setScreen((s) => (s === 'playing' ? 'paused' : 'playing'));
        return;
      }
      if (screen !== 'playing' || modal || introDish) return;
      if (key === 'g') grill.handleAddRawToGrill('pork');
      else if (key === 'c') drinks.handleStartBrew();
      else if (key === 's' && unlockedFeatures.hasSteamer) {
        if (drinks.steamer.status === 'steaming') drinks.handleStartSteam();
        else if (drinks.steamer.portionsRemaining > 0) drinks.handleScoopRice();
        else drinks.handleStartSteam();
      } else if (key === ' ') {
        e.preventDefault();
        customers.handleRingBell();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [customers, drinks, grill, handleDismissIntro, introDish, modal, orderDrawerOpen, screen, unlockedFeatures.hasSteamer]);

  const isFestivalDay = !isEndless && isKhmerNewYearDay(save.day);
  const isMonsoonActive = isEndless
    ? customers.servedToday % 10 >= 6
    : isMonsoonLevel(save.day);
  isMonsoonRef.current = isMonsoonActive;
  const dailySpecial = getDailySpecial(save.day, save.mode, save.upgrades, save.seenDishes);
  const starTargets = getDayStarTargets(save.day);
  const targetOrders = starTargets.ordersTarget;
  const servedRatio = customers.servedToday / Math.max(1, targetOrders);
  const activeMusicTrack: MusicTrackId =
    screen === 'title' || screen === 'dayend' || isFestivalDay
      ? 'night'
      : servedRatio < 0.35
      ? 'morning'
      : servedRatio < 0.72
      ? 'golden'
      : 'night';

  useEffect(() => {
    soundEngine.setMusicTrack(activeMusicTrack);
  }, [activeMusicTrack]);

  const shiftProfit = customers.shiftNetProfit;
  const reachedStarsNow: 0 | 1 | 2 | 3 =
    shiftProfit >= starTargets.threeStarCoins
      ? 3
      : shiftProfit >= starTargets.twoStarCoins
      ? 2
      : shiftProfit >= starTargets.oneStarCoins || customers.servedToday >= targetOrders
      ? 1
      : 0;
  const liveStars =
    shiftProfit >= starTargets.threeStarCoins
      ? 3
      : shiftProfit >= starTargets.twoStarCoins
      ? 2
      : 1;
  const nextStarGoalCoins =
    shiftProfit < starTargets.twoStarCoins
      ? starTargets.twoStarCoins
      : starTargets.threeStarCoins;
  const ordersPct = Math.min(100, Math.round((customers.servedToday / Math.max(1, targetOrders)) * 100));
  const guideTargetId = effectiveHints ? nextStepHint?.targetId ?? null : null;
  const activeStation: StationTab | null =
    screen === 'playing' && !modal && !introDish
      ? nextStepHint && nextStepHint.station !== 'counter'
        ? nextStepHint.station
        : lastInteractedStation
      : null;

  // Mid-shift live star milestone celebration (1★, 2★, 3★)
  useEffect(() => {
    if (screen !== 'playing' || isEndless || customers.servedToday === 0) {
      prevEarnedStarsRef.current = reachedStarsNow;
      return;
    }
    if (reachedStarsNow > prevEarnedStarsRef.current && reachedStarsNow >= 1) {
      const tier = reachedStarsNow as 1 | 2 | 3;
      prevEarnedStarsRef.current = tier;
      soundEngine.playStarMilestone(tier);
      setJustLitStar(tier);
      setMilestoneBanner({
        kind: 'star',
        text: ui.starMilestoneBanner(tier),
        stars: tier,
        key: Date.now(),
      });
      if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
      milestoneTimerRef.current = window.setTimeout(() => {
        setMilestoneBanner(null);
        setJustLitStar(0);
      }, 1900);
    } else if (reachedStarsNow < prevEarnedStarsRef.current) {
      prevEarnedStarsRef.current = reachedStarsNow;
    }
  }, [customers.servedToday, isEndless, reachedStarsNow, screen, ui]);

  // Tuk-Tuk Fever activation burst banner
  useEffect(() => {
    if (screen !== 'playing') {
      prevFeverActiveRef.current = customers.isFeverActive;
      return;
    }
    if (customers.isFeverActive && !prevFeverActiveRef.current) {
      setMilestoneBanner({
        kind: 'fever',
        text: ui.feverBanner,
        key: Date.now() + 1,
      });
      if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
      milestoneTimerRef.current = window.setTimeout(() => {
        setMilestoneBanner(null);
      }, 2100);
    }
    prevFeverActiveRef.current = customers.isFeverActive;
  }, [customers.isFeverActive, screen, ui]);

  useEffect(() => {
    return () => {
      if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
    };
  }, []);

  const starMeterPct = Math.min(
    100,
    Math.max(0, Math.round((shiftProfit / Math.max(1, starTargets.threeStarCoins)) * 100))
  );
  const star2PipPct = Math.min(
    92,
    Math.max(28, Math.round((starTargets.twoStarCoins / Math.max(1, starTargets.threeStarCoins)) * 100))
  );

  return (
    <div
      className={`cart-shell ${save.language === 'km' ? 'khmer' : ''} ${
        isCozyTutorialActive ? 'has-tutorial-arrow' : ''
      } ${customers.isFeverActive ? 'is-fever' : ''} ${
        save.reducedMotion ? 'reduced-motion' : ''
      }`}
      data-reduced-motion={save.reducedMotion ? 'true' : undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Slim Top Bar: Day, Orders Goal, Live Star Targets, Coins, Sound, Pause */}
      <header className={`top-hud ${customers.isFeverActive ? 'is-fever' : ''}`}>
        <div className="hud-left">
          <span className="hud-brand">
            <Flame size={17} className="brand-ember" aria-hidden="true" />
            <span className="brand-name">Num Pang Rush</span>
          </span>
          <span className="hud-divider" aria-hidden="true" />
          <div className="hud-meta-line">
            {!isEndless && (
              <>
                <span className="hud-stat">{ui.dayLabel(save.day)}</span>
                <span className="hud-sep" aria-hidden="true">·</span>
              </>
            )}
            <span className="hud-stat">
              {isEndless
                ? `${customers.servedToday}`
                : `${customers.servedToday}/${targetOrders}`}
              <span className="hud-served-word">
                {' '}
                {save.language === 'km' ? 'បម្រើ' : 'served'}
              </span>
            </span>
          </div>

          <div className="hud-goal-wrap">
            <button
              type="button"
              className={`hud-goal-meter ${goalPopoverOpen ? 'open' : ''}`}
              onClick={() => setGoalPopoverOpen((v) => !v)}
              aria-expanded={goalPopoverOpen}
              aria-label={ui.starGoalTooltip}
              title={ui.starGoalTooltip}
            >
              <span className="hud-goal-coins">
                {shiftProfit >= starTargets.threeStarCoins
                  ? `${shiftProfit}¢`
                  : `${shiftProfit}/${nextStarGoalCoins}¢`}
              </span>
              <span className="star-meter-track" aria-hidden="true">
                <span className="star-meter-fill" style={{ width: `${starMeterPct}%` }} />
                <span
                  className={`star-meter-pip ${
                    customers.servedToday >= targetOrders || liveStars >= 1 ? 'reached' : ''
                  } ${justLitStar === 1 ? 'just-lit' : ''}`}
                  style={{ left: '12%' }}
                >
                  <Star size={10} fill="currentColor" />
                </span>
                <span
                  className={`star-meter-pip ${
                    shiftProfit >= starTargets.twoStarCoins ? 'reached' : ''
                  } ${justLitStar === 2 ? 'just-lit' : ''}`}
                  style={{ left: `${star2PipPct}%` }}
                >
                  <Star size={10} fill="currentColor" />
                </span>
                <span
                  className={`star-meter-pip ${
                    shiftProfit >= starTargets.threeStarCoins ? 'reached' : ''
                  } ${justLitStar === 3 ? 'just-lit' : ''}`}
                  style={{ left: '100%' }}
                >
                  <Star size={10} fill="currentColor" />
                </span>
              </span>
            </button>

            {goalPopoverOpen && (
              <div className="goal-popover" role="region" aria-label={ui.shiftGoalHeading(save.day)}>
                <div className="goal-pop-head">
                  <Target size={15} aria-hidden="true" />
                  <strong>{ui.shiftGoalHeading(save.day)}</strong>
                </div>

                <div className="goal-pop-orders">
                  <div className="goal-pop-row">
                    <span>{ui.ordersGoalLine(customers.servedToday, targetOrders)}</span>
                    <strong>{ui.shiftProfitLine(shiftProfit)}</strong>
                  </div>
                  <div className="goal-progress-track" aria-hidden="true">
                    <div className="goal-progress-fill" style={{ width: `${ordersPct}%` }} />
                  </div>
                </div>

                <div className="goal-star-list">
                  <div className={`goal-star-row ${customers.servedToday >= targetOrders ? 'reached' : ''}`}>
                    <span className="goal-star-pips">★</span>
                    <span>{ui.star1Target}</span>
                    {customers.servedToday >= targetOrders && <Check size={14} aria-hidden="true" />}
                  </div>
                  <div className={`goal-star-row ${shiftProfit >= starTargets.twoStarCoins ? 'reached' : ''}`}>
                    <span className="goal-star-pips">★★</span>
                    <span>{ui.star2Target(starTargets.twoStarCoins)}</span>
                    {shiftProfit >= starTargets.twoStarCoins && <Check size={14} aria-hidden="true" />}
                  </div>
                  <div className={`goal-star-row ${shiftProfit >= starTargets.threeStarCoins ? 'reached' : ''}`}>
                    <span className="goal-star-pips">★★★</span>
                    <span>{ui.star3Target(starTargets.threeStarCoins)}</span>
                    {shiftProfit >= starTargets.threeStarCoins && <Check size={14} aria-hidden="true" />}
                  </div>
                </div>

                <div className="goal-special-row">
                  <PaintedDishPreview dishId={dailySpecial} size={28} />
                  <div className="goal-special-meta">
                    <span className="goal-special-kicker">{ui.dailySpecialLabel}</span>
                    <strong>{DISH_SPECS[dailySpecial].shortName}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {isEndless && (
            <span className="hud-endless-chip" title={ui.endlessTitle}>
              <Moon size={12} aria-hidden="true" />
              <span>{ui.endlessHudChip}</span>
            </span>
          )}

          {isMonsoonActive && (
            <span className="hud-monsoon-chip" title={ui.monsoonBanner}>
              <CloudRain size={12} aria-hidden="true" />
              <span>{ui.monsoonShort}</span>
            </span>
          )}

          {isFestivalDay && (
            <span className="hud-festival-chip" title={ui.festivalBanner}>
              <span>{ui.festivalShort}</span>
            </span>
          )}

          {customers.isRushHourActive && (
            <span className="hud-rush-chip" title={ui.rushHourBanner}>
              <Flame size={12} aria-hidden="true" />
              <span>{ui.rushHourShort}</span>
            </span>
          )}

          {customers.isFeverActive ? (
            <span className="hud-fever-chip" role="status" aria-live="polite">
              <Sparkles size={12} aria-hidden="true" />
              <span>
                {ui.feverShort} · {Math.ceil(customers.feverRemainingMs / 1000)}s
              </span>
            </span>
          ) : customers.quickCombo >= 2 ? (
            <span className="hud-quick-combo" title={ui.feverMeterLabel}>
              {ui.quickComboBadge(customers.quickCombo)}
            </span>
          ) : (
            customers.streak >= 2 && (
              <span className="hud-streak" title="Consecutive Great/Perfect dishes">
                {ui.streakLabel(customers.streak)}
              </span>
            )
          )}
        </div>

        <div className="hud-right">
          {(save.upgrades.tip_jar || 0) >= 1 && (
            <span
              className="hud-tipjar-chip"
              title={`${ui.tipJarLabel} +${(save.upgrades.tip_jar || 0) >= 2 ? 40 : 20}%`}
              aria-label={`${ui.tipJarLabel} +${(save.upgrades.tip_jar || 0) >= 2 ? 40 : 20}%`}
            >
              <Sparkles size={12} aria-hidden="true" />
              <span>+{(save.upgrades.tip_jar || 0) >= 2 ? 40 : 20}%</span>
            </span>
          )}

          {savedIndicator && (
            <span className="hud-saved-chip" role="status" aria-live="polite">
              <Check size={12} aria-hidden="true" />
              <span>{ui.savedChipLabel}</span>
            </span>
          )}

          <span
            className={`hud-coins ${customers.hudCoinsPopping ? 'coin-pop' : ''}`}
            aria-label={`${save.coins} coins`}
          >
            <Coins size={16} aria-hidden="true" />
            <strong>{save.coins}¢</strong>
          </span>

          {screen === 'playing' && save.hintsEnabled && (
            <button
              type="button"
              className={`hud-icon-btn hud-hint-btn ${hintBurstActive ? 'is-hinting' : ''}`}
              onClick={handleTriggerHintBurst}
              aria-label={ui.hintBtnAria}
              title={ui.hintBtnAria}
            >
              <HelpCircle size={19} />
            </button>
          )}

          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => updateSave((s) => ({ ...s, muted: !s.muted }))}
            aria-label={save.muted ? ui.unmuteSound : ui.muteSound}
            title={save.muted ? ui.unmuteSound : ui.muteSound}
          >
            {save.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {screen === 'playing' && (
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => setScreen('paused')}
              aria-label={ui.pauseTitle}
              title={`${ui.pauseTitle} (P)`}
            >
              <Pause size={18} />
            </button>
          )}

          {screen === 'playing' && (
            <button
              type="button"
              className="hud-icon-btn hud-home-btn"
              onClick={handleBackToTitle}
              aria-label={ui.homeBtnTitle}
              title={ui.homeBtnTitle}
            >
              <Home size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {screen === 'playing' && (customers.feverMeter > 0 || customers.isFeverActive) && (
          <div
            className={`hud-fever-strip ${customers.isFeverActive ? 'active' : ''}`}
            aria-label={ui.feverMeterLabel}
          >
            <div
              className="hud-fever-fill"
              style={{
                width: `${
                  customers.isFeverActive
                    ? Math.round((customers.feverRemainingMs / 15000) * 100)
                    : customers.feverMeter
                }%`,
              }}
            />
          </div>
        )}
      </header>

      {/* One Continuous First-Person Street Cart Scene: Upper 42% Customers, Lower 58% Counter */}
      <main className="cart-scene" onClick={() => goalPopoverOpen && setGoalPopoverOpen(false)}>
        <CustomerCounter
          customers={customers.customers}
          streetQueue={customers.streetQueue}
          decorLevel={save.upgrades.night_decor || 0}
          cartName={getActiveSlot(saveStore)?.name}
          festiveDecorLevel={save.upgrades.festive_decor || 0}
          helperLevel={save.upgrades.helper_restock || 0}
          helperPulseAt={helperPulseAt}
          isFestivalDay={isFestivalDay}
          isMonsoonActive={isMonsoonActive}
          extraSeatUnlocked={(save.upgrades.extra_seat || 0) >= 1}
          mode={save.mode}
          language={save.language}
          day={save.day}
          servedToday={customers.servedToday}
          paused={screen !== 'playing' || Boolean(modal) || Boolean(introDish) || isPhonePortrait}
          reducedMotion={Boolean(save.reducedMotion)}
          bellRinging={customers.bellRinging}
          activeDrag={activeDrag}
          boards={assembly.boards}
          glass={drinks.glass}
          hintsEnabled={effectiveHints}
          nextStepHint={nextStepHint}
          isRushHourActive={customers.isRushHourActive}
          selectedCustomerUid={selectedCustomerUid}
          onSelectCustomer={setSelectedCustomerUid}
          onExpandedOrderChange={setOrderDrawerOpen}
          closeDrawerTrigger={closeDrawerSeq}
          onServeCustomerClick={customers.handleServeCustomerClick}
          onRingBell={customers.handleRingBell}
          onShowToast={showToast}
          showTutorialSkip={isCozyTutorialActive}
          onSkipTutorial={handleSkipTutorial}
          counterCoins={customers.counterCoins}
          onCollectCounterCoin={customers.collectCounterCoin}
          isFeverActive={customers.isFeverActive}
        />

        {/* Open 3/4 Honey-Teak Wooden Worktop: Direct-Tap Props & Large Central Dish */}
        <div className={`cart-counter-surface mobile-active-${mobileTab}`}>
          <div
            className={`counter-workbench ${debugHotspots ? 'debug-hotspots' : ''}`}
            onClickCapture={handleWorkbenchTapCapture}
          >
            <div
              className={`station-overlay-layer col-grill ${
                activeStation
                  ? activeStation === 'grill'
                    ? 'is-focused'
                    : 'is-dimmed'
                  : ''
              }`}
              onPointerDownCapture={() => setLastInteractedStation('grill')}
            >
              <GrillStation
                day={save.day}
                mode={save.mode}
                language={save.language}
                upgrades={save.upgrades}
                customers={customers.customers}
                unlocked={unlockedFeatures}
                grillItems={grill.grillItems}
                restingItems={grill.restingItems}
                stokedRemainingMs={grill.stokedRemainingMs}
                sizzleBurstAt={grill.sizzleBurstAt}
                guideTargetId={guideTargetId}
                debugHotspots={debugHotspots}
                onAddRawToGrill={grill.handleAddRawToGrill}
                onGlazePork={grill.handleGlazePork}
                onStokeCoals={grill.handleStokeCoals}
                onGrillSlotClick={grill.handleGrillSlotClick}
                onTrashGrillItem={grill.handleTrashGrillItem}
                onRestingItemClick={grill.handleRestingItemClick}
                onTrashRestingItem={grill.handleTrashRestingItem}
                onStartDrag={handleStartDrag}
              />
            </div>

            <div
              className={`station-overlay-layer col-board ${
                activeStation
                  ? activeStation === 'board'
                    ? 'is-focused'
                    : 'is-dimmed'
                  : ''
              }`}
              onPointerDownCapture={() => setLastInteractedStation('board')}
            >
              <CuttingAssemblyStation
                day={save.day}
                mode={save.mode}
                language={save.language}
                upgrades={save.upgrades}
                customers={customers.customers}
                selectedCustomerUid={selectedCustomerUid}
                unlocked={unlockedFeatures}
                bins={assembly.bins}
                boards={assembly.boards}
                boardHistory={assembly.boardHistory}
                activeBoardIndex={assembly.activeBoardIndex}
                gravyPot={assembly.gravyPot}
                gravyConfirmArmed={assembly.gravyConfirmArmed}
                activeDrag={activeDrag}
                guideTargetId={guideTargetId}
                debugHotspots={debugHotspots}
                onSelectBoard={assembly.setActiveBoardIndex}
                onUsePrepPan={assembly.handleUsePrepPan}
                onUseCozyVeggies={assembly.handleUseCozyVeggies}
                onPlaceBase={assembly.handlePlaceBase}
                onPlaceNoodles={assembly.handlePlaceNoodles}
                onAddNbcVeggies={assembly.handleAddNbcVeggies}
                onGravyPotClick={assembly.handleGravyPotClick}
                onSplitBread={assembly.handleSplitBread}
                onSpreadPateSwipe={assembly.handleSpreadPateSwipe}
                onDrizzleSauce={assembly.handleDrizzleSauce}
                onDrizzleCoconut={assembly.handleDrizzleCoconut}
                onWrapSandwich={assembly.handleWrapSandwich}
                onUndoBoard={assembly.handleUndoBoard}
                onClearBoard={assembly.handleClearBoard}
                onQuickServeBoard={customers.handleQuickServeBoard}
                onShowToast={showToast}
                onStartDrag={handleStartDrag}
              />
            </div>

            <div
              className={`station-overlay-layer col-drinks ${
                activeStation
                  ? activeStation === 'drinks'
                    ? 'is-focused'
                    : 'is-dimmed'
                  : ''
              }`}
              onPointerDownCapture={() => setLastInteractedStation('drinks')}
            >
              <DrinkSteamerStation
                day={save.day}
                language={save.language}
                upgrades={save.upgrades}
                customers={customers.customers}
                unlocked={unlockedFeatures}
                brewer={drinks.brewer}
                glass={drinks.glass}
                glasses={drinks.glasses}
                activeGlassIndex={drinks.activeGlassIndex}
                onSelectGlassSlot={drinks.selectGlassSlot}
                steamer={drinks.steamer}
                perfectPourAt={drinks.perfectPourAt}
                kettleConfirmArmed={drinks.kettleConfirmArmed}
                steamerConfirmArmed={drinks.steamerConfirmArmed}
                guideTargetId={guideTargetId}
                debugHotspots={debugHotspots}
                onStartBrew={drinks.handleStartBrew}
                onPlaceGlass={drinks.handlePlaceGlass}
                onStartMilkPour={drinks.handleStartMilkPour}
                onEndMilkPour={drinks.handleEndMilkPour}
                onAddIce={drinks.handleAddIce}
                onPourEspresso={drinks.handlePourEspresso}
                onPourTea={drinks.handlePourTea}
                onPressSugarcane={drinks.handlePressSugarcane}
                onSqueezeLime={drinks.handleSqueezeLime}
                onStirCoffee={drinks.handleStirCoffee}
                onClearDrink={drinks.handleClearDrink}
                onQuickServeDrink={customers.handleQuickServeDrink}
                onStartSteam={drinks.handleStartSteam}
                onScoopRice={drinks.handleScoopRice}
                dailySpecial={dailySpecial}
                onShowSpecialInfo={() =>
                  showToast(
                    ui.dailySpecialInfoToast(
                      DISH_SPECS[dailySpecial].shortName,
                      DAILY_SPECIAL_BONUS
                    ),
                    2400
                  )
                }
                onShowToast={showToast}
                onStartDrag={handleStartDrag}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Portrait Bottom Navigation with Attention Pulses */}
      <nav className="mobile-station-nav" aria-label="Switch cooking station">
        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'grill' ? 'active' : ''} ${
            grillNeedsAttention && mobileTab !== 'grill' ? 'needs-attention' : ''
          }`}
          onClick={() => setMobileTab('grill')}
        >
          <Flame size={20} aria-hidden="true" />
          <span>{ui.tabGrill}</span>
          {grillNeedsAttention && mobileTab !== 'grill' && <span className="attn-dot" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'board' ? 'active' : ''} ${
            boardNeedsAttention && mobileTab !== 'board' ? 'needs-attention' : ''
          }`}
          onClick={() => setMobileTab('board')}
        >
          <UtensilsCrossed size={20} aria-hidden="true" />
          <span>{ui.tabBoard}</span>
          {boardNeedsAttention && mobileTab !== 'board' && <span className="attn-dot" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'drinks' ? 'active' : ''} ${
            drinksNeedsAttention && mobileTab !== 'drinks' ? 'needs-attention' : ''
          }`}
          onClick={() => setMobileTab('drinks')}
        >
          <Coffee size={20} aria-hidden="true" />
          <span>{ui.tabDrinks}</span>
          {drinksNeedsAttention && mobileTab !== 'drinks' && <span className="attn-dot" />}
        </button>
      </nav>

      {/* Flying Ingredient-to-Dish Arc Particle Layer */}
      {flyingIngredients.length > 0 && (
        <div className="flying-ingredient-layer" aria-hidden="true">
          {flyingIngredients.map((item) => (
            <div
              key={item.id}
              className="flying-ingredient-sprite"
              style={
                {
                  left: `${item.fromX}px`,
                  top: `${item.fromY}px`,
                  '--fly-dx': `${item.dx}px`,
                  '--fly-dy': `${item.dy}px`,
                } as React.CSSProperties
              }
            >
              <img src={item.imgSrc} alt="" draggable={false} />
            </div>
          ))}
        </div>
      )}

      {/* Served Dish Slide-to-Customer Layer */}
      {customers.dishFlights.length > 0 && (
        <div className="served-dish-flight-layer" aria-hidden="true">
          {customers.dishFlights.map((f) => (
            <div
              key={f.id}
              className="served-dish-flight"
              style={
                {
                  left: `${f.fromX}px`,
                  top: `${f.fromY}px`,
                  '--dish-dx': `${f.dx}px`,
                  '--dish-dy': `${f.dy}px`,
                } as React.CSSProperties
              }
            >
              <PaintedDishPreview dishId={f.dishId} size={68} />
            </div>
          ))}
        </div>
      )}

      {/* Compact floating +coins payout & celebratory bonus tags near served customer (< 1s, never blocks taps) */}
      {customers.serveCoinFloats.length > 0 && (
        <div className="serve-coin-float-layer" aria-hidden="true">
          {customers.serveCoinFloats.map((f) => (
            <div
              key={f.id}
              className="serve-coin-float"
              style={{ left: `${f.x}px`, top: `${f.y}px` }}
            >
              {f.tags && f.tags.length > 0 && (
                <div className="serve-coin-tags">
                  {f.tags.map((tag) => (
                    <span key={tag.label} className={`serve-coin-badge tone-${tag.tone}`}>
                      {tag.label}
                    </span>
                  ))}
                </div>
              )}
              <span className="serve-coin-amt">+{f.amount}¢</span>
            </div>
          ))}
        </div>
      )}

      {/* Flying Gold Coins Particle Layer aimed directly at HUD Coin Total */}
      {customers.flyingCoins.length > 0 && (
        <div className="flying-coins-layer" aria-hidden="true">
          {customers.flyingCoins.map((c) => (
            <div
              key={c.id}
              className="flying-coin"
              style={
                {
                  left: `${c.fromX}px`,
                  top: `${c.fromY}px`,
                  animationDelay: `${c.delayMs}ms`,
                  '--coin-dx': `${c.dx}px`,
                  '--coin-dy': `${c.dy}px`,
                } as React.CSSProperties
              }
            >
              <Coins size={18} />
            </div>
          ))}
        </div>
      )}

      {/* Warm Day 1 Tutorial Completion Banner */}
      {tutorialCompleteBanner && (
        <div className="chef-now-banner" role="status" aria-live="polite">
          <Star size={18} fill="#FFD447" stroke="#6E3B00" aria-hidden="true" />
          <span>{ui.tutorialChefNowBanner}</span>
          <Star size={18} fill="#FFD447" stroke="#6E3B00" aria-hidden="true" />
        </div>
      )}

      {/* Non-blocking Mid-Shift Star Milestone & Tuk-Tuk Fever Burst Banner */}
      {screen === 'playing' && milestoneBanner && !tutorialCompleteBanner && (
        <div
          key={milestoneBanner.key}
          className={`hud-milestone-banner kind-${milestoneBanner.kind}`}
          role="status"
          aria-live="polite"
        >
          {milestoneBanner.kind === 'star' ? (
            <span className="milestone-stars" aria-hidden="true">
              {Array.from({ length: milestoneBanner.stars || 1 }).map((_, idx) => (
                <Star key={idx} size={15} fill="#FFE66D" stroke="#6E3B00" />
              ))}
            </span>
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          <span>{milestoneBanner.text}</span>
        </div>
      )}

      {/* Friendly Toast Reason Bar */}
      {toast && (
        <div className="kitchen-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {/* Day 1 Cozy Pointing-Arrow Tutorial (anchored inside top-right icon corner so it NEVER covers labels) */}
      {isCozyTutorialActive && tutorialRect && (
        <div
          className="cozy-tutorial-pointer"
          aria-hidden="true"
          style={{
            left: `${Math.min(
              Math.max(18, tutorialRect.left + tutorialRect.width - 13),
              window.innerWidth - 16
            )}px`,
            top: `${Math.max(46, tutorialRect.top + 1)}px`,
          }}
        >
          <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
            <path
              d="M14 3v16m0 0-6-6m6 6 6-6"
              stroke="#211207"
              strokeWidth="6.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14 3v16m0 0-6-6m6 6 6-6"
              stroke="#FFD36E"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Optional Drag Ghost */}
      {activeDrag && (
        <div
          className="drag-ghost-pill"
          style={{
            transform: `translate3d(${dragPos.x}px, ${dragPos.y}px, 0) translate(-50%, -120%)`,
          }}
        >
          {activeDrag.label}
        </div>
      )}

      {/* Title, New Dish Intro, Pause, Thermal Receipt, Illustrated Shop, Codex & Badges */}
      <Modals
        screen={screen}
        modal={modal}
        introDish={introDish}
        save={save}
        shiftStats={customers.shiftStats}
        onStartDay={startDay}
        onResume={() => setScreen('playing')}
        onOpenModal={setModal}
        onCloseModal={() => setModal(null)}
        onDismissIntro={handleDismissIntro}
        onBackToTitle={handleBackToTitle}
        onSetMode={(mode: GameMode) => updateSave((s) => ({ ...s, mode }))}
        onSetLanguage={(language: LanguageCode) => updateSave((s) => ({ ...s, language }))}
        onToggleMute={() => updateSave((s) => ({ ...s, muted: !s.muted }))}
        onVolumeChange={(v: number) =>
          updateSave((s) => ({
            ...s,
            volume: v,
            muted: s.muted && v > 0.01 ? false : s.muted,
          }))
        }
        onAmbienceVolumeChange={(v: number) =>
          updateSave((s) => ({
            ...s,
            ambienceVolume: v,
            muted: s.muted && v > 0.01 ? false : s.muted,
          }))
        }
        onMusicVolumeChange={(v: number) =>
          updateSave((s) => ({
            ...s,
            musicVolume: v,
            muted: s.muted && v > 0.01 ? false : s.muted,
          }))
        }
        activeTrack={activeMusicTrack}
        onToggleHints={() =>
          updateSave((s) => ({ ...s, hintsEnabled: !s.hintsEnabled }))
        }
        onToggleExtraPatience={(day) => {
          const key = String(day);
          updateSave((s) => ({
            ...s,
            extraPatienceDays: {
              ...(s.extraPatienceDays || {}),
              [key]: !s.extraPatienceDays?.[key],
            },
          }));
        }}
        debugHotspots={debugHotspots}
        onToggleDebugHotspots={() => setDebugHotspots((v) => !v)}
        onBuyUpgrade={handleBuyUpgrade}
        onReplayTutorial={handleReplayTutorial}
        onSelectLevel={startSpecificLevel}
        onRetryLevel={startSpecificLevel}
        isEndless={isEndless}
        onStartEndless={startEndlessShift}
        onEndEndless={endEndlessShift}
        onClaimGoal={handleClaimGoal}
        onResetSave={handleResetSave}
        saveStore={saveStore}
        activeSlotId={saveStore.activeSlotId}
        onContinueActive={handleContinueActive}
        onCreateNewGame={handleCreateNewGame}
        onLoadSlot={handleLoadSlot}
        onRenameSlot={handleRenameSlot}
        onDeleteSlot={handleDeleteSlot}
        onManualSave={handleManualSave}
        onImportSaveCode={handleImportSaveCode}
        onToggleReducedMotion={() =>
          updateSave((s) => ({ ...s, reducedMotion: !s.reducedMotion }))
        }
        onShowToast={showToast}
      />

      {/* Friendly Portrait Phone Rotate Overlay (auto-pauses & auto-resumes in landscape) */}
      {isPhonePortrait && (screen === 'playing' || screen === 'paused') && (
        <div
          className="rotate-phone-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rotate-phone-title"
        >
          <div className="rotate-phone-card">
            <svg
              className="rotate-phone-icon"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="18"
                y="8"
                width="28"
                height="48"
                rx="6"
                stroke="#F2B134"
                strokeWidth="3.2"
                fill="rgba(242, 177, 52, 0.12)"
              />
              <circle cx="32" cy="49" r="2.4" fill="#F2B134" />
              <path
                d="M11 26c1.8-8.5 8.5-15.2 17-17"
                stroke="#FBF2DE"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="3 4"
              />
              <path
                d="M53 38c-1.8 8.5-8.5 15.2-17 17"
                stroke="#FBF2DE"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
            <h2 id="rotate-phone-title">{ui.rotateTitle}</h2>
            <p>{ui.rotateBody}</p>
          </div>
        </div>
      )}
    </div>
  );
}
