import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bike,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Citrus,
  Clock,
  Coffee,
  Egg,
  Flame,
  HandPlatter,
  Leaf,
  Lightbulb,
  Snowflake,
  Soup,
  Sparkles,
  Star,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CUSTOMER_PORTRAITS } from '../data/customerPortraits';
import { DISH_SPECS, MODIFIER_META, REGULARS, getFriendshipLevel } from '../data/culinaryCatalog';
import { getCustomerSpeechLine, getUi } from '../data/i18n';
import {
  boardMatchesDish,
  evaluateOrderReadiness,
  evaluateSingleItemReadiness,
  formatMissingItems,
  getUnservedOrderItems,
  isDrinkDish,
} from '../engine/craftEvaluator';
import type {
  ActiveCustomer,
  CounterCoinPile,
  CustomerMood,
  DishId,
  DragPayload,
  DrinkGlassState,
  FoodBoardState,
  GameMode,
  LanguageCode,
  NextStepHint,
  OrderModifier,
  QueuedCustomer,
} from '../types/game';
import { getDistrictForLevel } from '../data/phnomPenhMap';
import { formatCartSignName } from '../data/saveStore';
import { CustomerPortrait } from './CustomerPortrait';
import { DistrictLandmark } from './DistrictLandmark';
import { DishStepIconSvg, JasminePotSvg } from './FoodArtSvg';
import { PaintedDishPreview } from './PaintedFoodArt';
import { StreetBackdropCanvas } from './StreetBackdropCanvas';

function getStepIconKey(
  stepKey: string,
  dishId: DishId,
  modifiers?: OrderModifier[]
): string {
  switch (stepKey) {
    case 'bread':
      return 'bread';
    case 'pate':
      return 'pate';
    case 'pork':
      return 'pork';
    case 'egg':
      return 'egg';
    case 'pickles':
      return 'pickles';
    case 'herbs':
      return 'herbs';
    case 'chili':
      return 'chili';
    case 'veggies':
      return modifiers?.includes('no_chili') ? 'veggies_no_chili' : 'veggies';
    case 'veg':
      return dishId === 'num_banh_chok'
        ? 'nbc_veg'
        : modifiers?.includes('no_chili')
        ? 'veggies_no_chili'
        : 'veggies';
    case 'sauce':
      return 'sauce';
    case 'wrap':
      return 'wrap';
    case 'bowl':
      return dishId === 'num_banh_chok' ? 'noodle_bowl' : 'bowl';
    case 'noodles':
      return 'noodles';
    case 'gravy':
      return 'gravy_pot';
    case 'rice':
      return dishId === 'bai_sach_chrouk' ? 'plate' : 'steamer';
    case 'mango':
      return 'mango';
    case 'coco':
      return 'coconut';
    case 'sweet':
      return dishId === 'lime_tea' ? 'syrup' : 'milk';
    case 'ice':
      return 'ice';
    case 'brew':
      return dishId === 'lime_tea' ? 'tea' : 'espresso';
    case 'lime':
      return 'lime';
    default:
      return 'plate';
  }
}

interface CustomerCounterProps {
  customers: ActiveCustomer[];
  streetQueue: QueuedCustomer[];
  decorLevel: number;
  cartName?: string;
  festiveDecorLevel?: number;
  helperLevel?: number;
  helperPulseAt?: number;
  isFestivalDay?: boolean;
  isMonsoonActive?: boolean;
  extraSeatUnlocked?: boolean;
  mode: GameMode;
  language: LanguageCode;
  day: number;
  servedToday: number;
  paused: boolean;
  bellRinging: boolean;
  activeDrag: DragPayload | null;
  boards: FoodBoardState[];
  glass: DrinkGlassState;
  hintsEnabled: boolean;
  nextStepHint: NextStepHint | null;
  isRushHourActive?: boolean;
  selectedCustomerUid?: number | null;
  onSelectCustomer?: (uid: number) => void;
  onExpandedOrderChange?: (open: boolean) => void;
  closeDrawerTrigger?: number;
  onServeCustomerClick: (uid: number) => void;
  onRingBell: () => void;
  onShowToast: (msg: string, ms?: number) => void;
  showTutorialSkip?: boolean;
  onSkipTutorial?: () => void;
  counterCoins?: CounterCoinPile[];
  onCollectCounterCoin?: (pileId: number, x?: number, y?: number) => void;
  isFeverActive?: boolean;
  reducedMotion?: boolean;
}

const QUEUE_SLOTS = [
  { leftPct: 45, bottomPx: 44, scale: 0.64, opacity: 0.92, zIndex: 3 },
  { leftPct: 58, bottomPx: 50, scale: 0.56, opacity: 0.82, zIndex: 2 },
  { leftPct: 70, bottomPx: 55, scale: 0.49, opacity: 0.72, zIndex: 1 },
  { leftPct: 86, bottomPx: 58, scale: 0.44, opacity: 0, zIndex: 0 },
];

function TakeoutFoodBagSvg(): React.ReactElement {
  return (
    <svg
      className="takeout-bag-svg"
      viewBox="0 0 56 64"
      width="44"
      height="50"
      aria-hidden="true"
    >
      {/* Twisted kraft twine handle */}
      <path
        d="M19 19 C19 8, 37 8, 37 19"
        fill="none"
        stroke="#5c3618"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M20 19 C20 10, 36 10, 36 19"
        fill="none"
        stroke="#c99559"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Warm kraft paper bag body */}
      <path
        d="M10 18 L46 18 L50 57 C50 59.5 48 61 45.5 61 L10.5 61 C8 61 6 59.5 6 57 Z"
        fill="#d49f63"
        stroke="#6d401b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Folded top cuff */}
      <path
        d="M9 18 L47 18 L46 26 L10 26 Z"
        fill="#e3b67c"
        stroke="#7a4920"
        strokeWidth="1.4"
      />
      {/* Side gusset shadow */}
      <path d="M40 26 L46 26 L49 58 L41 59 Z" fill="rgba(92, 50, 18, 0.22)" />
      {/* Hand-stamped Phnom Penh red-gold lantern seal */}
      <circle cx="27" cy="43" r="8.5" fill="#9e2a0e" opacity="0.88" />
      <circle cx="27" cy="43" r="5.5" fill="none" stroke="#ffd87a" strokeWidth="1.3" />
      <circle cx="27" cy="43" r="2.2" fill="#ffd87a" />
    </svg>
  );
}

