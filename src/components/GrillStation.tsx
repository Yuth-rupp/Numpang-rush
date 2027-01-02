import React from 'react';
import { Trash2, Wind } from 'lucide-react';
import {
  getGrillSlotCount,
  getSearWindow,
  getWarmingRackCapacity,
  hasHeatLamp,
  hasToastRack,
  type UnlockedCounterFeatures,
} from '../data/culinaryCatalog';
import { FOOD_ART } from '../data/foodArtAssets';
import { getUi } from '../data/i18n';
import type {
  ActiveCustomer,
  DragPayload,
  GameMode,
  GrillItemType,
  GrillSlotItem,
  LanguageCode,
  RestingItem,
} from '../types/game';
import { PaintedGrillItem, PaintedRestingChip } from './PaintedFoodArt';

interface GrillStationProps {
  day: number;
  mode: GameMode;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  unlocked: UnlockedCounterFeatures;
  grillItems: GrillSlotItem[];
  restingItems: RestingItem[];
  stokedRemainingMs: number;
  sizzleBurstAt?: number;
  guideTargetId: string | null;
  debugHotspots: boolean;
  onAddRawToGrill: (type: GrillItemType) => void;
  onGlazePork: () => void;
  onStokeCoals: () => void;
  onGrillSlotClick: (item: GrillSlotItem) => void;
  onTrashGrillItem: (uid: number) => void;
  onRestingItemClick: (item: RestingItem) => void;
  onTrashRestingItem: (uid: number) => void;
  onStartDrag: (payload: DragPayload, e: React.PointerEvent) => void;
}

