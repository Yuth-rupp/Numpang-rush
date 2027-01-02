import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChefHat,
  Coins,
  Copy,
  Flame,
  Globe,
  HandPlatter,
  Heart,
  HelpCircle,
  Lightbulb,
  Music,
  Play,
  RotateCcw,
  Scan,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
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
  getFriendshipLevel,
  getOrdersForDay,
  getUnlockedDishes,
} from '../data/culinaryCatalog';
import { getUi } from '../data/i18n';
import type {
  DayShiftStats,
  DishId,
  GameMode,
  LanguageCode,
  ModalType,
  SaveData,
  ScreenMode,
} from '../types/game';
import { CustomerPortrait } from './CustomerPortrait';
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
  debugHotspots: boolean;
  onToggleDebugHotspots: () => void;
  onBuyUpgrade: (id: string) => void;
  onResetSave: () => void;
  onReplayTutorial?: () => void;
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
  debugHotspots,
  onToggleDebugHotspots,
  onBuyUpgrade,
  onResetSave,
  onReplayTutorial,
  onShowToast,
}: ModalsProps): React.ReactElement | null {
  const [codexTab, setCodexTab] = useState<'recipes' | 'regulars' | 'stats'>('recipes');
  const [confirmReset, setConfirmReset] = useState(false);

  const ui = getUi(save.language);
  const unlockedDishes = getUnlockedDishes(save.day, save.mode);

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
      `Orders: ${shiftStats.servedCount}/${shiftStats.ordersTarget} | Items Sold: ${shiftStats.itemsSoldTotal} | S-Rank: ${shiftStats.perfectCount}`,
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

          <div className="title-content">
            <div className="title-logo-block">
              <div className="title-khmer khmer">រទេះនំប៉័ងភ្នំពេញ</div>
              <h1 className="title-wordmark">Num Pang Rush</h1>
              <div className="title-progress-strip">
                <span>{ui.dayLabel(save.day)}</span>
                {activeShift && (
                  <>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>
                      {ui.servedLabel(activeShift.servedToday, activeShiftTarget)}
                    </span>
                  </>
                )}
                <span className="meta-sep" aria-hidden="true">·</span>
                <span>{save.coins}¢</span>
                {!activeShift && save.totalServed > 0 && (
                  <>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>{save.totalServed} {save.language === 'km' ? 'បានបម្រើ' : 'served'}</span>
                  </>
                )}
              </div>
            </div>

            <div className="title-cta-stack">
              <button type="button" className="btn-start-cooking" onClick={onStartDay}>
                <Play size={22} fill="currentColor" aria-hidden="true" />
                <span>
                  {activeShift
                    ? ui.continueShift
                    : save.day === 1 && save.totalServed === 0
                    ? ui.startCooking
                    : ui.startDay(save.day)}
                </span>
              </button>

              <div className="title-toggles-row">
                <div className="title-mode-toggle" role="group" aria-label={ui.servicePace}>
                  <button
                    type="button"
                    className={save.mode === 'chef' ? 'active' : ''}
                    onClick={() => onSetMode('chef')}
                  >
                    <ChefHat size={15} aria-hidden="true" />
                    <span>{ui.modeChef}</span>
                  </button>
                  <button
                    type="button"
                    className={save.mode === 'cozy' ? 'active' : ''}
                    onClick={() => onSetMode('cozy')}
                  >
                    <Heart size={15} aria-hidden="true" />
                    <span>{ui.modeCozy}</span>
                  </button>
                </div>

                <div className="title-lang-toggle" role="group" aria-label="Language switch">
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
              <button type="button" className="title-link" onClick={() => onOpenModal('recipes')}>
                <BookOpen size={16} aria-hidden="true" />
                <span>{ui.codex}</span>
              </button>
              <button type="button" className="title-link" onClick={() => onOpenModal('shop')}>
                <ShoppingCart size={16} aria-hidden="true" />
                <span>{ui.shop}</span>
              </button>
              <button type="button" className="title-link" onClick={() => onOpenModal('badges')}>
                <Award size={16} aria-hidden="true" />
                <span>
                  {ui.badges} ({earnedBadges}/{BADGES.length})
                </span>
              </button>
              <button type="button" className="title-link" onClick={onToggleMute}>
                {save.muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                <span>{save.muted ? ui.soundMuted : ui.soundOn}</span>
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
          PAUSE & SETTINGS MODAL
          ===================================================================== */}
      {screen === 'paused' && !modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.kitchenPaused}>
          <div className="modal-sheet pause-sheet">
            <div className="modal-head">
              <div>
                <h2>{ui.kitchenPaused}</h2>
                <span className="modal-sub">{ui.pauseSub(save.day)}</span>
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
            </div>

            <div className="modal-scroll-body">
            <div className="pause-nav-grid">
              <button type="button" className="pause-tile" onClick={() => onOpenModal('recipes')}>
                <BookOpen size={20} aria-hidden="true" />
                <span>{ui.recipeCodex}</span>
              </button>
              <button type="button" className="pause-tile" onClick={() => onOpenModal('shop')}>
                <ShoppingCart size={20} aria-hidden="true" />
                <span>{ui.cartShop}</span>
              </button>
              <button type="button" className="pause-tile" onClick={() => onOpenModal('badges')}>
                <Award size={20} aria-hidden="true" />
                <span>
                  {ui.badges} ({earnedBadges}/{BADGES.length})
                </span>
              </button>
            </div>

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
                  <Lightbulb size={17} aria-hidden="true" />
                  <span>{ui.nextStepHints}</span>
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
                  {save.muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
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
                  <button type="button" className="btn-ghost-sm" onClick={onToggleMute}>
                    {save.muted ? ui.unmuteBtn : ui.muteBtn}
                  </button>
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
                  {ui.titleScreenBtn}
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
                <strong>NUM PANG RUSH</strong>
                <span>{ui.shiftReceiptTitle(shiftStats.completedDay)}</span>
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
                    className={n <= shiftStats.stars ? 'star-lit' : 'star-dim'}
                    fill={n <= shiftStats.stars ? '#F2B134' : 'none'}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="receipt-headline">{shiftStats.headline}</div>

              <div className="receipt-scroll-body">
              <div className="receipt-lines">
                <div className="r-line">
                  <span>{ui.dailyGoalRow}</span>
                  <strong className="r-goal-val">
                    {shiftStats.servedCount}/{shiftStats.ordersTarget}
                    {shiftStats.servedCount >= shiftStats.ordersTarget && (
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
                <div className="r-divider" />
                <div className="r-line total">
                  <span>{ui.netProfitRow}</span>
                  <strong>
                    {shiftStats.netProfit}¢ {shiftStats.isNewBest ? `· ${ui.newBestTag}` : ''}
                  </strong>
                </div>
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

              {shiftStats.unlockNote && (
                <div className="receipt-unlock">
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{shiftStats.unlockNote}</span>
                </div>
              )}
              </div>

              <div className="receipt-actions">
                <button type="button" className="btn-next-day" onClick={onStartDay}>
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                  <span>{ui.startDay(shiftStats.completedDay + 1)}</span>
                </button>
                <div className="receipt-sub-btns">
                  <button type="button" className="btn-receipt-sec" onClick={() => onOpenModal('shop')}>
                    <ShoppingCart size={15} aria-hidden="true" />
                    <span>{ui.cartShop} ({save.coins}¢)</span>
                  </button>
                  <button type="button" className="btn-receipt-sec" onClick={copyReceipt}>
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

            <div className="shop-objects-grid">
              {UPGRADES.map((up) => {
                const lvl = save.upgrades[up.id] || 0;
                const maxLvl = up.costs.length;
                const isMax = lvl >= maxLvl;
                const cost = isMax ? 0 : up.costs[lvl];
                const canAfford = !isMax && save.coins >= cost;
                const desc = isMax ? up.descs[maxLvl - 1] : up.descs[lvl];

                return (
                  <div key={up.id} className={`shop-object-card ${isMax ? 'maxed' : ''}`}>
                    <div className="shop-object-art">
                      <UpgradeObjectSvg id={up.id} />
                    </div>
                    <div className="shop-object-body">
                      <div className="shop-object-top">
                        <strong>{up.name}</strong>
                        <div className="lvl-pips" aria-label={`Level ${lvl} of ${maxLvl}`}>
                          {Array.from({ length: maxLvl }).map((_, idx) => (
                            <span key={idx} className={idx < lvl ? 'lit' : ''} />
                          ))}
                        </div>
                      </div>
                      <p>{desc}</p>
                      <button
                        type="button"
                        className={`btn-buy-obj ${isMax ? 'owned' : canAfford ? 'afford' : ''}`}
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyUpgrade(up.id)}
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
                  {ui.recipesTab(unlockedDishes.length)}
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
                          {unlocked ? `${spec.basePrice}¢` : ui.dayLabel(spec.unlockDay)}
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
                      {ui.ledgerFreshCutBatches}: {save.choppedBatches}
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
    </>
  );
}