function CounterCoinStackSvg(): React.ReactElement {
  return (
    <svg className="counter-coin-svg" viewBox="0 0 54 40" width="44" height="33" aria-hidden="true">
      <defs>
        <linearGradient id="cgGoldTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7b8" />
          <stop offset="45%" stopColor="#ffd447" />
          <stop offset="100%" stopColor="#e58e12" />
        </linearGradient>
        <linearGradient id="cgGoldRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="27" cy="35.5" rx="22" ry="4.5" fill="rgba(54, 24, 6, 0.36)" />
      {/* Back stack */}
      <g transform="translate(8, 0)">
        <ellipse cx="24" cy="30" rx="11" ry="4.8" fill="url(#cgGoldRim)" stroke="#78350f" strokeWidth="1.1" />
        <ellipse cx="24" cy="27.5" rx="11" ry="4.8" fill="url(#cgGoldTop)" stroke="#92400e" strokeWidth="1.1" />
        <ellipse cx="24" cy="23.5" rx="11" ry="4.8" fill="url(#cgGoldRim)" stroke="#78350f" strokeWidth="1.1" />
        <ellipse cx="24" cy="21" rx="11" ry="4.8" fill="url(#cgGoldTop)" stroke="#92400e" strokeWidth="1.1" />
        <ellipse cx="24" cy="17" rx="11" ry="4.8" fill="url(#cgGoldRim)" stroke="#78350f" strokeWidth="1.1" />
        <ellipse cx="24" cy="14.5" rx="11" ry="4.8" fill="url(#cgGoldTop)" stroke="#92400e" strokeWidth="1.1" />
        <ellipse cx="22" cy="13.5" rx="5.5" ry="1.8" fill="#fffbeb" opacity="0.72" />
      </g>
      {/* Front stack */}
      <g transform="translate(-5, 3)">
        <ellipse cx="22" cy="29" rx="11.5" ry="5" fill="url(#cgGoldRim)" stroke="#78350f" strokeWidth="1.1" />
        <ellipse cx="22" cy="26.5" rx="11.5" ry="5" fill="url(#cgGoldTop)" stroke="#92400e" strokeWidth="1.1" />
        <ellipse cx="22" cy="22.5" rx="11.5" ry="5" fill="url(#cgGoldRim)" stroke="#78350f" strokeWidth="1.1" />
        <ellipse cx="22" cy="20" rx="11.5" ry="5" fill="url(#cgGoldTop)" stroke="#92400e" strokeWidth="1.1" />
        <ellipse cx="20" cy="19" rx="6" ry="2" fill="#fffbeb" opacity="0.78" />
      </g>
      {/* Star glint */}
      <path d="M44 7 L45.5 11 L49.5 12.5 L45.5 14 L44 18 L42.5 14 L38.5 12.5 L42.5 11 Z" fill="#fffbeb" />
    </svg>
  );
}

function ModifierIcon({ mod }: { mod: OrderModifier }): React.ReactElement {
  switch (mod) {
    case 'no_chili':
    case 'extra_spicy':
      return <Flame size={11} aria-hidden="true" />;
    case 'no_pickles':
    case 'extra_pickles':
      return <Utensils size={11} aria-hidden="true" />;
    case 'no_herbs':
    case 'extra_veg':
      return <Leaf size={11} aria-hidden="true" />;
    case 'no_ice':
      return <Snowflake size={11} aria-hidden="true" />;
    case 'extra_lime':
      return <Citrus size={11} aria-hidden="true" />;
    case 'double_shot':
    case 'light_sweet':
      return <Coffee size={11} aria-hidden="true" />;
    case 'add_egg':
      return <Egg size={11} aria-hidden="true" />;
    case 'extra_gravy':
      return <Soup size={11} aria-hidden="true" />;
    default:
      return <Utensils size={11} aria-hidden="true" />;
  }
}

