import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ChefHat,
  Coins,
  Copy,
  Flame,
  FolderOpen,
  Gift,
  Globe,
  HandPlatter,
  Heart,
  HelpCircle,
  Home,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Moon,
  Music,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Scan,
  Settings,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { MusicTrackId } from '../audio/soundEngine';
import counterContinuousImg from '../assets/images/counter_continuous.webp';
import titleHeroImg from '../assets/images/title_cart_hero.webp';
import {
  BADGES,
  DISH_SPECS,
  REGULARS,
  UPGRADES,
  type UpgradeCategory,
  getDayStarTargets,
  getDishMastery,
  getFriendshipLevel,
  getOrdersForDay,
  getPremiumIngredientBonus,
  getUnlockedDishes,
  hasAffordableUpgrade,
} from '../data/culinaryCatalog';
import {
  CHEF_GOALS,
  DISTRICTS,
  MAP_TOTAL_LEVELS,
  getChefGoalProgress,
  getDistrictForLevel,
  getLevelSpec,
  getLevelsInDistrict,
  getVisibleChefGoals,
  isDistrictUnlocked,
  isEndlessUnlocked,
  isMonsoonLevel,
} from '../data/phnomPenhMap';
import {
  DEFAULT_CART_NAME,
  encodeSaveCode,
  formatCartSignName,
  formatSaveTimestamp,
  getActiveSlot,
  getFirstEmptySlotId,
  getSlotTotalStars,
} from '../data/saveStore';
import { getUi } from '../data/i18n';
import type {
  DayShiftStats,
  DishId,
  DistrictId,
  GameMode,
  LanguageCode,
  ModalType,
  SaveData,
  SaveSlotId,
  SaveStore,
  ScreenMode,
} from '../types/game';
import { CustomerPortrait } from './CustomerPortrait';
import { DistrictLandmark } from './DistrictLandmark';
import {
  BadgeIconSvg,
  DishStepIconSvg,
  UpgradeObjectSvg,
} from './FoodArtSvg';
import { PaintedDishPreview, PaintedGrillItem } from './PaintedFoodArt';

interface ModalsProps {
  screen: ScreenMode;
  modal: ModalType;
  introDish: DishId | null;
  save: SaveData;
  shiftStats: DayShiftStats | null;
  onStartDay: () => void;
  onResume: () => void;
  onOpenModal: (m: ModalType) => void;
  onCloseModal: () => void;
  onDismissIntro: (dishId: DishId) => void;
  onBackToTitle: () => void;
  onSetMode: (mode: GameMode) => void;
  onSetLanguage: (lang: LanguageCode) => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onAmbienceVolumeChange: (v: number) => void;
  onMusicVolumeChange: (v: number) => void;
  activeTrack: MusicTrackId;
  onToggleHints: () => void;
  onToggleExtraPatience?: (day: number) => void;
  debugHotspots: boolean;
  onToggleDebugHotspots: () => void;
  onBuyUpgrade: (id: string) => void;
  onResetSave: () => void;
  onReplayTutorial?: () => void;
  onSelectLevel?: (level: number) => void;
  onRetryLevel?: (level: number) => void;
  isEndless?: boolean;
  onStartEndless?: () => void;
  onEndEndless?: () => void;
  onClaimGoal?: (goalId: string) => void;
  saveStore: SaveStore;
  activeSlotId: SaveSlotId | null;
  onContinueActive: () => void;
  onCreateNewGame: (slotId: SaveSlotId, name: string, mode: GameMode) => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onRenameSlot: (slotId: SaveSlotId, name: string) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onManualSave: () => void;
  onImportSaveCode: (slotId: SaveSlotId, code: string) => { ok: boolean; error?: string };
  onToggleReducedMotion: () => void;
  onShowToast: (msg: string) => void;
}