export function GrillStation({
  mode,
  language,
  upgrades,
  unlocked,
  grillItems,
  restingItems,
  stokedRemainingMs,
  sizzleBurstAt = 0,
  guideTargetId,
  debugHotspots,
  onAddRawToGrill,
  onGlazePork,
  onStokeCoals,
  onGrillSlotClick,
  onTrashGrillItem,
  onRestingItemClick,
  onTrashRestingItem,
  onStartDrag,
}: GrillStationProps): React.ReactElement {
  const ui = getUi(language);
  const grateCount = getGrillSlotCount(upgrades);
  const charcoalLevel = upgrades.charcoal_grade || 0;
  const searWindow = getSearWindow(upgrades);
  const isStoked = stokedRemainingMs > 0;
  const showSkillet = unlocked.hasEggSkillet;
  const showGlaze = mode !== 'cozy';
  const hasGuide = Boolean(guideTargetId);
  const isSizzling =
    grillItems.length > 0 ||
    isStoked ||
    (sizzleBurstAt > 0 && performance.now() - sizzleBurstAt < 750);

  const grateIndices = Array.from({ length: grateCount }, (_, i) => i);
  const skilletItem = grillItems.find((g) => g.slotIndex === 3);
  const toastRackOwned = hasToastRack(upgrades);
  const toastRackItem = grillItems.find((g) => g.slotIndex === 4);
  const heatLampOwned = hasHeatLamp(upgrades);
  const rackCap = getWarmingRackCapacity(upgrades);
  const hasUnglazedPork = grillItems.some((g) => g.type === 'pork' && !g.glazed);

  const renderGrillSlot = (
    slotIdx: number,
    item: GrillSlotItem | undefined,
    isSkillet = false
  ) => {
    const isGuided = guideTargetId === `obj-grill-slot-${slotIdx}`;
    const ringRadius = 38;
    const ringCirc = 2 * Math.PI * ringRadius;

    if (!item) {
      return (
        <button
          key={slotIdx}
          type="button"
          id={`obj-grill-slot-${slotIdx}`}
          data-debug-label={isSkillet ? 'skillet-slot' : `grate-${slotIdx}`}
          className={`wb-grate-slot empty ${isSkillet ? 'is-skillet' : ''} ${
            slotIdx === 4 ? 'is-toast-rack' : ''
          } ${isGuided ? 'rim-guide' : ''}`}
          onClick={() => onAddRawToGrill(isSkillet ? 'egg' : slotIdx === 4 ? 'baguette' : 'pork')}
          aria-label={
            isSkillet
              ? 'Fry crispy skillet egg'
              : slotIdx === 4
              ? ui.toastRackLabel
              : 'Place pork on charcoal grate'
          }
        >
          <span className="wb-slot-hint" aria-hidden="true">
            {isSkillet ? ui.eggLabel : slotIdx === 4 ? ui.breadLabel : ui.porkLabel}
          </span>
        </button>
      );
    }

    const activeProg = item.side === 1 ? item.side1Progress : item.side2Progress;
    const goldenMid = Math.round((searWindow[0] + searWindow[1]) * 0.5);
    const fillFrac = Math.min(1, activeProg / Math.max(1, goldenMid));
    const strokeOffset = ringCirc * (1 - fillFrac);

    const isBurned = Boolean(item.burnt);
    const isBurnWarn = !isBurned && Boolean(item.burnWarned);
    const isGolden =
      !isBurned &&
      !isBurnWarn &&
      activeProg >= searWindow[0] &&
      (item.type !== 'pork' || item.side === 2);

    const ringStroke = isBurned ? '#4b5563' : isBurnWarn ? '#ef4444' : isGolden ? '#2E9E6B' : '#F2B134';
    const badgeLabel = isBurned
      ? ui.burntTossBadge
      : isBurnWarn
      ? ui.burnWarnBadge
      : isGolden
      ? language === 'km'
        ? 'រួច!'
        : 'READY'
      : item.type === 'pork'
      ? `S${item.side}`
      : language === 'km'
      ? 'ក្តៅ'
      : 'HOT';

    const visualProg = isBurned
      ? 136
      : item.type === 'pork'
      ? Math.max(item.side1Progress * 0.65, activeProg)
      : activeProg;

    return (
      <button
        key={slotIdx}
        type="button"
        id={`obj-grill-slot-${slotIdx}`}
        data-debug-label={`grate-active-${slotIdx}`}
        className={`wb-grate-slot active ${isSkillet ? 'is-skillet' : ''} ${
          isGolden ? 'in-sweet-spot' : ''
        } ${isBurnWarn ? 'danger-heat' : ''} ${isBurned ? 'is-burnt' : ''} ${
          isGuided ? 'rim-guide' : ''
        }`}
        onClick={() => onGrillSlotClick(item)}
        onPointerDown={(e) => {
          if (!isBurned && (item.type !== 'pork' || item.side === 2)) {
            onStartDrag(
              {
                kind: 'grill',
                uid: item.uid,
                label:
                  item.type === 'pork'
                    ? 'Grilled Pork'
                    : item.type === 'baguette'
                    ? 'Toasted Bread'
                    : 'Crispy Egg',
              },
              e
            );
          }
        }}
        aria-label={`${item.type} on grill, ${badgeLabel}`}
      >
        <svg className="wb-sear-ring" viewBox="0 0 88 88" aria-hidden="true">
          <circle className="sear-ring-bg" cx="44" cy="44" r={ringRadius} />
          <circle
            className="sear-ring-fill"
            cx="44"
            cy="44"
            r={ringRadius}
            stroke={ringStroke}
            strokeDasharray={ringCirc}
            strokeDashoffset={strokeOffset}
          />
        </svg>

        <div
          className={`wb-grate-food ${
            item.flipAnimAt && performance.now() - item.flipAnimAt < 320 ? 'flip-anim' : ''
          }`}
        >
          <PaintedGrillItem type={item.type} progress={visualProg} glazed={item.glazed} />
        </div>

        <div className={`grill-smoke-plume ${isBurnWarn || isBurned ? 'is-heavy-smoke' : ''}`} aria-hidden="true">
          <span />
          <span />
        </div>

        <span
          className={`wb-slot-badge ${
            isBurned ? 'burnt-toss' : isBurnWarn ? 'danger' : isGolden ? 'ready' : 'warming'
          }`}
        >
          {badgeLabel}
        </span>

        {item.glazed && !isBurned && (
          <span className="glaze-dot" title="Honey glazed" aria-hidden="true">
            ★
          </span>
        )}
      </button>
    );
  };

  const sourceCount = (showGlaze ? 3 : 2) + (showSkillet ? 1 : 0);
  const totalSlots = grateCount + (showSkillet ? 1 : 0) + (toastRackOwned ? 1 : 0);

  return (
    <section
      className={`wb-zone wb-zone-grill coal-tier-${charcoalLevel} ${
        isStoked ? 'is-stoked' : ''
      } ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label={ui.groupGrill}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Row 1: Unlocked Raw Ingredients (Bread Basket, Pork Grill, [Glaze in Chef], + Egg Day 3+) */}
      <div className={`wb-row wb-grid cols-${sourceCount}`}>
        <button
          type="button"
          id="obj-grill-baguette"
          data-debug-label="bread-basket"
          className={`wb-tile wb-source wb-prop-btn ${
            guideTargetId === 'obj-grill-baguette' ? 'rim-guide' : ''
          }`}
          onClick={() => onAddRawToGrill('baguette')}
          title="Toast a crusty Cambodian baguette over charcoal"
          aria-label={ui.breadLabel}
        >
          <img
            src={FOOD_ART.breadBasket}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className="wb-label">{ui.breadLabel}</span>
        </button>

        <button
          type="button"
          id="obj-pork-tray"
          data-debug-label="pork-tray"
          className={`wb-tile wb-source wb-prop-btn is-hot-prop ${
            guideTargetId === 'obj-pork-tray' ? 'rim-guide' : ''
          }`}
          onClick={() => onAddRawToGrill('pork')}
          title="One tap places pork (flips itself). From Day 3 Street Rush, pull after the burn warning."
          aria-label={ui.porkLabel}
        >
          <div className="prop-hot-fx" aria-hidden="true">
            <span className="prop-steam-wisp w1" />
            <span className="prop-steam-wisp w2" />
            <span className="prop-sizzle-dot d1" />
            <span className="prop-sizzle-dot d2" />
          </div>
          <img
            src={FOOD_ART.grillPork}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className="wb-label">
            {ui.porkLabel} <kbd className="whisper-kbd" aria-hidden="true">G</kbd>
          </span>
        </button>

        {showGlaze && (
          <button
            type="button"
            id="obj-glaze-jar"
            data-debug-label="glaze-pot"
            className={`wb-tile wb-source wb-prop-btn wb-tone-glaze ${
              !hasGuide && hasUnglazedPork ? 'rim-warm' : ''
            } ${guideTargetId === 'obj-glaze-jar' ? 'rim-guide' : ''}`}
            onClick={onGlazePork}
            title="Brush honey-lemongrass glaze onto sizzling pork"
            aria-label={ui.glazeLabel}
          >
            <span className="wb-glaze-art" aria-hidden="true">
              <svg viewBox="0 0 64 54" className="wb-glaze-svg" fill="none">
                <defs>
                  <linearGradient id="glazePotBody" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d97a38" />
                    <stop offset="55%" stopColor="#9a4414" />
                    <stop offset="100%" stopColor="#632609" />
                  </linearGradient>
                  <radialGradient id="glazeHoney" cx="42%" cy="38%" r="60%">
                    <stop offset="0%" stopColor="#fff38a" />
                    <stop offset="52%" stopColor="#ffb71b" />
                    <stop offset="100%" stopColor="#c96b08" />
                  </radialGradient>
                  <linearGradient id="glazeHandle" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f3c98b" />
                    <stop offset="100%" stopColor="#a66224" />
                  </linearGradient>
                </defs>
                {/* Ground shadow */}
                <ellipse cx="30" cy="48" rx="20" ry="4.8" fill="rgba(56,22,4,0.42)" />
                {/* Glazed clay honey pot */}
                <path
                  d="M14 23 C12 37, 17 46, 30 46 C43 46, 48 37, 46 23 Z"
                  fill="url(#glazePotBody)"
                  stroke="#4a1d06"
                  strokeWidth="2.2"
                />
                {/* Warm specular highlight on pot */}
                <path d="M18 28 C17 34, 19 39, 23 41" stroke="rgba(255,232,186,0.42)" strokeWidth="2.8" strokeLinecap="round" />
                {/* Rim & glowing amber honey pool */}
                <ellipse cx="30" cy="22" rx="17" ry="6.2" fill="#6d2e0c" stroke="#4a1d06" strokeWidth="2" />
                <ellipse cx="30" cy="21.5" rx="14.2" ry="4.6" fill="url(#glazeHoney)" />
                <ellipse cx="26" cy="20.4" rx="5.5" ry="1.8" fill="#fffce0" opacity="0.82" />
                {/* Honey drip down front rim */}
                <path
                  d="M20 24.5 Q22 33 25 32 Q27 31 27 25"
                  fill="url(#glazeHoney)"
                  stroke="#a34d04"
                  strokeWidth="1"
                />
                {/* Wooden basting brush dipping into honey */}
                <path
                  d="M36 22 L52 6"
                  stroke="#4a1d06"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <path
                  d="M36 22 L52 6"
                  stroke="url(#glazeHandle)"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
                <path
                  d="M33 22 L39 17 L41 21 L35 26 Z"
                  fill="#fef08a"
                  stroke="#7c3606"
                  strokeWidth="1.2"
                />
              </svg>
            </span>
            <span className="wb-label">{ui.glazeLabel}</span>
          </button>
        )}

        {showSkillet && (
          <button
            type="button"
            id="obj-egg-carton"
            data-debug-label="egg-bowl"
            className={`wb-tile wb-source wb-prop-btn is-hot-prop ${
              guideTargetId === 'obj-egg-carton' ? 'rim-guide' : ''
            }`}
            onClick={() => onAddRawToGrill('egg')}
            title="Crack a fresh egg into the cast-iron skillet"
            aria-label={ui.eggLabel}
          >
            <img
              src={FOOD_ART.eggSkillet}
              alt=""
              className="wb-art-img wb-prop-img"
              draggable={false}
            />
            <span className="wb-label">{ui.eggLabel}</span>
          </button>
        )}
      </div>

      {/* Row 2: Painted Charcoal Brazier Grill (+ Cast-Iron Skillet when unlocked) */}
      <div
        className={`wb-row wb-brazier-bed coal-tier-${charcoalLevel} ${
          isStoked ? 'stoked' : ''
        } ${isSizzling ? 'is-sizzling' : ''} wb-grid cols-${totalSlots}`}
        data-debug-label="brazier-grate"
      >
        <img
          src={FOOD_ART.charcoalGrill}
          alt=""
          className="wb-grill-bg-art"
          draggable={false}
        />
        <div className="brazier-ember-glow" aria-hidden="true" />
        {isSizzling && (
          <div className="brazier-sizzle-fx" aria-hidden="true">
            <span className="sizzle-spark s1" />
            <span className="sizzle-spark s2" />
            <span className="sizzle-spark s3" />
          </div>
        )}
        {grateIndices.map((slotIdx) => {
          const item = grillItems.find((g) => g.slotIndex === slotIdx);
          return renderGrillSlot(slotIdx, item, false);
        })}
        {showSkillet && renderGrillSlot(3, skilletItem, true)}
        {toastRackOwned && renderGrillSlot(4, toastRackItem, false)}
      </div>

      {/* Row 3: Warming Rack + Heat Lamp glow + Bamboo Fan + Grill Bin */}
      <div className="wb-row wb-flex-bar">
        <div
          className={`wb-resting-rack ${heatLampOwned ? 'has-heat-lamp' : ''}`}
          data-debug-label="resting-rack"
          aria-label={heatLampOwned ? `Warming rack (${restingItems.length}/${rackCap}, heated)` : 'Warming rack'}
        >
          {heatLampOwned && (
            <span className="heat-lamp-indicator" aria-hidden="true">
              {ui.heatLampBadge}
            </span>
          )}
          {restingItems.length === 0 ? (
            <span className="wb-rack-empty">
              {language === 'km' ? 'រនាំង' : `Rack (${rackCap})`}
            </span>
          ) : (
            restingItems.map((item) => (
              <button
                key={item.uid}
                type="button"
                id={`obj-resting-${item.uid}`}
                className={`wb-rack-chip ${
                  guideTargetId === `obj-resting-${item.uid}` ? 'rim-guide' : ''
                }`}
                onClick={() => onRestingItemClick(item)}
                onPointerDown={(e) =>
                  onStartDrag(
                    {
                      kind: 'resting',
                      uid: item.uid,
                      label: `Warm ${item.type}`,
                    },
                    e
                  )
                }
                title="Tap to move warm food onto cutting board"
                aria-label={`Move warm ${item.type} to board`}
              >
                <PaintedRestingChip type={item.type} appearance={item.appearance} />
              </button>
            ))
          )}
        </div>

        <button
          type="button"
          data-debug-label="bamboo-fan"
          className={`wb-tile wb-compact-tool ${isStoked ? 'is-stoked-btn' : ''}`}
          onClick={onStokeCoals}
          title="Fan the mangrove coals for hotter embers"
          aria-label={ui.fanLabel}
        >
          <Wind size={16} aria-hidden="true" />
          <span className="wb-label">
            {isStoked ? (language === 'km' ? 'ក្តៅ!' : 'Hot!') : ui.fanLabel}
          </span>
        </button>

        <button
          type="button"
          data-debug-label="grill-bin"
          className={`wb-tile wb-compact-tool wb-bin-btn is-compact-bin ${
            grillItems.length > 0 || restingItems.length > 0 ? 'has-waste' : 'is-empty'
          }`}
          disabled={grillItems.length === 0 && restingItems.length === 0}
          onClick={() => {
            if (grillItems.length > 0) {
              onTrashGrillItem(grillItems[grillItems.length - 1].uid);
            } else if (restingItems.length > 0) {
              onTrashRestingItem(restingItems[restingItems.length - 1].uid);
            }
          }}
          title={ui.binLabel}
          aria-label="Discard grill item"
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