function ToppingPrefStrip({
  dishId,
  modifiers,
  checklist,
  language,
  compact = false,
}: {
  dishId: DishId;
  modifiers: OrderModifier[];
  checklist?: Array<{ key: string; label: string; done: boolean }>;
  language: LanguageCode;
  compact?: boolean;
}): React.ReactElement | null {
  if (
    dishId === 'num_pang' ||
    dishId === 'num_pang_special' ||
    dishId === 'bai_sach_chrouk'
  ) {
    const hasSkip =
      modifiers.includes('no_pickles') ||
      modifiers.includes('no_herbs') ||
      modifiers.includes('no_chili');
    const items: Array<{ key: string; wanted: boolean; label: string; isExtra?: boolean }> = [
      {
        key: 'pickles',
        wanted: !modifiers.includes('no_pickles'),
        label: language === 'km' ? 'ជ្រក់' : 'Pickles',
      },
      {
        key: 'herbs',
        wanted: !modifiers.includes('no_herbs'),
        label: language === 'km' ? 'ជី' : 'Herbs',
      },
      {
        key: 'chili',
        wanted: !modifiers.includes('no_chili'),
        label: language === 'km' ? 'ម្ទេស' : 'Chili',
      },
    ];
    if (modifiers.includes('add_egg') || dishId === 'bai_sach_chrouk') {
      items.push({
        key: 'egg',
        wanted: true,
        label: language === 'km' ? 'ពងចៀន' : 'Egg',
        isExtra: true,
      });
    }
    if (modifiers.includes('double_pork') || dishId === 'num_pang_special') {
      items.push({
        key: 'pork',
        wanted: true,
        label: language === 'km' ? 'សាច់ជ្រូក×២' : '2× Pork',
        isExtra: true,
      });
    }
    return (
      <div
        className={`ticket-topping-prefs ${compact ? 'is-compact' : ''} ${hasSkip ? 'has-skip' : ''}`}
        aria-label={language === 'km' ? 'គ្រឿងផ្សំលើប័ណ្ណ' : 'Topping preferences'}
      >
        {items.map((it) => (
          <span
            key={it.key}
            className={`topping-pref-chip ${it.wanted ? 'is-wanted' : 'is-skipped'} ${
              it.isExtra ? 'is-extra-chip' : ''
            }`}
            title={it.wanted ? it.label : `${language === 'km' ? 'គ្មាន' : 'No'} ${it.label}`}
          >
            <span className="topping-pref-art" aria-hidden="true">
              <DishStepIconSvg iconKey={it.key} />
            </span>
            <span className={`topping-pref-mark ${it.wanted ? 'ok' : 'no'}`} aria-hidden="true">
              {it.wanted ? <Check size={10} strokeWidth={3.5} /> : <X size={10} strokeWidth={3.5} />}
            </span>
          </span>
        ))}
      </div>
    );
  }

  // Inline mini-step icons for Drinks (Iced Coffee, Lime Tea, Sugarcane) & Bowls (Mango Rice, Num Banh Chok)
  if (!checklist || checklist.length === 0) return null;
  const noIce = modifiers.includes('no_ice');
  const stepChips: Array<{
    key: string;
    iconKey: string;
    label: string;
    state: 'done' | 'pending' | 'skipped';
  }> = checklist
    .map((st, idx) => ({
      key: `${st.key}-${idx}`,
      iconKey: getStepIconKey(st.key, dishId, modifiers),
      label: st.label,
      state: (st.done ? 'done' : 'pending') as 'done' | 'pending',
    }))
    .filter((st) => st.iconKey !== 'glass')
    .slice(0, 4);

  if (noIce && (dishId === 'coffee' || dishId === 'lime_tea' || dishId === 'sugarcane')) {
    stepChips.push({
      key: 'ice-skip',
      iconKey: 'ice',
      label: language === 'km' ? 'គ្មានទឹកកក' : 'No Ice',
      state: 'skipped',
    });
  }

  return (
    <div
      className={`ticket-topping-prefs is-step-strip ${compact ? 'is-compact' : ''} ${
        noIce ? 'has-skip' : ''
      }`}
      aria-label={language === 'km' ? 'ជំហានម្ហូប' : 'Order steps'}
    >
      {stepChips.map((chip) => (
        <span
          key={chip.key}
          className={`topping-pref-chip is-mini-step ${
            chip.state === 'done'
              ? 'is-wanted is-step-done'
              : chip.state === 'skipped'
              ? 'is-skipped'
              : 'is-step-pending'
          }`}
          title={chip.label}
        >
          <span className="topping-pref-art" aria-hidden="true">
            <DishStepIconSvg iconKey={chip.iconKey} />
          </span>
          {chip.state === 'done' && (
            <span className="topping-pref-mark ok" aria-hidden="true">
              <Check size={10} strokeWidth={3.5} />
            </span>
          )}
          {chip.state === 'skipped' && (
            <span className="topping-pref-mark no" aria-hidden="true">
              <X size={10} strokeWidth={3.5} />
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

export function CustomerCounter({
  customers,
  streetQueue,
  decorLevel,
  cartName,
  festiveDecorLevel = 0,
  helperLevel = 0,
  helperPulseAt = 0,
  isFestivalDay = false,
  isMonsoonActive = false,
  extraSeatUnlocked = false,
  mode,
  language,
  day,
  servedToday,
  paused,
  bellRinging,
  activeDrag,
  boards,
  glass,
  hintsEnabled,
  nextStepHint,
  isRushHourActive = false,
  selectedCustomerUid = null,
  onSelectCustomer,
  onExpandedOrderChange,
  closeDrawerTrigger = 0,
  onServeCustomerClick,
  onRingBell,
  onShowToast,
  showTutorialSkip = false,
  onSkipTutorial,
  counterCoins = [],
  onCollectCounterCoin,
  isFeverActive = false,
  reducedMotion: reducedMotionPref = false,
}: CustomerCounterProps): React.ReactElement {
  const ui = getUi(language);
  const [expandedUid, setExpandedUid] = useState<number | null>(null);
  const [confirmServeUid, setConfirmServeUid] = useState<number | null>(null);
  const confirmTimerRef = useRef<number | null>(null);
  const patienceFrozen = mode === 'cozy' || (day === 1 && servedToday < 3);
  const reducedMotion =
    reducedMotionPref ||
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const clearConfirmServe = () => {
    setConfirmServeUid(null);
    if (confirmTimerRef.current) {
      window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, []);

  // Reset pending "Serve anyway" confirmation whenever dish/drink ingredients change
  useEffect(() => {
    clearConfirmServe();
  }, [
    boards,
    glass.hasGlass,
    glass.drinkBase,
    glass.espressoShots,
    glass.hasIce,
    glass.limeSqueezes,
    glass.milkPct,
    glass.stirPct,
  ]);

  // Auto-close expanded details drawer if the customer leaves, finishes serving, OR becomes complete/ready
  useEffect(() => {
    if (expandedUid === null) return;
    const cust = customers.find((c) => c.uid === expandedUid && c.status === 'waiting');
    if (!cust) {
      setExpandedUid(null);
      return;
    }
    const readiness = evaluateOrderReadiness(cust.order, boards, glass, undefined, mode);
    if (readiness.isComplete) {
      setExpandedUid(null);
    }
  }, [boards, customers, expandedUid, glass, mode]);

  // Notify parent when the order detail drawer opens/closes so Escape dismisses it cleanly before pausing
  useEffect(() => {
    onExpandedOrderChange?.(expandedUid !== null);
  }, [expandedUid, onExpandedOrderChange]);

  useEffect(() => {
    if (closeDrawerTrigger > 0) setExpandedUid(null);
  }, [closeDrawerTrigger]);

  const isDragCompatible = (cust: ActiveCustomer): boolean => {
    if (!activeDrag || cust.status !== 'waiting') return false;
    const unserved = getUnservedOrderItems(cust.order);
    if (activeDrag.kind === 'drink') {
      return unserved.some((it) => isDrinkDish(it.dishId));
    }
    if (activeDrag.kind === 'board' && activeDrag.slotIndex !== undefined) {
      const b = boards[activeDrag.slotIndex];
      return Boolean(b && unserved.some((it) => boardMatchesDish(b, it.dishId)));
    }
    return false;
  };

  const hasSeat4 = extraSeatUnlocked || customers.some((c) => c.seatIndex === 3);
  const seats: Array<0 | 1 | 2 | 3> = hasSeat4 ? [0, 1, 2, 3] : [0, 1, 2];
  const activeSeatCount = Math.min(4, Math.max(1, customers.length));
  const anyComplete = customers.some(
    (c) =>
      c.status === 'waiting' &&
      evaluateOrderReadiness(c.order, boards, glass, undefined, mode).isComplete
  );
  const helperPulsing = helperLevel > 0 && helperPulseAt > 0 && Date.now() - helperPulseAt < 1800;

  const district = getDistrictForLevel(day);
  const lanternList = [
    { left: '14%', color: 'gold', delay: '0.2s', minLvl: 1 },
    { left: '36%', color: district.id === 'russian_market' ? 'ember' : 'gold', delay: '0.8s', minLvl: 1 },
    { left: '64%', color: district.id === 'riverside' ? 'pandan' : 'gold', delay: '0.4s', minLvl: 1 },
    { left: '84%', color: 'pandan', delay: '1.1s', minLvl: 2 },
  ].filter((l) => decorLevel >= l.minLvl || (district.id !== 'riverside' && l.minLvl === 1));

  const ringRadius = 21;
  const ringCirc = 2 * Math.PI * ringRadius;

  const expandedCust =
    expandedUid !== null
      ? customers.find((c) => c.uid === expandedUid && c.status === 'waiting') || null
      : null;

  const handleDirectServe = (uid: number, e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    clearConfirmServe();
    setExpandedUid(null);
    onServeCustomerClick(uid);
  };

  const handleServeAnywayTap = (
    uid: number,
    missingItems: string[],
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (confirmServeUid === uid) {
      clearConfirmServe();
      setExpandedUid(null);
      onServeCustomerClick(uid);
      return;
    }
    setConfirmServeUid(uid);
    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmServeUid(null);
      confirmTimerRef.current = null;
    }, 4500);
    onShowToast(ui.missingServeToast(formatMissingItems(missingItems)), 3200);
  };

  const toggleExpanded = (uid: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedUid((prev) => (prev === uid ? null : uid));
  };

  const renderExpandedDetailPanel = () => {
    if (!expandedCust) return null;
    const readiness = evaluateOrderReadiness(expandedCust.order, boards, glass, undefined, mode);
    if (readiness.isComplete) return null;

    const char = REGULARS.find((r) => r.id === expandedCust.charId) || REGULARS[0];
    const unservedItems = getUnservedOrderItems(expandedCust.order);
    const activeItem = unservedItems[0] || {
      slot: 'primary' as const,
      dishId: expandedCust.order.dishId,
      modifiers: expandedCust.order.modifiers,
    };
    const spec = DISH_SPECS[activeItem.dishId];
    const hasCombo = Boolean(expandedCust.order.secondaryItem);
    const ratio = patienceFrozen
      ? 1
      : Math.max(0, 1 - expandedCust.elapsedMs / Math.max(1, expandedCust.patienceMs));
    const strokeDashoffset = ringCirc * (1 - ratio);
    const ringColor = patienceFrozen
      ? '#2E9E6B'
      : ratio > 0.5
      ? '#2E9E6B'
      : ratio > 0.25
      ? '#F2B134'
      : '#E4572E';
    const isConfirmArmed = confirmServeUid === expandedCust.uid;

    return (
      <div
        className="order-detail-panel"
        role="region"
        aria-label={`${char.name}'s full order checklist`}
      >
        <div className="detail-panel-head">
          <div className={`detail-dish-ring ${mode === 'cozy' ? 'is-cozy-calm' : ''}`} title={patienceFrozen ? 'No rush' : 'Patience'}>
            {mode !== 'cozy' && (
              <svg className="patience-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                <circle className="ring-track" cx="24" cy="24" r={ringRadius} />
                <circle
                  className="ring-progress"
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  stroke={ringColor}
                  strokeDasharray={ringCirc}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
            )}
            <div className="dish-ring-art">
              <PaintedDishPreview dishId={activeItem.dishId} size={38} />
            </div>
          </div>

          <div className="detail-heading">
            <div className="detail-customer-line">
              <strong>{char.name}</strong>
              <span aria-hidden="true">·</span>
              <span>{spec.name}</span>
            </div>
            <div className="detail-khmer khmer">{spec.khmer}</div>
          </div>

          <button
            type="button"
            className="detail-close-btn"
            onClick={() => setExpandedUid(null)}
            aria-label="Close order details"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {(expandedCust.order.isVlogger ||
          expandedCust.order.isSpecialOrder ||
          expandedCust.order.isDelivery ||
          hasCombo) && (
          <div className="order-sales-badges">
            {expandedCust.order.isVlogger && (
              <span className="sales-badge is-vlogger">
                <Camera size={11} aria-hidden="true" />
                <span>{ui.vloggerBadge}</span>
              </span>
            )}
            {expandedCust.order.isSpecialOrder && (
              <span className="sales-badge is-special">
                <Star size={11} fill="currentColor" aria-hidden="true" />
                <span>{ui.dailySpecialShort}</span>
              </span>
            )}
            {expandedCust.order.isDelivery && (
              <span className="sales-badge is-delivery">
                <Bike size={11} aria-hidden="true" />
                <span>{ui.deliveryBadge}</span>
              </span>
            )}
            {hasCombo && (
              <span className="sales-badge is-combo">
                <Sparkles size={11} aria-hidden="true" />
                <span>{ui.comboSetBadge}</span>
              </span>
            )}
          </div>
        )}

        {hasCombo ? (
          <div className="detail-combo-sections">
            {[
              {
                key: 'primary',
                dishId: expandedCust.order.dishId,
                modifiers: expandedCust.order.modifiers,
                served: Boolean(expandedCust.order.primaryServed),
              },
              {
                key: 'secondary',
                dishId: expandedCust.order.secondaryItem!.dishId,
                modifiers: expandedCust.order.secondaryItem!.modifiers,
                served: Boolean(expandedCust.order.secondaryItem!.served),
              },
            ].map((entry) => {
              const entrySpec = DISH_SPECS[entry.dishId];
              const entryReady = evaluateSingleItemReadiness(
                entry.dishId,
                entry.modifiers,
                boards,
                glass,
                undefined,
                mode
              );
              return (
                <div
                  key={entry.key}
                  className={`detail-combo-block ${entry.served ? 'is-served' : ''}`}
                >
                  <div className="detail-combo-head">
                    <PaintedDishPreview dishId={entry.dishId} size={24} />
                    <strong>{entrySpec.shortName}</strong>
                    {entry.served && (
                      <span className="combo-done-tag">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                        <span>OK</span>
                      </span>
                    )}
                  </div>
                  {!entry.served && entry.modifiers.length > 0 && (
                    <div className="detail-mods-row">
                      {entry.modifiers.map((m) => (
                        <span key={m} className={`mod-tag tone-${MODIFIER_META[m].tone}`}>
                          <ModifierIcon mod={m} />
                          <span>{MODIFIER_META[m].label}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {!entry.served && (
                    <div className="order-picture-steps" aria-label={`${entrySpec.name} checklist`}>
                      {entryReady.steps.map((step) => (
                        <div
                          key={step.key}
                          className={`pic-step-tile ${step.done ? 'done' : ''}`}
                        >
                          <div className="pic-step-art" aria-hidden="true">
                            <DishStepIconSvg
                              iconKey={getStepIconKey(step.key, entry.dishId, entry.modifiers)}
                            />
                            {step.done && (
                              <span className="pic-step-tick">
                                <Check size={13} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <span className="pic-step-label">{step.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <ToppingPrefStrip
              dishId={activeItem.dishId}
              modifiers={activeItem.modifiers}
              language={language}
            />

            {activeItem.modifiers.length > 0 && (
              <div className="detail-mods-row">
                {activeItem.modifiers.map((m) => (
                  <span key={m} className={`mod-tag tone-${MODIFIER_META[m].tone}`}>
                    <ModifierIcon mod={m} />
                    <span>{MODIFIER_META[m].label}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="order-picture-steps" aria-label="Full ingredient checklist">
              {readiness.steps.map((step) => (
                <div key={step.key} className={`pic-step-tile ${step.done ? 'done' : ''}`}>
                  <div className="pic-step-art" aria-hidden="true">
                    <DishStepIconSvg
                      iconKey={getStepIconKey(step.key, activeItem.dishId, activeItem.modifiers)}
                    />
                    {step.done && (
                      <span className="pic-step-tick">
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="pic-step-label">{step.label}</span>
                </div>
              ))}
            </div>
          </>
        )}



        {readiness.hasMainIngredients && (
          <div className="detail-panel-foot">
            {isConfirmArmed && readiness.missingItems.length > 0 && (
              <div className="detail-missing-note" role="status">
                {ui.missingPrefix} {readiness.missingItems.join(', ')}
              </div>
            )}
            <button
              type="button"
              className={`detail-serve-btn ${isConfirmArmed ? 'armed' : ''}`}
              onClick={(e) =>
                handleServeAnywayTap(expandedCust.uid, readiness.missingItems, e)
              }
            >
              <span>
                {isConfirmArmed ? ui.confirmServeAnywayBtn : ui.serveAnywayBtn}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      className={`counter-stage district-${district.id} ${paused ? 'is-paused' : ''} ${
        isFestivalDay ? 'is-festival' : ''
      } ${isFeverActive ? 'is-fever' : ''}`}
      aria-label="Street cart service counter"
    >
      <StreetBackdropCanvas
        decorLevel={decorLevel}
        paused={paused}
        isFestivalDay={isFestivalDay}
        isMonsoon={isMonsoonActive}
        festiveDecorLevel={festiveDecorLevel}
        reducedMotion={reducedMotion}
      />
      <div
        className="district-atmosphere-overlay"
        style={{ background: district.tintGradient }}
        aria-hidden="true"
      />
      <DistrictLandmark districtId={district.id} />

      {/* Hanging Phnom Penh silk lanterns, marigold garlands & Khmer New Year canopy */}
      <div className="lantern-canopy" aria-hidden="true">
        {lanternList.map((l, idx) => (
          <div
            key={idx}
            className={`silk-lantern ${l.color}`}
            style={{ left: l.left, animationDelay: l.delay }}
          >
            <div className="lantern-cord" />
            <div className="lantern-cap" />
            <div className="lantern-body" />
            <div className="lantern-tassel" />
          </div>
        ))}
        {(festiveDecorLevel >= 1 || isFestivalDay) && (
          <div className={`marigold-garland ${isFestivalDay ? 'festival-rich' : ''}`}>
            <svg viewBox="0 0 600 42" preserveAspectRatio="none" className="marigold-garland-svg">
              <path
                d="M0 6 Q150 38 300 10 Q450 38 600 6"
                fill="none"
                stroke="#15803d"
                strokeWidth="4"
              />
              {[35, 78, 120, 165, 210, 255, 300, 345, 390, 435, 480, 522, 565].map((x, idx) => {
                const y =
                  x <= 300
                    ? 6 + Math.sin((x / 300) * Math.PI) * 18
                    : 6 + Math.sin(((x - 300) / 300) * Math.PI) * 18;
                const fill =
                  idx % 3 === 0 ? '#f59e0b' : idx % 3 === 1 ? '#fde047' : isFestivalDay ? '#f43f5e' : '#fb923c';
                return <circle key={x} cx={x} cy={y} r={idx % 2 === 0 ? 6.5 : 5.2} fill={fill} />;
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Custom Wooden Cart Signboard Plaque (always visible from Level 1, gains golden trim with Cart Decor) */}
      {(() => {
        const signLabel = formatCartSignName(cartName);
        const signHasKhmer = /[\u1780-\u17FF]/.test(signLabel);
        const decorTier =
          decorLevel >= 2 || festiveDecorLevel >= 2
            ? 2
            : decorLevel >= 1 || festiveDecorLevel >= 1
            ? 1
            : 0;
        return (
          <div
            className={`cart-signboard decor-tier-${decorTier} district-sign-${district.id} ${
              isFestivalDay ? 'festival-banner' : ''
            }`}
            aria-label={signLabel}
          >
            {isFestivalDay && <Sparkles size={12} aria-hidden="true" />}
            <span className={`sign-text ${signHasKhmer ? 'khmer' : ''}`}>{signLabel}</span>
            {isFestivalDay && <Sparkles size={12} aria-hidden="true" />}
          </div>
        );
      })()}

      {/* 2-3 Regulars Waiting in Line on the Sunlit Street Behind the Counter */}
      {streetQueue.length > 0 && (
        <div className="street-queue-layer" aria-hidden="true">
          {streetQueue.map((q) => {
            const qChar = REGULARS.find((r) => r.id === q.charId) || REGULARS[0];
            const src = CUSTOMER_PORTRAITS[qChar.id] || CUSTOMER_PORTRAITS.sovann;
            const fromSlot = QUEUE_SLOTS[Math.min(QUEUE_SLOTS.length - 1, q.prevSlotIndex)];
            const toSlot = QUEUE_SLOTS[Math.min(QUEUE_SLOTS.length - 1, q.slotIndex)];
            const p = q.stepProgress;
            const ease = 1 - Math.pow(1 - p, 2);
            const leftPct = fromSlot.leftPct + (toSlot.leftPct - fromSlot.leftPct) * ease;
            const bottomPx = fromSlot.bottomPx + (toSlot.bottomPx - fromSlot.bottomPx) * ease;
            const scale = fromSlot.scale + (toSlot.scale - fromSlot.scale) * ease;
            const opacity = fromSlot.opacity + (toSlot.opacity - fromSlot.opacity) * ease;
            const bobY =
              !reducedMotion && p < 1 ? -Math.abs(Math.sin(p * Math.PI * 3)) * 6 : 0;

            return (
              <div
                key={q.uid}
                className="street-queue-person"
                style={{
                  left: `${leftPct}%`,
                  bottom: `${bottomPx}px`,
                  zIndex: toSlot.zIndex,
                  opacity,
                  transform: `translate3d(-50%, ${bobY}px, 0) scale(${scale})`,
                }}
              >
                <img src={src} alt="" className="street-queue-img" draggable={false} />
              </div>
            );
          })}
        </div>
      )}

      {/* Waist-up regulars standing across the warm teak counter */}
      <div className={`customer-seats seats-count-${activeSeatCount} ${hasSeat4 ? 'has-seat-4' : ''}`}>
        {seats.map((seatIdx) => {
          const cust = customers.find((c) => c.seatIndex === seatIdx);
          const seatCoins = counterCoins.filter((pile) => pile.seatIndex === seatIdx);

          const renderSeatCoins = () => {
            if (seatCoins.length === 0) return null;
            return (
              <div className="seat-coin-dock">
                {seatCoins.map((pile) => (
                  <button
                    key={pile.id}
                    type="button"
                    data-coin-pile={pile.id}
                    className="counter-coin-pile"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      onCollectCounterCoin?.(
                        pile.id,
                        rect.left + rect.width * 0.5,
                        rect.top + rect.height * 0.4
                      );
                    }}
                    aria-label={`Collect ${pile.amount} coins`}
                    title={`Tap to collect +${pile.amount}¢`}
                  >
                    <CounterCoinStackSvg />
                    <span className="counter-coin-amt">+{pile.amount}¢</span>
                  </button>
                ))}
              </div>
            );
          };

          if (!cust) {
            return (
              <div
                key={seatIdx}
                className={`seat-column empty ${seatCoins.length > 0 ? 'has-coins' : ''}`}
              >
                {renderSeatCoins()}
              </div>
            );
          }

          const char = REGULARS.find((r) => r.id === cust.charId) || REGULARS[0];
          const unservedItems = getUnservedOrderItems(cust.order);
          const hasCombo = Boolean(cust.order.secondaryItem);
          const displayItem =
            unservedItems.find(
              (it) =>
                evaluateSingleItemReadiness(it.dishId, it.modifiers, boards, glass, undefined, mode)
                  .isComplete
            ) ||
            unservedItems[0] || {
              slot: 'primary' as const,
              dishId: cust.order.dishId,
              modifiers: cust.order.modifiers,
            };
          const spec = DISH_SPECS[displayItem.dishId];
          const ratio = patienceFrozen
            ? 1
            : Math.max(0, 1 - cust.elapsedMs / Math.max(1, cust.patienceMs));
          const strokeDashoffset = ringCirc * (1 - ratio);
          const ringColor = patienceFrozen
            ? '#2E9E6B'
            : ratio > 0.5
            ? '#2E9E6B'
            : ratio > 0.25
            ? '#F2B134'
            : '#E4572E';
          const isUrgentPatience =
            mode !== 'cozy' && !patienceFrozen && cust.status === 'waiting' && ratio <= 0.25;

          const isWalkingIn = cust.status === 'walking_in';
          const isWalkingOut = cust.status === 'walking_out';
          const isAtCounter = cust.status === 'waiting' || cust.status === 'serving';

          const readiness = evaluateOrderReadiness(cust.order, boards, glass, undefined, mode);
          const isComplete = cust.status === 'waiting' && readiness.isComplete;
          const canServeAnyway =
            cust.status === 'waiting' && !isComplete && readiness.hasMainIngredients;
          const isConfirmArmed = confirmServeUid === cust.uid;
          const isSelected = cust.status === 'waiting' && selectedCustomerUid === cust.uid;
          const guided =
            hintsEnabled && nextStepHint?.targetId === `obj-serve-customer-${cust.uid}`;
          const dragHit = cust.status === 'waiting' && isDragCompatible(cust);
          const isExpanded = !isComplete && cust.status === 'waiting' && expandedUid === cust.uid;

          let mood: CustomerMood = 'calm';
          if (
            (cust.status === 'serving' || isWalkingOut) &&
            cust.receivedDishVisible
          ) {
            mood = 'happy';
          } else if (isUrgentPatience) {
            mood = 'impatient';
          } else if (cust.status === 'waiting' && cust.greetRemainingMs > 0) {
            mood = 'greeting';
          }

          const checklist = readiness.steps;
          const doneCount = checklist.filter((s) => s.done).length;
          const friendInfo = getFriendshipLevel(cust.visits);
          const isArriving = cust.status === 'waiting' && cust.greetRemainingMs > 0;
          const arrivalKind = cust.order.isFestivalOrder
            ? 'festival'
            : friendInfo.level >= 4
            ? 'bestFriend'
            : friendInfo.level >= 2
            ? 'friend'
            : cust.isReturning
            ? 'returning'
            : 'arrival';
          const bilingualSpeech =
            cust.status === 'serving' && cust.receivedDishVisible
              ? getCustomerSpeechLine(
                  cust.charId,
                  cust.reactionKind || 'praise',
                  cust.reactionSeed ?? cust.uid,
                  language
                )
              : isArriving
              ? getCustomerSpeechLine(cust.charId, arrivalKind, cust.arrivalSeed, language)
              : null;
          const speechToneClass =
            cust.status === 'serving'
              ? 'tone-happy'
              : cust.order.isFestivalOrder
              ? 'tone-festival'
              : 'tone-arrival';
          const reactionText = bilingualSpeech;

          // Pause-safe walking-in (natural step bob from street queue) & turn-and-walk-out transforms
          let portraitWalkStyle: React.CSSProperties | undefined;
          let portraitTurnStyle: React.CSSProperties | undefined;

          if (isWalkingIn) {
            const p = cust.walkProgress;
            const ease = 1 - Math.pow(1 - p, 2.1);
            const startX = cust.seatIndex === 2 ? -54 : 54;
            const offsetX = (1 - ease) * startX;
            const depthY = (1 - ease) * -18;
            const bobY = reducedMotion ? 0 : -Math.abs(Math.sin(p * Math.PI * 4)) * 9;
            const tiltDeg = reducedMotion ? 0 : Math.sin(p * Math.PI * 4) * 2.1;
            const scale = 0.74 + 0.26 * ease;
            const opacity = Math.min(1, 0.45 + ease * 0.72);
            portraitWalkStyle = {
              transform: `translate3d(${offsetX.toFixed(1)}px, ${(depthY + bobY).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(2)}deg)`,
              opacity,
            };
          } else if (isWalkingOut) {
            const p = cust.walkProgress;
            const dirSign = cust.walkDir === 'left' ? -1 : 1;
            // Brief natural turn in first 16% of exit, then stride away down the boulevard
            const turnP = reducedMotion ? 1 : Math.min(1, p / 0.16);
            const faceScaleX = reducedMotion ? 1 : 1 - 2 * turnP;
            const moveP = reducedMotion ? p : Math.max(0, (p - 0.12) / 0.88);
            const moveEase = moveP * moveP * (3 - 2 * moveP);
            const offsetX = reducedMotion ? 0 : dirSign * moveEase * 145;
            const depthY = reducedMotion ? 0 : moveEase * -14;
            const bobY = reducedMotion ? 0 : -Math.abs(Math.sin(moveP * Math.PI * 4)) * 8.5;
            const tiltDeg = reducedMotion ? 0 : Math.sin(moveP * Math.PI * 4) * 2.0;
            const scale = reducedMotion ? 1 : 1 - moveEase * 0.24;
            const opacity = p > 0.68 ? Math.max(0, (1 - p) / 0.32) : 1;

            portraitWalkStyle = {
              transform: `translate3d(${offsetX.toFixed(1)}px, ${(depthY + bobY).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(2)}deg)`,
              opacity,
            };
            portraitTurnStyle = {
              transform: `scaleX(${Math.abs(faceScaleX) < 0.08 ? 0.08 * Math.sign(faceScaleX || -1) : faceScaleX.toFixed(3)})`,
            };
          }

          return (
            <div
              key={seatIdx}
              data-drop-customer={cust.uid}
              className={`seat-column occupied ${cust.status} ${isComplete ? 'serve-ready' : ''} ${
                dragHit ? 'drag-target' : ''
              } ${isExpanded ? 'is-expanded' : ''}`}
            >
              {/* Order ticket appears once customer stops at the counter and disappears when they walk out */}
              {isAtCounter && (
              <div
                className={`order-bubble ${isComplete ? 'ready one-tap-serve' : ''} ${
                  isSelected ? 'is-selected' : ''
                } ${cust.status === 'waiting' && !isComplete ? 'is-selectable' : ''} ${
                  isUrgentPatience ? 'is-urgent' : ''
                } ${dragHit ? 'drag-hover' : ''} ${isExpanded ? 'expanded' : ''}`}
              >
                <div className="order-bubble-top-row">
                  {cust.status === 'waiting' ? (
                    <button
                      type="button"
                      className="order-bubble-main"
                      onClick={
                        isComplete
                          ? (e) => handleDirectServe(cust.uid, e)
                          : (e) => {
                              e.stopPropagation();
                              onSelectCustomer?.(cust.uid);
                              if (mode === 'cozy') {
                                setExpandedUid((prev) => (prev === cust.uid ? null : cust.uid));
                              }
                            }
                      }
                      aria-label={
                        isComplete
                          ? `Serve ${spec.name} to ${char.name}`
                          : ui.selectOrderAria(char.name)
                      }
                      aria-pressed={!isComplete ? isSelected : undefined}
                    >
                      <div className="bubble-top">
                        {/* Dish art — calm solid frame in Cozy mode, patience ring in Chef mode */}
                        <div
                          className={`dish-ring-wrap ${mode === 'cozy' ? 'is-cozy-calm' : ''} ${
                            isUrgentPatience ? 'is-urgent' : ''
                          }`}
                          title={patienceFrozen ? 'No rush' : isUrgentPatience ? ui.patienceUrgentAria : 'Patience'}
                        >
                          {mode !== 'cozy' && (
                            <svg className="patience-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                              <circle className="ring-track" cx="24" cy="24" r={ringRadius} />
                              <circle
                                className="ring-progress"
                                cx="24"
                                cy="24"
                                r={ringRadius}
                                stroke={ringColor}
                                strokeDasharray={ringCirc}
                                strokeDashoffset={strokeDashoffset}
                              />
                            </svg>
                          )}
                          <div className="dish-ring-art">
                            <PaintedDishPreview dishId={displayItem.dishId} size={52} />
                          </div>
                          {isUrgentPatience && (
                            <span
                              className="patience-urgent-pip"
                              aria-label={ui.patienceUrgentAria}
                              title={ui.patienceUrgentAria}
                            >
                              <Clock size={10} strokeWidth={2.8} aria-hidden="true" />
                            </span>
                          )}
                        </div>

                        <div className="bubble-heading">
                          <div className="bubble-dish-name">{spec.shortName}</div>
                          <div className="bubble-khmer khmer">{spec.khmer}</div>
                          <div className="compact-progress-row">
                            <span className="compact-step-count">
                              {doneCount}/{checklist.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div className="order-bubble-main">
                      <div className="bubble-top">
                        <div className={`dish-ring-wrap ${mode === 'cozy' ? 'is-cozy-calm' : ''}`}>
                          <div className="dish-ring-art">
                            <PaintedDishPreview dishId={displayItem.dishId} size={52} />
                          </div>
                        </div>
                        <div className="bubble-heading">
                          <div className="bubble-dish-name">{spec.shortName}</div>
                          <div className="bubble-khmer khmer">{spec.khmer}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Separate non-overlapping >=44x44px arrow/info button — ONLY visible when order is NOT ready */}
                  {cust.status === 'waiting' && !isComplete && (
                    <button
                      type="button"
                      className={`order-info-btn ${isExpanded ? 'open' : ''}`}
                      onClick={(e) => toggleExpanded(cust.uid, e)}
                      aria-expanded={isExpanded}
                      aria-label={ui.orderDetailsAria(char.name)}
                      title={ui.orderDetailsAria(char.name)}
                    >
                      <span className="order-info-badge" aria-hidden="true">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </span>
                    </button>
                  )}
                </div>

                {/* Inline picture icons (green tick = done/wanted, red X = skipped) visible on both desktop & phone landscape */}
                {cust.status === 'waiting' && (
                  <ToppingPrefStrip
                    dishId={displayItem.dishId}
                    modifiers={displayItem.modifiers}
                    checklist={checklist}
                    language={language}
                    compact
                  />
                )}

                <div className="order-bubble-body">

                  {/* Sales & Event badges: VIP Vlogger, Festival, Daily Special, Tuk-Tuk Delivery, Combo Set */}
                  {(cust.order.isVlogger ||
                    cust.order.isFestivalOrder ||
                    cust.order.isSpecialOrder ||
                    cust.order.isDelivery ||
                    hasCombo) && (
                    <div className="order-sales-badges">
                      {cust.order.isVlogger && (
                        <span className="sales-badge is-vlogger" title={ui.vloggerBonusTag}>
                          <Camera size={10} aria-hidden="true" />
                          <span>{ui.vloggerBadge}</span>
                        </span>
                      )}
                      {cust.order.isFestivalOrder && (
                        <span className="sales-badge is-festival" title={ui.festivalBanner}>
                          <Sparkles size={10} aria-hidden="true" />
                          <span>{ui.festivalBadge}</span>
                        </span>
                      )}
                      {cust.order.isSpecialOrder && (
                        <span className="sales-badge is-special" title={ui.dailySpecialLabel}>
                          <Star size={10} fill="currentColor" aria-hidden="true" />
                          <span>{ui.dailySpecialShort}</span>
                        </span>
                      )}
                      {cust.order.isDelivery && (
                        <span className="sales-badge is-delivery" title={ui.deliveryBadge}>
                          <Bike size={10} aria-hidden="true" />
                          <span>{ui.deliveryBadge}</span>
                        </span>
                      )}
                      {hasCombo && (
                        <span className="sales-badge is-combo" title={ui.comboSetBadge}>
                          <Sparkles size={10} aria-hidden="true" />
                          <span>{ui.comboSetBadge}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* 2-Item Combo miniature pair tracker showing green check on served item */}
                  {hasCombo && cust.order.secondaryItem && (
                    <div className="combo-items-row" aria-label="Combo order items">
                      <span
                        className={`combo-mini-chip ${cust.order.primaryServed ? 'served' : ''} ${
                          displayItem.slot === 'primary' ? 'active' : ''
                        }`}
                      >
                        <PaintedDishPreview dishId={cust.order.dishId} size={18} />
                        <span className="combo-mini-name">
                          {DISH_SPECS[cust.order.dishId].shortName}
                        </span>
                        {cust.order.primaryServed && (
                          <Check size={11} strokeWidth={3} aria-hidden="true" />
                        )}
                      </span>
                      <span
                        className={`combo-mini-chip ${
                          cust.order.secondaryItem.served ? 'served' : ''
                        } ${displayItem.slot === 'secondary' ? 'active' : ''}`}
                      >
                        <PaintedDishPreview dishId={cust.order.secondaryItem.dishId} size={18} />
                        <span className="combo-mini-name">
                          {DISH_SPECS[cust.order.secondaryItem.dishId].shortName}
                        </span>
                        {cust.order.secondaryItem.served && (
                          <Check size={11} strokeWidth={3} aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  )}

                  {displayItem.modifiers.length > 0 && (
                    <div className="bubble-mods">
                      {displayItem.modifiers.map((m) => (
                        <span key={m} className={`mod-tag tone-${MODIFIER_META[m].tone}`}>
                          <ModifierIcon mod={m} />
                          <span>{MODIFIER_META[m].badge}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Visual checklist on desktop (clean non-overlapping mini-cards + slim progress bar) */}
                  {cust.status === 'waiting' && (
                    <>
                      <div
                        className={`bubble-checklist ${
                          isSelected || mode === 'cozy' ? 'is-visual' : ''
                        } steps-count-${Math.min(6, checklist.length)}`}
                        aria-label="Order checklist"
                      >
                        {checklist.map((step) =>
                          isSelected || mode === 'cozy' ? (
                            <span
                              key={step.key}
                              className={`mini-pic-step ${step.done ? 'done' : ''}`}
                              title={step.label}
                            >
                              <span className="mini-pic-icon" aria-hidden="true">
                                <DishStepIconSvg
                                  iconKey={getStepIconKey(
                                    step.key,
                                    displayItem.dishId,
                                    displayItem.modifiers
                                  )}
                                />
                                {step.done && (
                                  <span className="mini-pic-check">
                                    <Check size={9} strokeWidth={3.2} />
                                  </span>
                                )}
                              </span>
                              <span className="mini-pic-lbl">{step.label}</span>
                            </span>
                          ) : (
                            <span key={step.key} className={`check-item ${step.done ? 'done' : ''}`}>
                              {step.done ? (
                                <Check size={11} strokeWidth={3} aria-hidden="true" />
                              ) : (
                                <span className="check-dot" aria-hidden="true" />
                              )}
                              <span>{step.label}</span>
                            </span>
                          )
                        )}
                      </div>
                      <div className="ticket-progress-track" aria-hidden="true">
                        <div
                          className={`ticket-progress-fill ${isComplete ? 'is-complete' : ''}`}
                          style={{
                            width: `${Math.round(
                              (doneCount / Math.max(1, checklist.length)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </>
                  )}

                  {reactionText && (
                    <div
                      className={`bubble-reaction mood-${mood} ${
                        bilingualSpeech ? `has-bilingual ${speechToneClass}` : ''
                      } ${language === 'km' ? 'khmer' : ''}`}
                    >
                      “{reactionText}”
                    </div>
                  )}
                </div>

                {/* Green Serve button ONLY when every item on the order ticket is done */}
                {isComplete && (
                  <button
                    type="button"
                    id={`obj-serve-customer-${cust.uid}`}
                    className={`bubble-serve-cta ${guided ? 'guide-glow' : ''}`}
                    onClick={(e) => handleDirectServe(cust.uid, e)}
                    aria-label={`Serve ${spec.name} to ${char.name}`}
                  >
                    <HandPlatter size={15} aria-hidden="true" />
                    <span>{ui.serveBtn}</span>
                  </button>
                )}

                {/* Small neutral two-tap "Serve anyway" when only main ingredients are done */}
                {canServeAnyway && (
                  <div className="bubble-anyway-wrap">
                    {isConfirmArmed && readiness.missingItems.length > 0 && (
                      <div className="bubble-missing-line" role="status">
                        {ui.missingPrefix} {readiness.missingItems.join(', ')}
                      </div>
                    )}
                    <button
                      type="button"
                      className={`bubble-serve-anyway ${isConfirmArmed ? 'armed' : ''}`}
                      onClick={(e) =>
                        handleServeAnywayTap(cust.uid, readiness.missingItems, e)
                      }
                      title={`${ui.missingPrefix} ${readiness.missingItems.join(', ')}`}
                    >
                      <span>
                        {isConfirmArmed ? ui.confirmServeAnywayBtn : ui.serveAnywayBtn}
                      </span>
                    </button>
                  </div>
                )}
              </div>
              )}

              {/* Painted waist-up customer walking in, standing behind teak ledge, or turning to leave with food bag */}
              <div
                className={`customer-portrait-wrap mood-${mood} status-${cust.status} ${
                  isComplete ? 'ready-serve' : ''
                }`}
                style={portraitWalkStyle}
                onClick={isComplete ? (e) => handleDirectServe(cust.uid, e) : undefined}
                role={isComplete ? 'button' : undefined}
                tabIndex={isComplete ? 0 : undefined}
                aria-label={isComplete ? `Serve ${spec.name} to ${char.name}` : undefined}
                onKeyDown={
                  isComplete
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleDirectServe(cust.uid, e);
                        }
                      }
                    : undefined
                }
              >
                <div className="portrait-turn-shell" style={portraitTurnStyle}>
                  <CustomerPortrait
                    char={char}
                    mood={isWalkingIn || isWalkingOut ? 'calm' : mood}
                    isVlogger={Boolean(cust.order.isVlogger)}
                  />
                  {(cust.status === 'serving' || isWalkingOut) &&
                    cust.receivedDishVisible &&
                    cust.servedDishId && (
                      <div className="cust-received-dish" aria-hidden="true">
                        <TakeoutFoodBagSvg />
                        <div className="cust-bag-dish-peek">
                          <PaintedDishPreview dishId={cust.servedDishId} size={36} />
                        </div>
                      </div>
                    )}
                </div>
                {bilingualSpeech && (
                  <div
                    className={`customer-speech-ribbon ${speechToneClass} ${
                      language === 'km' ? 'khmer' : ''
                    }`}
                  >
                    “{bilingualSpeech}”
                  </div>
                )}
                {isAtCounter && (
                  <div className="customer-nameplate">
                    <strong>{char.name}</strong>
                    {friendInfo.level >= 1 && (
                      <span
                        className={`friend-lv-pill lv-${friendInfo.level}`}
                        title={`${ui.friendshipTitles[friendInfo.level]} (${ui.friendTipLabel(friendInfo.tipBonus)})`}
                      >
                        {ui.friendBadgeShort(friendInfo.level)}
                      </span>
                    )}
                  </div>
                )}
              </div>
              {renderSeatCoins()}
            </div>
          );
        })}
      </div>



      {/* Wide expandable ingredient checklist panel (opened only from arrow button while incomplete) */}
      {renderExpandedDetailPanel()}

      {/* Physical counter-edge decor (jasmine flower pots lv 1+, brass service bell lv 3) */}
      {decorLevel >= 1 && (
        <div className="counter-jasmine left" aria-hidden="true">
          <JasminePotSvg />
        </div>
      )}
      {decorLevel >= 1 && (
        <div className="counter-jasmine right" aria-hidden="true">
          <JasminePotSvg />
        </div>
      )}

      {/* Teak service counter ledge + apprentice badge + rush indicator + wrapping next-step guide */}
      <div className="teak-service-ledge">
        {helperLevel >= 1 && (
          <div
            className={`helper-badge-pill ${helperPulsing ? 'pulsing' : ''}`}
            title={ui.helperLabel}
            aria-label={ui.helperLabel}
          >
            <span className="helper-dot" aria-hidden="true" />
            <span>{ui.helperLabel}</span>
          </div>
        )}
        {isRushHourActive && (
          <div className="rush-hour-pill" role="status">
            <Flame size={13} aria-hidden="true" />
            <span className="rush-pill-full">{ui.rushHourBanner}</span>
            <span className="rush-pill-short">{ui.rushHourShort}</span>
          </div>
        )}

        {hintsEnabled && nextStepHint ? (
          <div
            key={`${nextStepHint.targetId}-${nextStepHint.instruction}`}
            className={`next-step-banner station-${nextStepHint.station} ${
              nextStepHint.urgent ? 'urgent' : ''
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="guide-station-badge" aria-hidden="true">
              {nextStepHint.station === 'grill' ? (
                <Flame size={14} />
              ) : nextStepHint.station === 'board' ? (
                <UtensilsCrossed size={14} />
              ) : nextStepHint.station === 'drinks' ? (
                <Coffee size={14} />
              ) : nextStepHint.station === 'counter' ? (
                <HandPlatter size={14} />
              ) : (
                <Lightbulb size={14} />
              )}
            </span>
            <span>{nextStepHint.instruction}</span>
          </div>
        ) : (
          <div className="ledge-ambient-mark">
            <span className="khmer">{district.khmerSign}</span>
            <span aria-hidden="true">·</span>
            <span>{language === 'km' ? district.nameKm : district.nameEn}</span>
          </div>
        )}

        {showTutorialSkip && onSkipTutorial && (
          <button
            type="button"
            className="cozy-tutorial-skip"
            onClick={onSkipTutorial}
          >
            {ui.tutorialSkip}
          </button>
        )}

        <button
          type="button"
          className={`brass-service-bell ${bellRinging ? 'ringing' : ''} ${
            anyComplete && !(hintsEnabled && nextStepHint) ? 'ready-pulse' : ''
          } ${decorLevel >= 3 ? 'golden-tier' : ''}`}
          onClick={onRingBell}
          title="Ring service bell to serve ready dish (Space)"
          aria-label="Ring service bell to serve ready dish"
        >
          <span className="brass-bell-dome" aria-hidden="true">
            <Bell size={18} />
          </span>
          <kbd className="bell-kbd" aria-hidden="true">Space</kbd>
        </button>
      </div>
    </section>
  );
}
