import React from 'react';
import { GRILL_HOTSPOTS } from '../data/counterHotspots';
import { getGrillSlotCount, getSearWindow } from '../data/culinaryCatalog';
import { getUi } from '../data/i18n';
import type {
  ActiveCustomer,
  DragPayload,
  GrillItemType,
  GrillSlotItem,
  LanguageCode,
  RestingItem,
} from '../types/game';
import { PaintedGrillItem, PaintedRestingChip } from './PaintedFoodArt';

interface GrillStationProps {
  day: number;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  grillItems: GrillSlotItem[];
  restingItems: RestingItem[];
  stokedRemainingMs: number;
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
  day,
  language,
  upgrades,
  customers,
  grillItems,
  restingItems,
  stokedRemainingMs,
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
  const showSkillet =
    day >= 3 ||
    customers.some(
      (c) =>
        c.order.dishId === 'bai_sach_chrouk' ||
        c.order.dishId === 'num_pang_special' ||
        c.order.modifiers.includes('add_egg')
    );

  const grateIndices = Array.from({ length: grateCount }, (_, i) => i);
  const skilletItem = grillItems.find((g) => g.slotIndex === 3);
  const hasUnglazedPork = grillItems.some((g) => g.type === 'pork' && !g.glazed);

  const renderGrillSlot = (
    slotIdx: number,
    item: GrillSlotItem | undefined,
    isSkillet = false
  ) => {
    const isGuided = guideTargetId === `obj-grill-slot-${slotIdx}`;
    const ringRadius = 40;
    const ringCirc = 2 * Math.PI * ringRadius;

    if (!item) {
      return (
        <button
          key={slotIdx}
          type="button"
          id={`obj-grill-slot-${slotIdx}`}
          data-debug-label={isSkillet ? 'skillet-slot' : `grate-${slotIdx}`}
          className={`plate-grate-slot empty ${isSkillet ? 'skillet' : ''} ${
            isGuided ? 'rim-guide' : ''
          }`}
          onClick={() => onAddRawToGrill(isSkillet ? 'egg' : 'pork')}
          aria-label={isSkillet ? 'Fry crispy skillet egg' : 'Place pork on charcoal grate'}
        />
      );
    }

    const activeProg = item.side === 1 ? item.side1Progress : item.side2Progress;
    const goldenMid = Math.round((searWindow[0] + searWindow[1]) * 0.5);
    const fillFrac = Math.min(1, activeProg / Math.max(1, goldenMid));
    const strokeOffset = ringCirc * (1 - fillFrac);

    const isGolden =
      activeProg >= searWindow[0] && (item.type !== 'pork' || item.side === 2);
    const isDanger = false;
    const isBurnt = false;

    const ringStroke = isGolden ? '#2E9E6B' : '#F2B134';
    const badgeLabel = isGolden
      ? 'READY!'
      : item.type === 'pork'
      ? `S${item.side}`
      : 'HOT';

    const visualProg =
      item.type === 'pork'
        ? Math.max(item.side1Progress * 0.65, activeProg)
        : activeProg;

    return (
      <div
        key={slotIdx}
        id={`obj-grill-slot-${slotIdx}`}
        data-debug-label={`grate-active-${slotIdx}`}
        role="button"
        tabIndex={0}
        className={`plate-grate-slot active ${isSkillet ? 'skillet' : ''} ${
          isGolden ? 'in-sweet-spot' : ''
        } ${isDanger || isBurnt ? 'danger-heat' : ''} ${isGuided ? 'rim-guide' : ''}`}
        onClick={() => onGrillSlotClick(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onGrillSlotClick(item);
          }
        }}
        onPointerDown={(e) => {
          if (!isBurnt && (item.type !== 'pork' || item.side === 2)) {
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
        <div
          className={`grill-smoke-plume ${isDanger || isBurnt ? 'heavy' : ''}`}
          aria-hidden="true"
        >
          <span />
          <span />
        </div>

        <svg className="sear-ring-svg" viewBox="0 0 92 92" aria-hidden="true">
          <circle className="sear-ring-bg" cx="46" cy="46" r={ringRadius} />
          <circle
            className="sear-ring-fill"
            cx="46"
            cy="46"
            r={ringRadius}
            stroke={ringStroke}
            strokeDasharray={ringCirc}
            strokeDashoffset={strokeOffset}
          />
        </svg>

        <span
          className={isSkillet ? 'skillet-oil-sheen' : 'grate-ember-under'}
          aria-hidden="true"
        />

        <div
          className={`grate-food-art kind-${item.type} ${
            item.flipAnimAt && performance.now() - item.flipAnimAt < 320 ? 'flip-anim' : ''
          }`}
        >
          <PaintedGrillItem type={item.type} progress={visualProg} glazed={item.glazed} />
        </div>

        <span
          className={`sear-callout ${
            isBurnt || isDanger ? 'danger' : isGolden ? 'ready' : 'warming'
          }`}
        >
          {badgeLabel}
        </span>

        {isGolden && <span className="golden-ripple-ring" aria-hidden="true" />}
        {item.glazed && <span className="glaze-dot" title="Honey glazed" aria-hidden="true" />}
      </div>
    );
  };

  return (
    <section
      className={`plate-station grill-plate-station ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label="Charcoal grill counter"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Animated charcoal coal flicker layered right over the clay brazier embers */}
        <div
          className={`plate-ember-flare coal-tier-${charcoalLevel} ${isStoked ? 'stoked' : ''}`}
          style={GRILL_HOTSPOTS.brazierGrate}
          aria-hidden="true"
        />

        {/* 1. Raw Lemongrass Pork Steel Tray */}
        <button
          type="button"
          id="obj-pork-tray"
          data-debug-label="pork-tray"
          className={`hotspot-obj ${guideTargetId === 'obj-pork-tray' ? 'rim-guide' : ''}`}
          style={GRILL_HOTSPOTS.porkTray}
          onClick={() => onAddRawToGrill('pork')}
          title="One tap places pork (flips itself, waits golden, never burns) (G)"
          aria-label="Grill raw lemongrass pork"
        >
          <span className="hotspot-whisper">
            {ui.porkLabel} <kbd className="whisper-kbd" aria-hidden="true">G</kbd>
          </span>
        </button>

        {/* 2. Honey-Lemongrass Glaze Pot & Brush */}
        <button
          type="button"
          id="obj-glaze-jar"
          data-debug-label="glaze-pot"
          className={`hotspot-obj ${hasUnglazedPork ? 'rim-warm' : ''} ${
            guideTargetId === 'obj-glaze-jar' ? 'rim-guide' : ''
          }`}
          style={GRILL_HOTSPOTS.glazePot}
          onClick={onGlazePork}
          title="Brush honey-lemongrass glaze onto sizzling pork"
          aria-label="Brush honey glaze onto pork"
        >
          <span className="hotspot-whisper">{ui.glazeLabel}</span>
        </button>

        {/* 3. Woven Bowl of Fresh Farm Eggs */}
        <button
          type="button"
          id="obj-egg-carton"
          data-debug-label="egg-bowl"
          className={`hotspot-obj ${!showSkillet ? 'quiet-locked' : ''} ${
            guideTargetId === 'obj-egg-carton' ? 'rim-guide' : ''
          }`}
          style={GRILL_HOTSPOTS.eggBowl}
          onClick={() => onAddRawToGrill('egg')}
          title={showSkillet ? 'Crack a fresh egg into the cast-iron skillet' : 'Unlocks Day 3 (or egg orders)'}
          aria-label="Fry skillet egg"
        >
          {showSkillet && <span className="hotspot-whisper">{ui.eggLabel}</span>}
        </button>

        {/* 4. Rattan Bread Basket (Toast Baguette on Grill) */}
        <button
          type="button"
          id="obj-grill-baguette"
          data-debug-label="bread-basket"
          className={`hotspot-obj ${
            guideTargetId === 'obj-grill-baguette' ? 'rim-guide' : ''
          }`}
          style={GRILL_HOTSPOTS.breadBasket}
          onClick={() => onAddRawToGrill('baguette')}
          title="Toast a crusty Cambodian baguette over charcoal"
          aria-label="Toast baguette on grill"
        >
          <span className="hotspot-whisper">{ui.breadLabel}</span>
        </button>

        {/* 5. Woven Bamboo Fan */}
        <button
          type="button"
          data-debug-label="bamboo-fan"
          className={`hotspot-obj ${isStoked ? 'rim-ember is-live-status' : ''}`}
          style={GRILL_HOTSPOTS.bambooFan}
          onClick={onStokeCoals}
          title="Fan the mangrove coals for hotter embers"
          aria-label="Fan charcoal embers"
        >
          <span className="hotspot-whisper">{isStoked ? (language === 'km' ? 'ក្តៅ!' : 'Hot!') : ui.fanLabel}</span>
        </button>

        {/* 6. Clay Charcoal Brazier Wire Grate (2 or 3 slots) */}
        <div
          className={`plate-grate-overlay cols-${grateCount}`}
          style={GRILL_HOTSPOTS.brazierGrate}
          data-debug-label="brazier-grate"
        >
          {grateIndices.map((slotIdx) => {
            const item = grillItems.find((g) => g.slotIndex === slotIdx);
            return renderGrillSlot(slotIdx, item, false);
          })}
        </div>

        {/* 7. Cast-Iron Skillet (Egg Slot 3) */}
        <div
          className={`plate-skillet-overlay ${!showSkillet ? 'quiet-locked' : ''}`}
          style={GRILL_HOTSPOTS.skillet}
          data-debug-label="cast-iron-skillet"
        >
          {renderGrillSlot(3, skilletItem, true)}
        </div>

        {/* 8. Raised Wire Resting / Warming Rack */}
        <div
          className="plate-resting-rack"
          style={GRILL_HOTSPOTS.restingRack}
          data-debug-label="resting-rack"
          aria-label="Warming rack"
        >
          {restingItems.map((item) => (
            <button
              key={item.uid}
              type="button"
              id={`obj-resting-${item.uid}`}
              className={`plate-rack-item ${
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
            >
              <PaintedRestingChip type={item.type} appearance={item.appearance} />
              <span className="rack-temp-tag">{Math.round(item.temperature)}°</span>
            </button>
          ))}
        </div>

        {/* 9. Brushed Metal Scrap Cup / Bin */}
        <button
          type="button"
          data-debug-label="grill-bin"
          className="hotspot-obj hotspot-bin"
          style={GRILL_HOTSPOTS.scrapBin}
          disabled={grillItems.length === 0 && restingItems.length === 0}
          onClick={() => {
            if (grillItems.length > 0) {
              onTrashGrillItem(grillItems[grillItems.length - 1].uid);
            } else if (restingItems.length > 0) {
              onTrashRestingItem(restingItems[restingItems.length - 1].uid);
            }
          }}
          title="Toss burnt or unwanted grill item"
          aria-label="Discard grill item"
        >
          <span className="hotspot-whisper">{ui.binLabel}</span>
        </button>
    </section>
  );
}