export function Modals({
  screen,
  modal,
  introDish,
  save,
  shiftStats,
  onStartDay,
  onResume,
  onOpenModal,
  onCloseModal,
  onDismissIntro,
  onBackToTitle,
  onSetMode,
  onSetLanguage,
  onToggleMute,
  onVolumeChange,
  onAmbienceVolumeChange,
  onMusicVolumeChange,
  activeTrack,
  onToggleHints,
  onToggleExtraPatience,
  debugHotspots,
  onToggleDebugHotspots,
  onBuyUpgrade,
  onResetSave,
  onReplayTutorial,
  onSelectLevel,
  onRetryLevel,
  isEndless = false,
  onStartEndless,
  onEndEndless,
  onClaimGoal,
  saveStore,
  activeSlotId,
  onContinueActive,
  onCreateNewGame,
  onLoadSlot,
  onRenameSlot,
  onDeleteSlot,
  onManualSave,
  onImportSaveCode,
  onToggleReducedMotion,
  onShowToast,
}: ModalsProps): React.ReactElement | null {
  const [codexTab, setCodexTab] = useState<'recipes' | 'regulars' | 'stats'>('recipes');
  const [shopTab, setShopTab] = useState<UpgradeCategory>('gear');
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null);
  const justBoughtTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (justBoughtTimerRef.current) window.clearTimeout(justBoughtTimerRef.current);
    };
  }, []);
  const handleShopBuyClick = (id: string) => {
    onBuyUpgrade(id);
    setJustBoughtId(id);
    if (justBoughtTimerRef.current) window.clearTimeout(justBoughtTimerRef.current);
    justBoughtTimerRef.current = window.setTimeout(() => setJustBoughtId(null), 620);
  };
  const [mapDistrict, setMapDistrict] = useState<DistrictId>(() => {
    const lvl = Math.min(MAP_TOTAL_LEVELS, Math.max(1, save.day));
    if (lvl >= 25) return 'bkk1_sunset';
    if (lvl >= 19) return 'night_market';
    if (lvl >= 13) return 'russian_market';
    if (lvl >= 7) return 'central_market';
    return 'riverside';
  });
  const [selectedMapLevel, setSelectedMapLevel] = useState<number>(() =>
    Math.min(MAP_TOTAL_LEVELS, Math.max(1, save.day))
  );
  const [confirmReset, setConfirmReset] = useState(false);

  // Phase 7 local state for New Game, Save Manager & Backup Export/Import
  const [newGameSlot, setNewGameSlot] = useState<SaveSlotId>(
    () => getFirstEmptySlotId(saveStore) || 1
  );
  const [newGameName, setNewGameName] = useState(DEFAULT_CART_NAME);
  const [newGameMode, setNewGameMode] = useState<GameMode>('chef');
  const [renamingSlot, setRenamingSlot] = useState<SaveSlotId | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);
  const [importText, setImportText] = useState('');
  const [importTarget, setImportTarget] = useState<SaveSlotId>(
    () => getFirstEmptySlotId(saveStore) || activeSlotId || 1
  );
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [exportedCode, setExportedCode] = useState<string | null>(null);

  const activeSlotRecord = getActiveSlot(saveStore);
  const openNewGameForSlot = (preferred?: SaveSlotId) => {
    const slot = preferred || getFirstEmptySlotId(saveStore) || 1;
    setNewGameSlot(slot);
    setNewGameName(DEFAULT_CART_NAME);
    setNewGameMode(save.mode);
    onOpenModal('newgame');
  };

  const ui = getUi(save.language);
  const canBuyUpgrade = hasAffordableUpgrade(save);
  const tabHasAffordable = (cat: UpgradeCategory) =>
    UPGRADES.some((up) => {
      if (up.category !== cat) return false;
      const lvl = save.upgrades[up.id] || 0;
      return lvl < up.costs.length && save.coins >= up.costs[lvl];
    });
  const unlockedLevel = Math.min(
    MAP_TOTAL_LEVELS,
    Math.max(save.unlockedLevel || 1, Math.min(MAP_TOTAL_LEVELS, save.day))
  );
  const levelStars = save.levelStars || {};
  const totalMapStars = Object.values(levelStars).reduce<number>((sum, v) => sum + (v || 0), 0);
  const unlockedDishes = getUnlockedDishes(save.day, save.mode, save.upgrades, save.seenDishes);
  const dayKey = String(save.day);
  const failedForDay = save.failedAttempts?.[dayKey] || 0;
  const extraPatienceOn = Boolean(save.extraPatienceDays?.[dayKey]);
  const showExtraPatienceToggle =
    save.mode === 'chef' && Boolean(onToggleExtraPatience) && (failedForDay >= 2 || extraPatienceOn);

  const getVisualStepsForMode = (dishId: DishId) => {
    if (save.mode === 'cozy' && dishId === 'num_pang') {
      return [
        { iconKey: 'bread', label: ui.breadLabel },
        { iconKey: 'pate', label: ui.pateShort },
        { iconKey: 'pork', label: ui.porkLabel },
        { iconKey: 'veggies', label: ui.cozyVeggiesShort },
      ];
    }
    if (save.mode === 'cozy' && dishId === 'num_pang_special') {
      return [
        { iconKey: 'bread', label: ui.breadLabel },
        { iconKey: 'pate', label: ui.pateShort },
        { iconKey: 'pork', label: ui.porkLabel },
        { iconKey: 'egg', label: ui.eggLabel },
        { iconKey: 'veggies', label: ui.cozyVeggiesShort },
      ];
    }
    return DISH_SPECS[dishId].visualSteps;
  };
  const earnedBadges = BADGES.filter((b) => save.badges[b.id]).length;
  const totalUpgradeLevels = UPGRADES.reduce((sum, u) => sum + u.costs.length, 0);
  const installedUpgradeLevels = UPGRADES.reduce(
    (sum, u) => sum + Math.min(u.costs.length, save.upgrades[u.id] || 0),
    0
  );
  const daysCompleted = Math.max(0, save.day - 1);
  const sRankPct =
    save.totalServed > 0
      ? Math.min(100, Math.round((save.perfectDishes / save.totalServed) * 100))
      : 0;
  const activeShift =
    save.activeShift && save.activeShift.day === save.day ? save.activeShift : null;
  const activeShiftTarget = getOrdersForDay(save.day);

  const copyReceipt = () => {
    if (!shiftStats) return;
    const starText = `${shiftStats.stars}/3 Stars`;
    const bestSellerText =
      shiftStats.bestSellerDishId && shiftStats.bestSellerCount > 0
        ? `${DISH_SPECS[shiftStats.bestSellerDishId].shortName} (${shiftStats.bestSellerCount}×)`
        : '—';
    const text = [
      `NUM PANG RUSH — Day ${shiftStats.completedDay} Receipt`,
      `${starText} | Net Profit: ${shiftStats.netProfit}c`,
      `Orders: ${shiftStats.servedCount}/${shiftStats.ordersTarget} | Items Sold: ${shiftStats.itemsSoldTotal} | Perfect!: ${shiftStats.perfectCount}`,
      `Best Seller: ${bestSellerText}`,
      `Best Moment: ${shiftStats.bestMoment}`,
    ].join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => onShowToast('Shift receipt copied!'))
        .catch(() => onShowToast('Clipboard unavailable in this sandbox.'));
    } else {
      onShowToast('Clipboard unavailable in this sandbox.');
    }
  };

  return (
    <>
      {/* =====================================================================
          TITLE SCREEN — Full-bleed Golden-Hour Street Cart Hero (no walls of text)
          ===================================================================== */}
      {screen === 'title' && (
        <div className="title-overlay">
          <img
            src={titleHeroImg}
            alt=""
            className="title-hero-img"
            draggable={false}
          />
          <div className="title-hero-scrim" aria-hidden="true" />
          <div className="title-lantern-glows" aria-hidden="true">
            <span className="title-lantern-orb orb-1" />
            <span className="title-lantern-orb orb-2" />
            <span className="title-lantern-orb orb-3" />
            <span className="title-lantern-orb orb-4" />
          </div>

          <div className="title-corner-lang" role="group" aria-label="Language switch">
            <button
              type="button"
              className={save.language === 'en' ? 'active' : ''}
              onClick={() => onSetLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={`khmer ${save.language === 'km' ? 'active' : ''}`}
              onClick={() => onSetLanguage('km')}
            >
              ខ្មែរ
            </button>
          </div>

          <div className="title-content title-main-menu-layout">
            <div className="title-logo-block">
              <div className="title-khmer khmer">រទេះនំប៉័ងភ្នំពេញ</div>
              <h1 className="title-wordmark">Num Pang Rush</h1>
            </div>

            <div className="main-menu-stack" role="navigation" aria-label="Main menu">
              {activeSlotRecord && (
                <button
                  type="button"
                  className="btn-start-cooking menu-continue-btn"
                  onClick={onContinueActive}
                >
                  <span className="menu-continue-row">
                    <Play size={20} fill="currentColor" aria-hidden="true" />
                    <span>{ui.menuContinue}</span>
                  </span>
                  <span className="menu-continue-sub">
                    {(() => {
                      const activeDist = getDistrictForLevel(activeSlotRecord.data.day);
                      const distLabel =
                        save.language === 'km' ? activeDist.nameKm : activeDist.nameEn;
                      return ui.continueMeta(
                        activeSlotRecord.name,
                        distLabel,
                        activeSlotRecord.data.day,
                        getSlotTotalStars(activeSlotRecord.data),
                        activeSlotRecord.data.coins
                      );
                    })()}
                  </span>
                </button>
              )}

              <button
                type="button"
                className={activeSlotRecord ? 'menu-btn' : 'btn-start-cooking'}
                onClick={() => openNewGameForSlot()}
              >
                <Plus size={18} aria-hidden="true" />
                <span>{ui.menuNewGame}</span>
              </button>

              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  setImportFeedback(null);
                  setExportedCode(null);
                  setConfirmDeleteSlot(null);
                  setRenamingSlot(null);
                  onOpenModal('saves');
                }}
              >
                <FolderOpen size={18} aria-hidden="true" />
                <span>{ui.menuLoadGame}</span>
              </button>

              <button
                type="button"
                className="menu-btn"
                onClick={() => onOpenModal('settings')}
              >
                <Settings size={18} aria-hidden="true" />
                <span>{ui.menuSettings}</span>
              </button>

              {activeSlotRecord && isEndlessUnlocked(save) && onStartEndless && (
                <button
                  type="button"
                  className="title-endless-btn"
                  onClick={onStartEndless}
                >
                  <Moon size={16} aria-hidden="true" />
                  <span>{ui.endlessBtn}</span>
                </button>
              )}
            </div>

            <nav className="title-links-bar" aria-label="Cart menu">
              <button
                type="button"
                className="title-link title-link-howto"
                onClick={() => onOpenModal('howto')}
              >
                <HelpCircle size={16} aria-hidden="true" />
                <span>{ui.howToPlay}</span>
              </button>
              {activeSlotRecord && (
                <button type="button" className="title-link" onClick={() => onOpenModal('map')}>
                  <MapIcon size={16} aria-hidden="true" />
                  <span>{ui.mapBtn}</span>
                </button>
              )}
              <button type="button" className="title-link" onClick={() => onOpenModal('recipes')}>
                <BookOpen size={16} aria-hidden="true" />
                <span>{ui.codex}</span>
              </button>
              {activeSlotRecord && (
                <button
                  type="button"
                  className="title-link has-afford-wrap"
                  onClick={() => onOpenModal('shop')}
                >
                  <ShoppingCart size={16} aria-hidden="true" />
                  <span>{ui.shop}</span>
                  {canBuyUpgrade && (
                    <span className="shop-afford-dot" aria-label={ui.shopAffordAria} />
                  )}
                </button>
              )}
              <button type="button" className="title-link" onClick={() => onOpenModal('badges')}>
                <Award size={16} aria-hidden="true" />
                <span>
                  {ui.badges} ({earnedBadges}/{BADGES.length})
                </span>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* =====================================================================
          HOW TO PLAY — 3 Short Illustrated Picture Steps
          ===================================================================== */}
      {modal === 'howto' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.howToPlayTitle}>
          <div className="modal-sheet wide-sheet howto-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.howToPlayTitle}</h2>
                <span className="modal-sub">{ui.howToPlaySub}</span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="howto-steps-grid">
              {/* Step 1: Check the Order */}
              <div className="howto-step-card">
                <div className="howto-picture howto-pic-order" aria-hidden="true">
                  <div className="howto-mini-portrait">
                    <CustomerPortrait char={REGULARS[0]} compact />
                  </div>
                  <div className="howto-mini-ticket">
                    <PaintedDishPreview dishId="num_pang" size={44} />
                    <div className="howto-mini-checks">
                      <span className="done"><Check size={10} strokeWidth={3} /></span>
                      <span className="done"><Check size={10} strokeWidth={3} /></span>
                      <span />
                    </div>
                  </div>
                </div>
                <div className="howto-step-copy">
                  <h3>{ui.howToSteps[0].title}</h3>
                  <p>{ui.howToSteps[0].body}</p>
                </div>
              </div>

              {/* Step 2: Cook & Build */}
              <div className="howto-step-card">
                <div className="howto-picture howto-pic-cook" aria-hidden="true">
                  <img
                    src={counterContinuousImg}
                    alt=""
                    className="howto-pic-bg"
                    style={{ objectPosition: 'left center' }}
                    draggable={false}
                  />
                  <div className="howto-cook-ring">
                    <PaintedGrillItem type="pork" progress={78} glazed />
                  </div>
                  <div className="howto-cook-drink">
                    <PaintedDishPreview dishId="coffee" size={42} />
                  </div>
                </div>
                <div className="howto-step-copy">
                  <h3>{ui.howToSteps[1].title}</h3>
                  <p>{ui.howToSteps[1].body}</p>
                </div>
              </div>

              {/* Step 3: Serve for 3 Stars */}
              <div className="howto-step-card">
                <div className="howto-picture howto-pic-serve" aria-hidden="true">
                  <div className="howto-stars-row">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        size={20}
                        className="star-lit"
                        fill="#F2B134"
                      />
                    ))}
                  </div>
                  <div className="howto-serve-dishes">
                    <PaintedDishPreview dishId="num_pang_special" size={48} />
                    <PaintedDishPreview dishId="mango_rice" size={42} />
                  </div>
                  <span className="howto-serve-chip">
                    <HandPlatter size={13} />
                    <span>{ui.serveBtn}</span>
                  </span>
                </div>
                <div className="howto-step-copy">
                  <h3>{ui.howToSteps[2].title}</h3>
                  <p>{ui.howToSteps[2].body}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-intro-go"
              onClick={onCloseModal}
            >
              <Flame size={18} aria-hidden="true" />
              <span>{ui.gotItCook}</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          ONE-CARD NEW DISH INTRODUCTION (shown once per newly encountered dish)
          ===================================================================== */}
      {screen === 'playing' && introDish && !modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="New dish guide">
          <div className="dish-intro-card">
            <div className="intro-header">
              <div className="intro-dish-art">
                <PaintedDishPreview dishId={introDish} size={68} />
              </div>
              <div>
                <div className="intro-kicker">
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{ui.newRecipe}</span>
                </div>
                <h2>{DISH_SPECS[introDish].name}</h2>
                <div className="intro-khmer khmer">{DISH_SPECS[introDish].khmer}</div>
              </div>
            </div>

            <div className="intro-steps-strip">
              {getVisualStepsForMode(introDish).map((step, i) => (
                <div key={step.label} className="intro-step-tile">
                  <span className="intro-step-num">{i + 1}</span>
                  <div className="intro-step-icon">
                    <DishStepIconSvg iconKey={step.iconKey} />
                  </div>
                  <span className="intro-step-label">{step.label}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn-intro-go"
              onClick={() => onDismissIntro(introDish)}
            >
              <Flame size={18} aria-hidden="true" />
              <span>{ui.gotItCook}</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          PAUSE MENU (Quick actions, Save Progress, Switch Slot, Settings)
          ===================================================================== */}
      {screen === 'paused' && !modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.kitchenPaused}>
          <div className="modal-sheet pause-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.kitchenPaused}</h2>
                <span className="modal-sub">
                  {activeSlotRecord ? `${activeSlotRecord.name} · ` : ''}
                  {ui.pauseSub(save.day)}
                </span>
              </div>
              <button type="button" className="modal-close" onClick={onResume} aria-label={ui.resumeShift}>
                <X size={20} />
              </button>
            </div>

            <div className="pause-primary-actions">
              <button type="button" className="btn-accent-full" onClick={onResume}>
                <Play size={18} fill="currentColor" aria-hidden="true" />
                <span>{ui.resumeShift}</span>
              </button>
              {isEndless && onEndEndless && (
                <button type="button" className="btn-ghost-full" onClick={onEndEndless}>
                  <Moon size={16} aria-hidden="true" />
                  <span>{ui.endlessEndBtn}</span>
                </button>
              )}
            </div>

            <div className="modal-scroll-body">
            <div className="pause-nav-grid pause-nav-grid-4">
              <button type="button" className="pause-tile" onClick={() => onOpenModal('recipes')}>
                <BookOpen size={20} aria-hidden="true" />
                <span>{ui.recipeCodex}</span>
              </button>
              <button
                type="button"
                className="pause-tile has-afford-wrap"
                onClick={() => onOpenModal('shop')}
              >
                <ShoppingCart size={20} aria-hidden="true" />
                <span>{ui.cartShop}</span>
                {canBuyUpgrade && (
                  <span className="shop-afford-dot" aria-label={ui.shopAffordAria} />
                )}
              </button>
              <button type="button" className="pause-tile" onClick={() => onOpenModal('badges')}>
                <Award size={20} aria-hidden="true" />
                <span>
                  {ui.badges} ({earnedBadges}/{BADGES.length})
                </span>
              </button>
              <button type="button" className="pause-tile" onClick={() => onOpenModal('settings')}>
                <Settings size={20} aria-hidden="true" />
                <span>{ui.menuSettings}</span>
              </button>
            </div>

            <div className="pause-save-actions">
              <button type="button" className="btn-save-progress" onClick={onManualSave}>
                <Save size={16} aria-hidden="true" />
                <span>{ui.manualSaveBtn}</span>
              </button>
              <button
                type="button"
                className="btn-switch-slot"
                onClick={() => {
                  setImportFeedback(null);
                  setExportedCode(null);
                  setConfirmDeleteSlot(null);
                  setRenamingSlot(null);
                  onOpenModal('saves');
                }}
              >
                <FolderOpen size={16} aria-hidden="true" />
                <span>{ui.switchLoadSlotBtn}</span>
              </button>
            </div>

            {showExtraPatienceToggle && (
              <div className="settings-list">
                <div className="setting-row">
                  <div className="setting-info">
                    <Heart size={17} aria-hidden="true" />
                    <div className="setting-label-stack">
                      <span>{ui.extraPatienceLabel}</span>
                      <small className="setting-track-sub">{ui.extraPatienceHint}</small>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${extraPatienceOn ? 'on' : ''}`}
                    onClick={() => onToggleExtraPatience?.(save.day)}
                    aria-pressed={extraPatienceOn}
                  >
                    <span className="toggle-knob" />
                    <span className="toggle-text">{extraPatienceOn ? ui.onLabel : ui.offLabel}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="shortcuts-strip">
              <span>{ui.keysLabel}</span>
              <kbd>G</kbd> {ui.porkLabel}
              <kbd>C</kbd> {ui.brewLabel}
              <kbd>S</kbd> {ui.steamLabel}
              <kbd>Space</kbd> {ui.serveBtn}
              <kbd>P</kbd> {save.language === 'km' ? 'ផ្អាក' : 'Pause'}
            </div>

            <div className="pause-footer">
              <div className="pause-footer-left">
                <button type="button" className="btn-ghost-sm" onClick={onBackToTitle}>
                  <Home size={15} aria-hidden="true" />
                  <span>{ui.titleScreenBtn}</span>
                </button>
                <button type="button" className="btn-ghost-sm" onClick={() => onOpenModal('map')}>
                  {ui.mapBtn}
                </button>
                <button type="button" className="btn-ghost-sm" onClick={() => onOpenModal('howto')}>
                  {ui.howToPlay}
                </button>
                {onReplayTutorial && (
                  <button type="button" className="btn-ghost-sm" onClick={onReplayTutorial}>
                    {ui.tutorialReplay}
                  </button>
                )}
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  className="btn-danger-link"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{ui.resetSaveBtn}</span>
                </button>
              ) : (
                <div className="confirm-reset-row">
                  <span>{ui.confirmResetPrompt}</span>
                  <button
                    type="button"
                    className="btn-danger-sm"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetSave();
                    }}
                  >
                    {ui.yesResetBtn}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => setConfirmReset(false)}
                  >
                    {ui.cancelBtn}
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DAY-END THERMAL PAPER RECEIPT
          ===================================================================== */}
      {screen === 'dayend' && shiftStats && !modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Shift summary receipt">
          <div className="receipt-paper">
            <div className="receipt-edge top" aria-hidden="true" />
            <div className="receipt-inner">
              <div className="receipt-brand">
                <span className="khmer">រទេះនំប៉័ងភ្នំពេញ</span>
                {(() => {
                  const receiptBrandName = formatCartSignName(activeSlotRecord?.name);
                  const isKhmerBrand = /[\u1780-\u17FF]/.test(receiptBrandName);
                  return (
                    <strong className={isKhmerBrand ? 'khmer' : ''}>{receiptBrandName}</strong>
                  );
                })()}
                <span>
                  {shiftStats.isEndless
                    ? ui.endlessTitle
                    : ui.shiftReceiptTitle(shiftStats.completedDay)}
                </span>
                {shiftStats.isFestivalDay && (
                  <span className="receipt-festival-tag">
                    <Sparkles size={12} aria-hidden="true" />
                    <span>{ui.festivalBanner}</span>
                  </span>
                )}
              </div>

              <div className="receipt-stars" aria-label={`${shiftStats.stars} out of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    size={30}
                    className={n <= shiftStats.stars ? `star-lit star-pop-${n}` : 'star-dim'}
                    fill={n <= shiftStats.stars ? '#F2B134' : 'none'}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="receipt-headline">{shiftStats.headline}</div>
              {(() => {
                if (shiftStats.isEndless || !shiftStats.passed || shiftStats.stars >= 3) return null;
                const targets = getDayStarTargets(shiftStats.completedDay);
                const nextStar: 2 | 3 = shiftStats.stars <= 1 ? 2 : 3;
                const nextGoal = nextStar === 2 ? targets.twoStarCoins : targets.threeStarCoins;
                const needed = Math.max(0, nextGoal - shiftStats.netProfit);
                if (needed <= 0) return null;
                return (
                  <div className="receipt-next-star-pill">
                    <Star size={12} fill="#F2B134" stroke="#92400e" aria-hidden="true" />
                    <span>{ui.nextStarHint(needed, nextStar)}</span>
                  </div>
                );
              })()}

              <div className="receipt-scroll-body">
              <div className="receipt-lines">
                <div className="r-line">
                  <span>{shiftStats.isEndless ? (save.language === 'km' ? 'ភ្ញៀវបានបម្រើ' : 'Guests Served') : ui.dailyGoalRow}</span>
                  <strong className="r-goal-val">
                    {shiftStats.isEndless
                      ? shiftStats.servedCount
                      : `${shiftStats.servedCount}/${shiftStats.ordersTarget}`}
                    {!shiftStats.isEndless && shiftStats.servedCount >= shiftStats.ordersTarget && (
                      <span className="r-goal-met">{ui.goalMetTag}</span>
                    )}
                  </strong>
                </div>
                <div className="r-line">
                  <span>{ui.itemsSoldRow}</span>
                  <strong>{shiftStats.itemsSoldTotal}</strong>
                </div>
                <div className="r-line">
                  <span>{ui.foodDrinksRow}</span>
                  <span>+{shiftStats.grossSales}¢</span>
                </div>
                <div className="r-line">
                  <span>{ui.craftTipsRow}</span>
                  <span>+{shiftStats.craftTips}¢</span>
                </div>
                {shiftStats.streakBonus > 0 && (
                  <div className="r-line">
                    <span>{ui.streakBonusRow}</span>
                    <span>+{shiftStats.streakBonus}¢</span>
                  </div>
                )}
                {shiftStats.comboBonus > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.comboBonusRow}</span>
                    <span>+{shiftStats.comboBonus}¢</span>
                  </div>
                )}
                {shiftStats.specialBonus > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.specialBonusRow}</span>
                    <span>+{shiftStats.specialBonus}¢</span>
                  </div>
                )}
                {shiftStats.deliveryBonus > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.deliveryBonusRow}</span>
                    <span>+{shiftStats.deliveryBonus}¢</span>
                  </div>
                )}
                {(shiftStats.freshCutBonus || 0) > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.freshCutBonusRow}</span>
                    <span>+{shiftStats.freshCutBonus}¢</span>
                  </div>
                )}
                {(shiftStats.festivalBonus || 0) > 0 && (
                  <div className="r-line bonus festival">
                    <span>{ui.festivalBonusRow}</span>
                    <span>+{shiftStats.festivalBonus}¢</span>
                  </div>
                )}
                {(shiftStats.dailyReward || 0) > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.dailyRewardRow}</span>
                    <span>+{shiftStats.dailyReward}¢</span>
                  </div>
                )}
                {shiftStats.wasteCost > 0 && (
                  <div className="r-line waste">
                    <span>{ui.tossedWasteRow}</span>
                    <span>-{shiftStats.wasteCost}¢</span>
                  </div>
                )}
                {(shiftStats.missedCount || 0) > 0 && (
                  <div className="r-line">
                    <span>{ui.missedGuestsRow}</span>
                    <span>{shiftStats.missedCount}</span>
                  </div>
                )}
                {(shiftStats.feverCount || 0) > 0 && (
                  <div className="r-line bonus">
                    <span>{ui.feverRowLabel}</span>
                    <span>{shiftStats.feverCount}×</span>
                  </div>
                )}
                {(shiftStats.quickComboBest || 0) >= 2 && (
                  <div className="r-line bonus">
                    <span>{ui.quickBestRowLabel}</span>
                    <span>{shiftStats.quickComboBest}×</span>
                  </div>
                )}
                <div className="r-divider" />
                <div className="r-line total">
                  <span>{ui.netProfitRow}</span>
                  <strong>
                    {shiftStats.netProfit}¢ {shiftStats.isNewBest ? `· ${ui.newBestTag}` : ''}
                  </strong>
                </div>
                {shiftStats.passed === false && (shiftStats.oneStarGoal || 0) > 0 && (
                  <div className="r-line">
                    <span>{ui.oneStarGoalLine(shiftStats.oneStarGoal || 0)}</span>
                    <span>{shiftStats.netProfit}¢</span>
                  </div>
                )}
              </div>

              {shiftStats.bestSellerDishId && shiftStats.bestSellerCount > 0 && (
                <div className="receipt-bestseller">
                  <div className="bestseller-art">
                    <PaintedDishPreview dishId={shiftStats.bestSellerDishId} size={34} />
                  </div>
                  <div className="bestseller-meta">
                    <span className="moment-label">{ui.bestSellerRow}</span>
                    <strong>
                      {DISH_SPECS[shiftStats.bestSellerDishId].shortName} ·{' '}
                      {shiftStats.bestSellerCount}×
                    </strong>
                  </div>
                </div>
              )}

              <div className="receipt-moment">
                <span className="moment-label">{ui.bestMomentLabel}</span>
                <strong>{shiftStats.bestMoment}</strong>
              </div>

              {!shiftStats.isEndless && shiftStats.unlockNote && (
                <div className="receipt-unlock">
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{shiftStats.unlockNote}</span>
                </div>
              )}
              </div>

              <div className="receipt-actions">
                {shiftStats.passed === false &&
                  save.mode === 'chef' &&
                  ((save.failedAttempts?.[String(shiftStats.completedDay)] || 0) >= 2 ||
                    Boolean(save.extraPatienceDays?.[String(shiftStats.completedDay)])) && (
                    <button
                      type="button"
                      className={`extra-patience-pill on-receipt ${
                        save.extraPatienceDays?.[String(shiftStats.completedDay)] ? 'on' : ''
                      }`}
                      onClick={() => onToggleExtraPatience?.(shiftStats.completedDay)}
                      aria-pressed={Boolean(
                        save.extraPatienceDays?.[String(shiftStats.completedDay)]
                      )}
                      title={ui.extraPatienceHint}
                    >
                      <Heart size={15} aria-hidden="true" />
                      <span>
                        {ui.extraPatienceLabel}:{' '}
                        {save.extraPatienceDays?.[String(shiftStats.completedDay)]
                          ? ui.onLabel
                          : ui.offLabel}
                      </span>
                    </button>
                  )}
                <button
                  type="button"
                  className="btn-next-day"
                  onClick={() => {
                    if (shiftStats.isEndless && onStartEndless) {
                      onStartEndless();
                    } else if (shiftStats.passed === false) {
                      if (onRetryLevel) onRetryLevel(shiftStats.completedDay);
                      else onStartDay();
                    } else if (shiftStats.completedDay < MAP_TOTAL_LEVELS) {
                      if (onSelectLevel) onSelectLevel(shiftStats.completedDay + 1);
                      else onStartDay();
                    } else if (onRetryLevel) {
                      onRetryLevel(shiftStats.completedDay);
                    } else {
                      onStartDay();
                    }
                  }}
                >
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                  <span>
                    {shiftStats.isEndless
                      ? ui.endlessBtn
                      : shiftStats.passed === false
                      ? ui.retryBtn
                      : shiftStats.completedDay < MAP_TOTAL_LEVELS
                      ? ui.nextLevelBtn(shiftStats.completedDay + 1)
                      : ui.retryBtn}
                  </span>
                </button>
                <div className="receipt-sub-btns">
                  <button
                    type="button"
                    className="btn-receipt-sec"
                    onClick={() => {
                      if (onRetryLevel) onRetryLevel(shiftStats.completedDay);
                      else onStartDay();
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{ui.retryBtn}</span>
                  </button>
                  <button type="button" className="btn-receipt-sec" onClick={() => onOpenModal('map')}>
                    <MapIcon size={15} aria-hidden="true" />
                    <span>{ui.mapBtn}</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-receipt-sec has-afford-wrap ${
                      canBuyUpgrade ? 'is-shop-ready' : ''
                    } ${!shiftStats.isEndless && shiftStats.stars < 3 && canBuyUpgrade ? 'has-upgrade-nudge' : ''}`}
                    onClick={() => onOpenModal('shop')}
                    title={canBuyUpgrade ? ui.upgradeYourCartBadge : ui.cartShop}
                  >
                    <ShoppingCart size={15} aria-hidden="true" />
                    <span>{save.coins}¢</span>
                    {!shiftStats.isEndless && shiftStats.stars < 3 && canBuyUpgrade ? (
                      <span className="shop-nudge-badge">{ui.upgradeYourCartBadge}</span>
                    ) : canBuyUpgrade ? (
                      <span className="shop-afford-dot" aria-label={ui.shopAffordAria} />
                    ) : null}
                  </button>
                  <button type="button" className="btn-receipt-sec" onClick={copyReceipt} aria-label={ui.copyBtn}>
                    <Copy size={15} aria-hidden="true" />
                    <span>{ui.copyBtn}</span>
                  </button>
                </div>
              </div>

              <div className="receipt-footer-stamp" aria-hidden="true">
                <span className="receipt-barcode" />
                <span className="receipt-thanks">
                  {save.language === 'km' ? 'អរគុណ · ជួបគ្នាថ្ងៃស្អែក' : 'THANK YOU · PHNOM PENH'}
                </span>
              </div>
            </div>
            <div className="receipt-edge bottom" aria-hidden="true" />
          </div>
        </div>
      )}

      {/* =====================================================================
          CART EQUIPMENT SHOP (Illustrated Objects that visibly appear on cart)
          ===================================================================== */}
      {modal === 'shop' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.shopTitle}>
          <div className="modal-sheet wide-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.shopTitle}</h2>
                <span className="modal-sub">{ui.shopSub}</span>
              </div>
              <div className="modal-head-right">
                <span className="shop-wallet">
                  <Coins size={16} aria-hidden="true" />
                  <strong>{save.coins}¢</strong>
                </span>
                <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="codex-tabs shop-tabs" role="tablist" aria-label={ui.shopTitle}>
              {(
                [
                  { id: 'gear', label: ui.shopTabGear },
                  { id: 'ingredients', label: ui.shopTabIngredients },
                  { id: 'service', label: ui.shopTabService },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={shopTab === tab.id}
                  className={`has-afford-wrap ${shopTab === tab.id ? 'active' : ''}`}
                  onClick={() => setShopTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {tabHasAffordable(tab.id) && (
                    <span className="shop-afford-dot" aria-label={ui.shopAffordAria} />
                  )}
                </button>
              ))}
            </div>

            <div className="shop-objects-grid">
              {UPGRADES.filter((up) => up.category === shopTab).map((up) => {
                const lvl = save.upgrades[up.id] || 0;
                const maxLvl = up.costs.length;
                const isMax = lvl >= maxLvl;
                const cost = isMax ? 0 : up.costs[lvl];
                const canAfford = !isMax && save.coins >= cost;
                const desc = isMax ? up.descs[maxLvl - 1] : up.descs[lvl];

                return (
                  <div
                    key={up.id}
                    className={`shop-object-card ${isMax ? 'maxed' : canAfford ? 'is-affordable' : ''} ${
                      justBoughtId === up.id ? 'just-bought' : ''
                    }`}
                  >
                    <div className="shop-object-art">
                      <UpgradeObjectSvg id={up.id} />
                    </div>
                    <div className="shop-object-body">
                      <div className="shop-object-top">
                        <strong>{up.name}</strong>
                        <div className="shop-object-meta-right">
                          {canAfford && (
                            <span className="shop-ready-tag">{ui.shopReadyTag}</span>
                          )}
                          <div className="lvl-pips" aria-label={`Level ${lvl} of ${maxLvl}`}>
                            {Array.from({ length: maxLvl }).map((_, idx) => (
                              <span key={idx} className={idx < lvl ? 'lit' : ''} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p>{desc}</p>
                      <button
                        type="button"
                        className={`btn-buy-obj ${isMax ? 'owned' : canAfford ? 'afford' : ''}`}
                        disabled={isMax || !canAfford}
                        onClick={() => handleShopBuyClick(up.id)}
                      >
                        {isMax ? (
                          <>
                            <Check size={15} aria-hidden="true" />
                            <span>{ui.installedOnCart}</span>
                          </>
                        ) : (
                          <>
                            <Coins size={15} aria-hidden="true" />
                            <span>{ui.buyLabel(cost)}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          RECIPE CODEX & REGULARS BOOK
          ===================================================================== */}
      {modal === 'recipes' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.recipeCodex}>
          <div className="modal-sheet wide-sheet">
            <div className="modal-head">
              <div className="codex-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={codexTab === 'recipes'}
                  className={codexTab === 'recipes' ? 'active' : ''}
                  onClick={() => setCodexTab('recipes')}
                >
                  {ui.recipesTab(unlockedDishes.length, Object.keys(DISH_SPECS).length)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={codexTab === 'regulars'}
                  className={codexTab === 'regulars' ? 'active' : ''}
                  onClick={() => setCodexTab('regulars')}
                >
                  {ui.regularsTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={codexTab === 'stats'}
                  className={codexTab === 'stats' ? 'active' : ''}
                  onClick={() => setCodexTab('stats')}
                >
                  {ui.statsTab}
                </button>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            {codexTab === 'recipes' ? (
              <div className="codex-list">
                {(Object.keys(DISH_SPECS) as DishId[]).map((dishId) => {
                  const spec = DISH_SPECS[dishId];
                  const unlocked = unlockedDishes.includes(dishId);
                  const mastery = getDishMastery(save.dishServes?.[dishId] || 0);
                  const premBonus = getPremiumIngredientBonus(dishId, save.upgrades);
                  const effectivePrice = spec.basePrice + premBonus + mastery.bonusCoins;
                  return (
                    <div key={dishId} className={`codex-card ${unlocked ? '' : 'locked'}`}>
                      <div className="codex-card-head">
                        <div className="codex-dish-medallion">
                          <PaintedDishPreview dishId={dishId} size={48} />
                        </div>
                        <div className="codex-title-col">
                          <strong>{spec.name}</strong>
                          <span className="codex-khmer khmer">{spec.khmer}</span>
                        </div>
                        <span className="codex-day-tag">
                          {unlocked ? `${effectivePrice}¢` : ui.dayLabel(spec.unlockDay)}
                        </span>
                      </div>
                      <div className="codex-mastery-row" aria-label={ui.masteryLabel(mastery.stars)}>
                        <span className="codex-mastery-stars" aria-hidden="true">
                          {[1, 2, 3, 4].map((n) => (
                            <Star
                              key={n}
                              size={12}
                              fill={n <= mastery.stars ? '#facc15' : 'none'}
                              stroke={n <= mastery.stars ? '#b45309' : 'rgba(255,240,206,0.34)'}
                            />
                          ))}
                        </span>
                        <div className="codex-mastery-track">
                          <div
                            className={`codex-mastery-fill stars-${mastery.stars}`}
                            style={{ width: `${mastery.progressPct}%` }}
                          />
                        </div>
                        <span className="codex-mastery-text">
                          {mastery.nextAt === null
                            ? ui.masteryMaxLabel
                            : `${ui.masteryNextLabel(mastery.serves, mastery.nextAt)}${
                                mastery.bonusCoins > 0 ? ` · ${ui.masteryBonusLabel(mastery.bonusCoins)}` : ''
                              }`}
                        </span>
                      </div>
                      <div className="codex-visual-row" aria-label="Preparation steps">
                        {(() => {
                          const steps = getVisualStepsForMode(dishId);
                          return steps.map((st, idx) => (
                            <React.Fragment key={st.label}>
                              <span className="codex-step-mini">
                                <span className="mini-idx">{idx + 1}.</span>
                                <span>{st.label}</span>
                              </span>
                              {idx < steps.length - 1 && (
                                <span className="codex-step-arrow" aria-hidden="true">›</span>
                              )}
                            </React.Fragment>
                          ));
                        })()}
                      </div>
                      <p className="codex-tip">{spec.proTip}</p>
                    </div>
                  );
                })}
              </div>
            ) : codexTab === 'regulars' ? (
              <div className="regulars-grid">
                {REGULARS.map((char) => {
                  const visits = save.visits[char.id] || 0;
                  const f = getFriendshipLevel(visits);
                  const remaining = f.nextAt !== null ? Math.max(0, f.nextAt - visits) : 0;
                  return (
                    <div key={char.id} className={`regular-card ${f.level >= 2 ? 'is-friend' : ''}`}>
                      <div className="regular-avatar">
                        <CustomerPortrait char={char} compact />
                      </div>
                      <div className="regular-info">
                        <div className="regular-name-row">
                          <strong>{char.name}</strong>
                          <span className={`friend-lv-pill lv-${f.level}`}>
                            {ui.friendBadgeShort(f.level)}
                          </span>
                        </div>
                        <span className="regular-role">
                          {char.role} · {ui.friendshipTitles[f.level]}
                        </span>
                        <span className="regular-fav">
                          {DISH_SPECS[char.favDish].shortName}
                          {f.tipBonus > 0 ? ` · ${ui.friendTipLabel(f.tipBonus)}` : ''}
                        </span>
                        <div className="friend-progress-wrap">
                          <div className="friend-progress-track">
                            <div
                              className={`friend-progress-fill lv-${f.level}`}
                              style={{ width: `${f.progressPct}%` }}
                            />
                          </div>
                          <span className="regular-visits">
                            {f.nextAt === null
                              ? `${visits} · ${ui.maxFriendLabel}`
                              : `${visits}/${f.nextAt} · ${ui.nextFriendLabel(remaining)}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="kitchen-ledger-card">
                <div className="ledger-head">
                  <div className="ledger-head-icon" aria-hidden="true">
                    <TrendingUp size={18} />
                  </div>
                  <div className="ledger-head-copy">
                    <strong>{ui.ledgerTitle}</strong>
                    <span>{ui.ledgerSub}</span>
                  </div>
                  <span className="ledger-khmer-stamp khmer" aria-hidden="true">
                    ភ្នំពេញ
                  </span>
                </div>

                <div className="ledger-stats-grid">
                  <div className="ledger-stat-tile">
                    <span className="ledger-label">{ui.ledgerDaysCompleted}</span>
                    <strong className="ledger-value">{daysCompleted}</strong>
                    <span className="ledger-sub-val">
                      {ui.ledgerCurrentDay}: {save.day}
                    </span>
                  </div>

                  <div className="ledger-stat-tile">
                    <span className="ledger-label">{ui.ledgerDishesServed}</span>
                    <strong className="ledger-value">{save.totalServed}</strong>
                    <span className="ledger-sub-val is-gold">
                      {ui.ledgerPerfects}: {save.perfectDishes} ({ui.ledgerAccuracy(sRankPct)})
                    </span>
                  </div>

                  <div className="ledger-stat-tile is-highlight">
                    <span className="ledger-label">{ui.ledgerBestProfit}</span>
                    <strong className="ledger-value">{save.bestDayProfit}¢</strong>
                    <span className="ledger-sub-val">
                      {ui.ledgerWallet}: {save.coins}¢
                    </span>
                  </div>

                  <div className="ledger-stat-tile">
                    <span className="ledger-label">{ui.ledgerBestStreak}</span>
                    <strong className="ledger-value">{save.bestStreak}×</strong>
                    <span className="ledger-sub-val">
                      {ui.ledgerFreshCutBatches}:{' '}
                      {(save.dishServes?.num_pang || 0) +
                        (save.dishServes?.num_pang_special || 0) +
                        (save.dishServes?.bai_sach_chrouk || 0) +
                        (save.dishServes?.num_banh_chok || 0) +
                        (save.dishServes?.mango_rice || 0)}
                    </span>
                  </div>

                  <div className="ledger-stat-tile">
                    <span className="ledger-label">{ui.ledgerUpgrades}</span>
                    <strong className="ledger-value">
                      {installedUpgradeLevels} / {totalUpgradeLevels}
                    </strong>
                    <div className="ledger-mini-bar" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.round(
                            (installedUpgradeLevels / Math.max(1, totalUpgradeLevels)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="ledger-stat-tile">
                    <span className="ledger-label">{ui.ledgerBadges}</span>
                    <strong className="ledger-value">
                      {earnedBadges} / {BADGES.length}
                    </strong>
                    <div className="ledger-mini-bar is-pandan" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.round((earnedBadges / Math.max(1, BADGES.length)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="ledger-stat-tile is-endless">
                    <span className="ledger-label">{ui.ledgerEndlessBest}</span>
                    <strong className="ledger-value">{save.bestEndlessCoins || 0}¢</strong>
                    <span className="ledger-sub-val">
                      {ui.ledgerEndlessStreak}: {save.bestEndlessStreak || 0}×
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ACHIEVEMENT BADGES (Zero Emojis)
          ===================================================================== */}
      {modal === 'badges' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.badgesTitle}>
          <div className="modal-sheet wide-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.badgesTitle}</h2>
                <span className="modal-sub">
                  {ui.badgesEarned(earnedBadges, BADGES.length)}
                </span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="badges-grid">
              {BADGES.map((b) => {
                const earned = Boolean(save.badges[b.id]);
                return (
                  <div key={b.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                    <div className="badge-art">
                      <BadgeIconSvg iconKey={b.iconKey} />
                    </div>
                    <div className="badge-meta">
                      <strong>{b.name}</strong>
                      <span>{b.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* =====================================================================
          PHNOM PENH DISTRICT MAP (5 Districts × 6 Levels = 30 Levels + Goals + Endless)
          ===================================================================== */}
      {modal === 'map' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.mapTitle}>
          <div className="modal-sheet wide-sheet map-modal-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.mapTitle}</h2>
                <span className="modal-sub">
                  {ui.mapProgressLabel(unlockedLevel, MAP_TOTAL_LEVELS, totalMapStars)} · {ui.mapSub}
                </span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="map-goals-strip" aria-label={ui.goalsTitle}>
              {getVisibleChefGoals(save, totalMapStars, 3).map((goal) => {
                const prog = getChefGoalProgress(goal, save, totalMapStars);
                return (
                  <div
                    key={goal.id}
                    className={`map-goal-card ${prog.claimed ? 'is-claimed' : prog.completed ? 'is-ready' : ''}`}
                  >
                    <div className="map-goal-copy">
                      <strong>{save.language === 'km' ? goal.titleKm : goal.titleEn}</strong>
                      <span>
                        {save.language === 'km' ? goal.descKm : goal.descEn} ({prog.current}/{goal.target})
                      </span>
                    </div>
                    {prog.claimed ? (
                      <span className="map-goal-done">
                        <Check size={13} strokeWidth={3} aria-hidden="true" />
                        <span>{ui.claimedLabel}</span>
                      </span>
                    ) : prog.completed && onClaimGoal ? (
                      <button
                        type="button"
                        className="btn-claim-goal"
                        onClick={() => onClaimGoal(goal.id)}
                      >
                        <Gift size={13} aria-hidden="true" />
                        <span>{ui.claimChestBtn(goal.rewardCoins)}</span>
                      </button>
                    ) : (
                      <span className="map-goal-reward">+{goal.rewardCoins}¢</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="map-district-tabs" role="tablist" aria-label="Phnom Penh districts">
              {DISTRICTS.map((dist) => {
                const isSelected = mapDistrict === dist.id;
                const distLevels = getLevelsInDistrict(dist.id);
                const distStars = distLevels.reduce<number>(
                  (sum, l) => sum + (levelStars[String(l.level)] || 0),
                  0
                );
                const distOpen = isDistrictUnlocked(dist, totalMapStars, unlockedLevel);
                return (
                  <button
                    key={dist.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`map-district-tab district-tab-${dist.id} ${isSelected ? 'active' : ''} ${
                      distOpen ? '' : 'locked'
                    }`}
                    onClick={() => {
                      setMapDistrict(dist.id);
                      if (distOpen) {
                        const openInDist = distLevels.filter((l) => l.level <= unlockedLevel);
                        const preferred =
                          openInDist.find((l) => l.level === save.day) ||
                          openInDist[openInDist.length - 1] ||
                          distLevels[0];
                        if (preferred) setSelectedMapLevel(preferred.level);
                      }
                    }}
                  >
                    <span className="map-tab-name">
                      {!distOpen && <Lock size={11} className="map-tab-lock" aria-hidden="true" />}
                      {save.language === 'km' ? dist.nameKm : dist.nameEn}
                    </span>
                    <span className="map-tab-meta">
                      {distOpen
                        ? `${dist.levelRange[0]}–${dist.levelRange[1]} · ${distStars}/18★`
                        : ui.districtStarsReq(dist.starsRequired)}
                    </span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeDist = DISTRICTS.find((d) => d.id === mapDistrict) || DISTRICTS[0];
              const activeDistOpen = isDistrictUnlocked(activeDist, totalMapStars, unlockedLevel);
              const levels = getLevelsInDistrict(activeDist.id);
              const clampedSelected =
                selectedMapLevel >= activeDist.levelRange[0] &&
                selectedMapLevel <= activeDist.levelRange[1] &&
                selectedMapLevel <= unlockedLevel
                  ? selectedMapLevel
                  : Math.min(
                      unlockedLevel,
                      Math.max(activeDist.levelRange[0], Math.min(activeDist.levelRange[1], save.day))
                    );
              const previewLevel = getLevelSpec(clampedSelected);
              const previewUnlocked = activeDistOpen && previewLevel.level <= unlockedLevel;
              const previewTargets = getDayStarTargets(previewLevel.level);
              const previewMonsoon = isMonsoonLevel(previewLevel.level);
              const claimedGoalsCount = CHEF_GOALS.filter((g) => Boolean(save.claimedGoals?.[g.id])).length;
              return (
                <div className={`map-district-panel district-panel-${activeDist.id}`}>
                  <div className="map-banner">
                    <div
                      className="map-banner-tint"
                      style={{ background: activeDist.tintGradient }}
                      aria-hidden="true"
                    />
                    <DistrictLandmark
                      districtId={activeDist.id}
                      className="in-map-banner"
                      aspect="xMaxYMax meet"
                    />
                    <div className="map-banner-copy">
                      <span className="map-banner-khmer khmer">{activeDist.khmerSign}</span>
                      <strong>{save.language === 'km' ? activeDist.nameKm : activeDist.nameEn}</strong>
                      <span>
                        {activeDistOpen
                          ? `${save.language === 'km' ? activeDist.subtitleKm : activeDist.subtitleEn} · ${ui.mapGoalsProgress(claimedGoalsCount, CHEF_GOALS.length)}`
                          : ui.districtStarsReq(activeDist.starsRequired)}
                      </span>
                    </div>
                  </div>

                  <div className="map-levels-grid">
                    {levels.map((lvl) => {
                      const isUnlocked = activeDistOpen && lvl.level <= unlockedLevel;
                      const earned = levelStars[String(lvl.level)] || 0;
                      const isCurrent = lvl.level === save.day;
                      const isSelectedLvl = isUnlocked && lvl.level === clampedSelected;
                      return (
                        <button
                          key={lvl.level}
                          type="button"
                          disabled={!isUnlocked}
                          aria-pressed={isSelectedLvl}
                          className={`map-level-card ${isUnlocked ? 'open' : 'locked'} ${
                            isCurrent ? 'current' : ''
                          } ${isSelectedLvl ? 'is-selected' : ''} ${lvl.isFestival ? 'is-festival' : ''}`}
                          onClick={() => {
                            if (!isUnlocked) return;
                            setSelectedMapLevel(lvl.level);
                          }}
                          title={
                            isUnlocked
                              ? save.language === 'km'
                                ? lvl.goalKm
                                : lvl.goalEn
                              : ui.mapLockedHint
                          }
                        >
                          <div className="map-level-top">
                            <span className="map-level-num">
                              L{lvl.level}
                              {lvl.isFestival && (
                                <span className="map-festival-tag">{ui.festivalFinaleTag}</span>
                              )}
                            </span>
                            {isUnlocked ? (
                              <span className="map-level-stars" aria-label={`${earned} of 3 stars`}>
                                {[1, 2, 3].map((n) => (
                                  <Star
                                    key={n}
                                    size={12}
                                    fill={n <= earned ? '#F2B134' : 'none'}
                                    className={n <= earned ? 'star-lit' : 'star-dim'}
                                    aria-hidden="true"
                                  />
                                ))}
                              </span>
                            ) : (
                              <Lock size={14} className="map-lock-icon" aria-hidden="true" />
                            )}
                          </div>
                          <div className="map-level-art" aria-hidden="true">
                            <PaintedDishPreview dishId={lvl.featuredDish} size={34} />
                          </div>
                          <div className="map-level-copy">
                            <strong>{save.language === 'km' ? lvl.titleKm : lvl.titleEn}</strong>
                            <span>{save.language === 'km' ? lvl.goalKm : lvl.goalEn}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Pre-Level Shift Preview Bar */}
                  <div className="map-level-preview">
                    <div className="map-preview-left">
                      <div className="map-preview-art" aria-hidden="true">
                        <PaintedDishPreview dishId={previewLevel.featuredDish} size={40} />
                      </div>
                      <div className="map-preview-copy">
                        <div className="map-preview-head">
                          <strong>
                            L{previewLevel.level} ·{' '}
                            {save.language === 'km' ? previewLevel.titleKm : previewLevel.titleEn}
                          </strong>
                          {previewMonsoon && (
                            <span className="map-preview-pill is-monsoon">
                              {ui.monsoonPillShort}
                            </span>
                          )}
                          {previewLevel.isFestival && (
                            <span className="map-preview-pill is-festival">
                              {ui.festivalFinaleTag}
                            </span>
                          )}
                        </div>
                        <div className="map-preview-stars">
                          <span>1★ {previewTargets.oneStarCoins}¢</span>
                          <span>2★ {previewTargets.twoStarCoins}¢</span>
                          <span>3★ {previewTargets.threeStarCoins}¢</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-map-cook"
                      disabled={!previewUnlocked || !onSelectLevel}
                      onClick={() => {
                        if (previewUnlocked && onSelectLevel) {
                          onSelectLevel(previewLevel.level);
                        }
                      }}
                    >
                      <Play size={16} fill="currentColor" aria-hidden="true" />
                      <span>{ui.mapCookBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="map-endless-bar">
              <div className="map-endless-info">
                <Moon size={16} aria-hidden="true" />
                <div>
                  <strong>{ui.endlessTitle}</strong>
                  <span>
                    {isEndlessUnlocked(save)
                      ? `${ui.ledgerEndlessBest}: ${save.bestEndlessCoins || 0}¢ · ${ui.ledgerEndlessStreak}: ${save.bestEndlessStreak || 0}×`
                      : ui.endlessLockedHint}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn-endless-launch"
                disabled={!isEndlessUnlocked(save) || !onStartEndless}
                onClick={() => onStartEndless?.()}
              >
                {isEndlessUnlocked(save) ? <Play size={14} fill="currentColor" aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
                <span>{ui.endlessBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          START NEW CART MODAL (Pick Slot 1–3, Name, Mode)
          ===================================================================== */}
      {modal === 'newgame' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.newGameTitle}>
          <div className="modal-sheet newgame-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.newGameTitle}</h2>
                <span className="modal-sub">{ui.newGameSub}</span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="modal-scroll-body newgame-body">
              <div className="newgame-field">
                <span className="newgame-label">{ui.pickSlotLabel}</span>
                <div className="newgame-slot-picker">
                  {([1, 2, 3] as SaveSlotId[]).map((sid) => {
                    const rec = saveStore.slots[String(sid) as '1' | '2' | '3'];
                    const selected = newGameSlot === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        className={`newgame-slot-pill ${selected ? 'selected' : ''} ${rec ? 'occupied' : 'empty'}`}
                        onClick={() => setNewGameSlot(sid)}
                      >
                        <strong>{ui.slotLabel(sid)}</strong>
                        <span>
                          {rec
                            ? `${rec.name} · L${rec.data.day} · ${rec.data.coins}¢`
                            : ui.emptySlotTag}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {saveStore.slots[String(newGameSlot) as '1' | '2' | '3'] && (
                  <div className="overwrite-warn-banner" role="alert">
                    <AlertTriangle size={15} aria-hidden="true" />
                    <span>
                      {ui.overwriteWarn(saveStore.slots[String(newGameSlot) as '1' | '2' | '3']!.name)}
                    </span>
                  </div>
                )}
              </div>

              <label className="newgame-field">
                <span className="newgame-label">{ui.cartNameLabel}</span>
                <input
                  type="text"
                  className="newgame-input"
                  maxLength={22}
                  value={newGameName}
                  placeholder={ui.cartNamePlaceholder}
                  onChange={(e) => setNewGameName(e.target.value)}
                />
              </label>

              <div className="newgame-field">
                <span className="newgame-label">{ui.servicePace}</span>
                <div className="inline-mode-pills newgame-mode-pills">
                  <button
                    type="button"
                    className={newGameMode === 'chef' ? 'active' : ''}
                    onClick={() => setNewGameMode('chef')}
                  >
                    <ChefHat size={15} aria-hidden="true" />
                    <span>{ui.modeChef}</span>
                  </button>
                  <button
                    type="button"
                    className={newGameMode === 'cozy' ? 'active' : ''}
                    onClick={() => setNewGameMode('cozy')}
                  >
                    <Heart size={15} aria-hidden="true" />
                    <span>{ui.modeCozy}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`btn-accent-full ${
                  saveStore.slots[String(newGameSlot) as '1' | '2' | '3'] ? 'is-overwrite' : ''
                }`}
                onClick={() => onCreateNewGame(newGameSlot, newGameName, newGameMode)}
              >
                <Play size={18} fill="currentColor" aria-hidden="true" />
                <span>
                  {saveStore.slots[String(newGameSlot) as '1' | '2' | '3']
                    ? ui.overwriteStartBtn
                    : ui.startNewCartBtn}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          3-SLOT SAVE & LOAD MANAGER (with Rename, Delete Confirm & Backup Codes)
          ===================================================================== */}
      {modal === 'saves' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.savesTitle}>
          <div className="modal-sheet wide-sheet saves-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.savesTitle}</h2>
                <span className="modal-sub">{ui.savesSub}</span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="modal-scroll-body saves-body">
              <div className="save-slots-grid">
                {([1, 2, 3] as SaveSlotId[]).map((sid) => {
                  const rec = saveStore.slots[String(sid) as '1' | '2' | '3'];
                  if (!rec) {
                    return (
                      <div key={sid} className="save-slot-card is-empty">
                        <div className="slot-head-row">
                          <span className="slot-index-pill">{ui.slotLabel(sid)}</span>
                          <span className="slot-empty-tag">{ui.emptySlotTag}</span>
                        </div>
                        <button
                          type="button"
                          className="btn-slot-empty-new"
                          onClick={() => openNewGameForSlot(sid)}
                        >
                          <Plus size={18} aria-hidden="true" />
                          <span>{ui.emptySlotCta}</span>
                        </button>
                      </div>
                    );
                  }

                  const dist = getDistrictForLevel(rec.data.day);
                  const stars = getSlotTotalStars(rec.data);
                  const isActive = activeSlotId === sid;
                  const isRenaming = renamingSlot === sid;
                  const isConfirmDel = confirmDeleteSlot === sid;

                  return (
                    <div
                      key={sid}
                      className={`save-slot-card is-occupied ${isActive ? 'is-active' : ''}`}
                    >
                      <div className="slot-head-row">
                        <span className="slot-index-pill">
                          {ui.slotLabel(sid)}
                          {isActive && <span className="slot-active-badge">{ui.activeSlotBadge}</span>}
                        </span>
                        <span className={`slot-mode-pill mode-${rec.data.mode}`}>
                          {rec.data.mode === 'cozy' ? ui.modeCozy : ui.modeChef}
                        </span>
                      </div>

                      {isRenaming ? (
                        <div className="slot-rename-row">
                          <input
                            type="text"
                            className="slot-rename-input"
                            maxLength={22}
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label={ui.cartNameLabel}
                          />
                          <button
                            type="button"
                            className="btn-slot-sm is-save"
                            onClick={() => {
                              onRenameSlot(sid, renameDraft);
                              setRenamingSlot(null);
                            }}
                          >
                            {ui.saveNameBtn}
                          </button>
                          <button
                            type="button"
                            className="btn-slot-sm"
                            onClick={() => setRenamingSlot(null)}
                          >
                            {ui.cancelBtn}
                          </button>
                        </div>
                      ) : (
                        <div className="slot-cart-name">{rec.name}</div>
                      )}

                      <div className="slot-meta-grid">
                        <span>
                          {save.language === 'km' ? dist.nameKm : dist.nameEn} · L{rec.data.day}
                        </span>
                        <span>
                          <Star size={12} fill="#F2B134" stroke="#92400e" aria-hidden="true" />{' '}
                          {stars}★
                        </span>
                        <span>
                          <Coins size={12} aria-hidden="true" /> {rec.data.coins}¢
                        </span>
                        <span className="slot-saved-ts">
                          {ui.lastSavedLabel}: {formatSaveTimestamp(rec.savedAt, save.language)}
                        </span>
                      </div>

                      {!isConfirmDel ? (
                        <div className="slot-actions-row">
                          <button
                            type="button"
                            className="btn-slot-play"
                            onClick={() => onLoadSlot(sid)}
                          >
                            <Play size={14} fill="currentColor" aria-hidden="true" />
                            <span>{ui.loadPlayBtn}</span>
                          </button>
                          <button
                            type="button"
                            className="btn-slot-sm"
                            onClick={() => {
                              setRenamingSlot(sid);
                              setRenameDraft(rec.name);
                              setConfirmDeleteSlot(null);
                            }}
                            aria-label={`${ui.renameBtn} ${rec.name}`}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>{ui.renameBtn}</span>
                          </button>
                          <button
                            type="button"
                            className="btn-slot-sm is-danger"
                            onClick={() => {
                              setConfirmDeleteSlot(sid);
                              setRenamingSlot(null);
                            }}
                            aria-label={`${ui.deleteBtn} ${rec.name}`}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>{ui.deleteBtn}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="slot-actions-row is-confirming">
                          <button
                            type="button"
                            className="btn-slot-sm is-danger-solid"
                            onClick={() => {
                              onDeleteSlot(sid);
                              setConfirmDeleteSlot(null);
                            }}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>{ui.confirmDeleteBtn}</span>
                          </button>
                          <button
                            type="button"
                            className="btn-slot-sm"
                            onClick={() => setConfirmDeleteSlot(null)}
                          >
                            {ui.cancelBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="save-backup-panel">
                <div className="backup-head">
                  <strong>{ui.backupTitle}</strong>
                  {activeSlotRecord && (
                    <button
                      type="button"
                      className="btn-slot-sm is-gold"
                      onClick={() => {
                        const code = encodeSaveCode(activeSlotRecord);
                        setExportedCode(code);
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                          navigator.clipboard
                            .writeText(code)
                            .then(() => {
                              onShowToast(ui.copyCodeSuccess);
                              setImportFeedback({ ok: true, msg: ui.copyCodeSuccess });
                            })
                            .catch(() => {
                              setImportFeedback({ ok: true, msg: ui.copyCodeFallback });
                            });
                        } else {
                          setImportFeedback({ ok: true, msg: ui.copyCodeFallback });
                        }
                      }}
                    >
                      <Copy size={13} aria-hidden="true" />
                      <span>{ui.copyCodeBtn}</span>
                    </button>
                  )}
                </div>

                {exportedCode && (
                  <textarea
                    readOnly
                    className="backup-code-box is-export"
                    rows={2}
                    value={exportedCode}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-label="Exported save code"
                  />
                )}

                <div className="backup-import-row">
                  <textarea
                    className="backup-code-box"
                    rows={2}
                    value={importText}
                    placeholder={ui.importPlaceholder}
                    onChange={(e) => {
                      setImportText(e.target.value);
                      if (importFeedback) setImportFeedback(null);
                    }}
                    aria-label={ui.importPlaceholder}
                  />
                  <div className="backup-import-controls">
                    <label className="backup-slot-select-wrap">
                      <span>{ui.importTargetLabel}</span>
                      <select
                        value={importTarget}
                        onChange={(e) => setImportTarget(Number(e.target.value) as SaveSlotId)}
                        className="backup-slot-select"
                      >
                        <option value={1}>{ui.slotLabel(1)}</option>
                        <option value={2}>{ui.slotLabel(2)}</option>
                        <option value={3}>{ui.slotLabel(3)}</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="btn-slot-sm is-gold"
                      onClick={() => {
                        const res = onImportSaveCode(importTarget, importText);
                        if (res.ok) {
                          setImportText('');
                          setImportFeedback({ ok: true, msg: ui.importSuccess(importTarget) });
                        } else {
                          setImportFeedback({ ok: false, msg: res.error || 'Invalid save code.' });
                        }
                      }}
                    >
                      <Upload size={13} aria-hidden="true" />
                      <span>{ui.importBtn}</span>
                    </button>
                  </div>
                </div>

                {importFeedback && (
                  <div
                    className={`backup-feedback ${importFeedback.ok ? 'is-ok' : 'is-err'}`}
                    role="status"
                  >
                    {importFeedback.msg}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          UNIFIED DEDICATED SETTINGS MODAL (Accessible from Title & Pause)
          ===================================================================== */}
      {modal === 'settings' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.settingsTitle}>
          <div className="modal-sheet settings-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.settingsTitle}</h2>
                <span className="modal-sub">{ui.settingsSub}</span>
              </div>
              <button type="button" className="modal-close" onClick={onCloseModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="modal-scroll-body settings-sections">
              {/* Section 1: Audio */}
              <section className="settings-section-block" aria-label={ui.sectionAudio}>
                <h3 className="settings-section-title">{ui.sectionAudio}</h3>
                <div className="settings-list">
                  <div className="setting-row">
                    <div className="setting-info">
                      <Music size={17} aria-hidden="true" />
                      <div className="setting-label-stack">
                        <span>{ui.musicLabel}</span>
                        <small className="setting-track-sub">
                          {activeTrack === 'morning'
                            ? ui.trackMorning
                            : activeTrack === 'golden'
                            ? ui.trackGolden
                            : ui.trackNight}
                        </small>
                      </div>
                    </div>
                    <div className="volume-controls">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={save.muted ? 0 : save.musicVolume}
                        onChange={(e) => onMusicVolumeChange(parseFloat(e.target.value))}
                        aria-label={ui.musicLabel}
                      />
                      <span className="volume-pct" aria-hidden="true">
                        {save.muted ? '0%' : `${Math.round(save.musicVolume * 100)}%`}
                      </span>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      {save.muted ? (
                        <VolumeX size={17} aria-hidden="true" />
                      ) : (
                        <Volume2 size={17} aria-hidden="true" />
                      )}
                      <span>{ui.kitchenSound}</span>
                    </div>
                    <div className="volume-controls">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={save.muted ? 0 : save.volume}
                        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                        aria-label={ui.kitchenSound}
                      />
                      <span className="volume-pct" aria-hidden="true">
                        {save.muted ? '0%' : `${Math.round(save.volume * 100)}%`}
                      </span>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <Wind size={17} aria-hidden="true" />
                      <span>{ui.streetAmbience}</span>
                    </div>
                    <div className="volume-controls">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={save.muted ? 0 : save.ambienceVolume}
                        onChange={(e) => onAmbienceVolumeChange(parseFloat(e.target.value))}
                        aria-label={ui.streetAmbience}
                      />
                      <span className="volume-pct" aria-hidden="true">
                        {save.muted ? '0%' : `${Math.round(save.ambienceVolume * 100)}%`}
                      </span>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      {save.muted ? (
                        <VolumeX size={17} aria-hidden="true" />
                      ) : (
                        <Volume2 size={17} aria-hidden="true" />
                      )}
                      <span>{ui.masterMuteLabel}</span>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${save.muted ? 'on' : ''}`}
                      onClick={onToggleMute}
                      aria-pressed={save.muted}
                    >
                      <span className="toggle-knob" />
                      <span className="toggle-text">{save.muted ? ui.onLabel : ui.offLabel}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Section 2: Gameplay & Display */}
              <section className="settings-section-block" aria-label={ui.sectionGameplay}>
                <h3 className="settings-section-title">{ui.sectionGameplay}</h3>
                <div className="settings-list">
                  <div className="setting-row">
                    <div className="setting-info">
                      <Globe size={17} aria-hidden="true" />
                      <span>{ui.languageSetting}</span>
                    </div>
                    <div className="inline-mode-pills">
                      <button
                        type="button"
                        className={save.language === 'en' ? 'active' : ''}
                        onClick={() => onSetLanguage('en')}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        className={`khmer ${save.language === 'km' ? 'active' : ''}`}
                        onClick={() => onSetLanguage('km')}
                      >
                        ខ្មែរ
                      </button>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <ChefHat size={17} aria-hidden="true" />
                      <span>{ui.servicePace}</span>
                    </div>
                    <div className="inline-mode-pills">
                      <button
                        type="button"
                        className={save.mode === 'chef' ? 'active' : ''}
                        onClick={() => onSetMode('chef')}
                      >
                        {ui.modeChef}
                      </button>
                      <button
                        type="button"
                        className={save.mode === 'cozy' ? 'active' : ''}
                        onClick={() => onSetMode('cozy')}
                      >
                        {ui.modeCozy}
                      </button>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <Lightbulb size={17} aria-hidden="true" />
                      <span>{ui.showHintBtnLabel}</span>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${save.hintsEnabled ? 'on' : ''}`}
                      onClick={onToggleHints}
                      aria-pressed={save.hintsEnabled}
                    >
                      <span className="toggle-knob" />
                      <span className="toggle-text">{save.hintsEnabled ? ui.onLabel : ui.offLabel}</span>
                    </button>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <Sparkles size={17} aria-hidden="true" />
                      <div className="setting-label-stack">
                        <span>{ui.reducedMotionLabel}</span>
                        <small className="setting-track-sub">{ui.reducedMotionHint}</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${save.reducedMotion ? 'on' : ''}`}
                      onClick={onToggleReducedMotion}
                      aria-pressed={Boolean(save.reducedMotion)}
                    >
                      <span className="toggle-knob" />
                      <span className="toggle-text">{save.reducedMotion ? ui.onLabel : ui.offLabel}</span>
                    </button>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <Scan size={17} aria-hidden="true" />
                      <span>{ui.hotspotDebug}</span>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${debugHotspots ? 'on' : ''}`}
                      onClick={onToggleDebugHotspots}
                      aria-pressed={debugHotspots}
                    >
                      <span className="toggle-knob" />
                      <span className="toggle-text">{debugHotspots ? ui.onLabel : ui.offLabel}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Section 3: Saves & Help */}
              <section className="settings-section-block" aria-label={ui.sectionSavesHelp}>
                <h3 className="settings-section-title">{ui.sectionSavesHelp}</h3>
                <div className="settings-quick-links">
                  <button
                    type="button"
                    className="btn-settings-link"
                    onClick={() => onOpenModal('saves')}
                  >
                    <FolderOpen size={16} aria-hidden="true" />
                    <span>{ui.manageSavesBtn}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-settings-link"
                    onClick={() => onOpenModal('howto')}
                  >
                    <HelpCircle size={16} aria-hidden="true" />
                    <span>{ui.howToPlay}</span>
                  </button>
                  {onReplayTutorial && (
                    <button
                      type="button"
                      className="btn-settings-link"
                      onClick={onReplayTutorial}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      <span>{ui.tutorialReplay}</span>
                    </button>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
