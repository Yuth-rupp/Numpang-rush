import React, { useEffect, useRef, useState } from 'react';
import { HandPlatter, Star, Trash2 } from 'lucide-react';
import {
  MILK_TARGET_LIGHT,
  MILK_TARGET_REGULAR,
  SYRUP_TARGET_LIGHT,
  SYRUP_TARGET_REGULAR,
  getCoasterCount,
  type UnlockedCounterFeatures,
} from '../data/culinaryCatalog';
import { FOOD_ART } from '../data/foodArtAssets';
import { getUi } from '../data/i18n';
import {
  evaluateDrinkReadinessForCustomers,
  formatMissingItems,
} from '../engine/craftEvaluator';
import { APPLIANCE_COLD_WARMTH } from '../hooks/useDrinks';
import type {
  ActiveCustomer,
  BrewerState,
  DishId,
  DragPayload,
  DrinkGlassState,
  LanguageCode,
  SteamerState,
} from '../types/game';
import { DishStepIconSvg } from './FoodArtSvg';
import { PaintedDrinkGlass } from './PaintedFoodArt';

interface DrinkSteamerStationProps {
  day: number;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  unlocked: UnlockedCounterFeatures;
  brewer: BrewerState;
  glass: DrinkGlassState;
  glasses?: DrinkGlassState[];
  activeGlassIndex?: 0 | 1;
  onSelectGlassSlot?: (idx: 0 | 1) => void;
  steamer: SteamerState;
  perfectPourAt: number;
  kettleConfirmArmed: boolean;
  steamerConfirmArmed: boolean;
  guideTargetId: string | null;
  debugHotspots: boolean;
  onStartBrew: () => void;
  onPlaceGlass: () => void;
  onStartMilkPour: () => void;
  onEndMilkPour: (durationMs: number) => void;
  onAddIce: () => void;
  onPourEspresso: () => void;
  onPourTea: () => void;
  onPressSugarcane?: () => void;
  onSqueezeLime: () => void;
  onStirCoffee: (amount: number) => void;
  onClearDrink: () => void;
  onQuickServeDrink: (slotIdx?: 0 | 1) => void;
  onStartSteam: () => void;
  onScoopRice: () => void;
  dailySpecial: DishId;
  onShowSpecialInfo: () => void;
  onShowToast: (msg: string, ms?: number) => void;
  onStartDrag: (payload: DragPayload, e: React.PointerEvent) => void;
}

export function DrinkSteamerStation({
  language,
  upgrades,
  customers,
  unlocked,
  brewer,
  glass,
  glasses,
  activeGlassIndex = 0,
  onSelectGlassSlot,
  steamer,
  kettleConfirmArmed,
  steamerConfirmArmed,
  guideTargetId,
  debugHotspots,
  onStartBrew,
  onPlaceGlass,
  onStartMilkPour,
  onEndMilkPour: _onEndMilkPour,
  onAddIce,
  onPourEspresso,
  onPourTea,
  onPressSugarcane,
  onSqueezeLime,
  onStirCoffee: _onStirCoffee,
  onClearDrink,
  onQuickServeDrink,
  onStartSteam,
  onScoopRice,
  dailySpecial: _dailySpecial,
  onShowSpecialInfo,
  onShowToast,
  onStartDrag,
}: DrinkSteamerStationProps): React.ReactElement {
  const ui = getUi(language);
  const [confirmDrinkServe, setConfirmDrinkServe] = useState(false);
  const confirmTimerRef = useRef<number | null>(null);
  const brassLevel = upgrades.brass_brewer || 0;
  const hasGuide = Boolean(guideTargetId);

  useEffect(() => {
    setConfirmDrinkServe(false);
    if (confirmTimerRef.current) {
      window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  }, [
    glass.hasGlass,
    glass.drinkBase,
    glass.espressoShots,
    glass.hasIce,
    glass.limeSqueezes,
    glass.milkPct,
  ]);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, []);

  const waitingTeaCust = customers.find(
    (c) => c.status === 'waiting' && c.order.dishId === 'lime_tea'
  );
  const waitingCoffeeCust = customers.find(
    (c) => c.status === 'waiting' && c.order.dishId === 'coffee'
  );

  const isTeaMode =
    unlocked.hasLimeTea &&
    (glass.drinkBase === 'tea' ||
      glass.limeSqueezes > 0 ||
      (glass.drinkBase === null && Boolean(waitingTeaCust) && !waitingCoffeeCust));

  const wantsLight = isTeaMode
    ? Boolean(waitingTeaCust?.order.modifiers.includes('light_sweet'))
    : Boolean(waitingCoffeeCust?.order.modifiers.includes('light_sweet'));

  const targetBand: [number, number] = isTeaMode
    ? wantsLight
      ? SYRUP_TARGET_LIGHT
      : SYRUP_TARGET_REGULAR
    : wantsLight
    ? MILK_TARGET_LIGHT
    : MILK_TARGET_REGULAR;

  const inBand = glass.milkPct >= targetBand[0] && glass.milkPct <= targetBand[1];
  const drinkReadiness = evaluateDrinkReadinessForCustomers(glass, customers);
  const { missingItems } = drinkReadiness;

  const handleDrinkServeAnywayTap = (e: React.MouseEvent, slotIdx?: 0 | 1) => {
    e.stopPropagation();
    if (confirmDrinkServe) {
      setConfirmDrinkServe(false);
      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = null;
      }
      onQuickServeDrink(slotIdx);
      return;
    }
    setConfirmDrinkServe(true);
    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmDrinkServe(false);
      confirmTimerRef.current = null;
    }, 4500);
    onShowToast(ui.missingServeToast(formatMissingItems(missingItems)), 3200);
  };

  const kettleIsCold = brewer.shotsRemaining > 0 && brewer.warmth < APPLIANCE_COLD_WARMTH;
  const steamerIsCold = steamer.portionsRemaining > 0 && steamer.warmth < APPLIANCE_COLD_WARMTH;

  const brewPct =
    brewer.status === 'brewing'
      ? Math.min(100, Math.round((brewer.elapsed / Math.max(1, brewer.duration)) * 100))
      : 0;
  const steamPct =
    steamer.status === 'steaming'
      ? Math.min(100, Math.round((steamer.elapsed / Math.max(1, steamer.duration)) * 100))
      : 0;

  const coasterCount = getCoasterCount(upgrades);
  const displayedGlasses: DrinkGlassState[] =
    coasterCount === 2 && glasses && glasses.length >= 2 ? [glasses[0], glasses[1]] : [glass];
  const row1Count =
    2 +
    (unlocked.hasLimeTea ? 1 : 0) +
    (unlocked.hasSugarcanePress ? 1 : 0) +
    (unlocked.hasSteamer ? 1 : 0);
  const row2Count = 3 + (unlocked.hasLimeTea ? 1 : 0);

  return (
    <section
      className={`wb-zone wb-zone-drinks ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label={ui.groupDrinks}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Row 1: Coffee Pot / Brewer, Coffee Pour, + Red Tea (when Lime Tea unlocked), + Steamer (when Rice unlocked) */}
      <div className={`wb-row wb-grid cols-${row1Count}`}>
        <button
          type="button"
          id="obj-kettle"
          data-debug-label="brass-kettle"
          className={`wb-tile wb-appliance wb-prop-btn ${
            !hasGuide && brewer.status === 'brewing' ? 'rim-warm' : ''
          } ${brassLevel >= 1 ? 'kettle-upgraded' : ''} ${
            kettleConfirmArmed ? 'confirm-armed' : ''
          } ${guideTargetId === 'obj-kettle' ? 'rim-guide' : ''}`}
          onClick={onStartBrew}
          title="Tap the brass cloth-sock kettle to brew (C)"
          aria-label="Brew brass cloth-sock kettle"
        >
          {(brewer.status === 'brewing' || (brewer.shotsRemaining > 0 && !kettleIsCold)) && (
            <div className="prop-hot-fx" aria-hidden="true">
              <span className="prop-steam-wisp w1" />
              <span className="prop-steam-wisp w2" />
            </div>
          )}
          <img
            src={FOOD_ART.coffeePot}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className={`wb-label ${kettleIsCold ? 'cold-cue' : ''}`}>
            {brewer.status === 'brewing'
              ? `${brewPct}%`
              : kettleConfirmArmed
              ? ui.coldTapAgain
              : brewer.shotsRemaining > 0
              ? kettleIsCold
                ? ui.coldShotsLabel(brewer.shotsRemaining, brewer.maxShots)
                : ui.hotShotsLabel(brewer.shotsRemaining, brewer.maxShots)
              : ui.brewLabel}{' '}
            <kbd className="whisper-kbd" aria-hidden="true">C</kbd>
          </span>
        </button>

        <button
          type="button"
          id="obj-pour-espresso"
          data-debug-label="pour-coffee"
          className={`wb-tile wb-pour-tile wb-prop-btn ${
            brewer.shotsRemaining > 0 && !kettleIsCold ? 'has-brew' : ''
          } ${guideTargetId === 'obj-pour-espresso' ? 'rim-guide' : ''}`}
          onClick={onPourEspresso}
          title="Pour hot dark-roast coffee into glass (blends automatically)"
          aria-label={ui.coffeeLabel}
        >
          {brewer.shotsRemaining > 0 && !kettleIsCold && (
            <div className="prop-hot-fx" aria-hidden="true">
              <span className="prop-steam-wisp w1" />
              <span className="prop-steam-wisp w2" />
            </div>
          )}
          <img
            src={FOOD_ART.drinkCoffee}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className="wb-label">{ui.coffeeLabel}</span>
        </button>

        {unlocked.hasLimeTea && (
          <button
            type="button"
            id="obj-pour-tea"
            data-debug-label="pour-tea"
            className={`wb-tile wb-pour-tile wb-prop-btn ${
              brewer.shotsRemaining > 0 && !kettleIsCold ? 'has-brew' : ''
            } ${guideTargetId === 'obj-pour-tea' ? 'rim-guide' : ''}`}
            onClick={onPourTea}
            title="Pour amber Kampot red tea into glass (blends automatically)"
            aria-label={ui.redTeaLabel}
          >
            <img
              src={FOOD_ART.drinkTea}
              alt=""
              className="wb-art-img wb-prop-img"
              draggable={false}
            />
            <span className="wb-label">{ui.redTeaLabel}</span>
          </button>
        )}

        {unlocked.hasSugarcanePress && onPressSugarcane && (
          <button
            type="button"
            id="obj-press-cane"
            data-debug-label="sugarcane-press"
            className={`wb-tile wb-pour-tile wb-prop-btn is-cane-btn ${
              guideTargetId === 'obj-press-cane' ? 'rim-guide' : ''
            }`}
            onClick={onPressSugarcane}
            title="Press fresh golden sugarcane juice in one tap"
            aria-label={ui.caneLabel}
          >
            <span className="wb-pan-icon" aria-hidden="true">
              <DishStepIconSvg iconKey="sugarcane" />
            </span>
            <span className="wb-label">{ui.caneLabel}</span>
          </button>
        )}

        {unlocked.hasSteamer && (
          <button
            type="button"
            id={steamer.portionsRemaining > 0 ? 'obj-steamer-scoop' : 'obj-steamer'}
            data-debug-label="bamboo-steamer"
            className={`wb-tile wb-appliance wb-prop-btn ${
              !hasGuide &&
              (steamer.status === 'steaming' ||
                (steamer.portionsRemaining > 0 && !steamerIsCold))
                ? 'rim-warm'
                : ''
            } ${steamerConfirmArmed ? 'confirm-armed' : ''} ${
              guideTargetId === 'obj-steamer' || guideTargetId === 'obj-steamer-scoop'
                ? 'rim-guide'
                : ''
            }`}
            onClick={
              steamer.status === 'steaming'
                ? onStartSteam
                : steamer.portionsRemaining > 0
                ? onScoopRice
                : onStartSteam
            }
            title={
              steamer.status === 'steaming'
                ? ui.stillSteaming
                : steamer.portionsRemaining > 0
                ? 'Scoop warm steamed pandan rice onto bowl or plate (S)'
                : 'Tap to steam fresh pandan sticky rice (S)'
            }
            aria-label="Bamboo rice steamer"
          >
            {(steamer.status === 'steaming' || (steamer.portionsRemaining > 0 && !steamerIsCold)) && (
              <div className="prop-hot-fx" aria-hidden="true">
                <span className="prop-steam-wisp w1" />
                <span className="prop-steam-wisp w2" />
              </div>
            )}
            <span className="wb-pan-icon" aria-hidden="true">
              <DishStepIconSvg iconKey="steamer" />
            </span>
            <span className={`wb-label ${steamerIsCold ? 'cold-cue' : ''}`}>
              {steamer.status === 'steaming'
                ? `${steamPct}%`
                : steamerConfirmArmed
                ? ui.coldTapAgain
                : steamer.portionsRemaining > 0
                ? steamerIsCold
                  ? ui.coldScoopLabel(steamer.portionsRemaining)
                  : ui.scoopLabel(steamer.portionsRemaining)
                : ui.steamLabel}{' '}
              <kbd className="whisper-kbd" aria-hidden="true">S</kbd>
            </span>
          </button>
        )}
      </div>

      {/* Row 2: Row of Glasses, Milk Can / Syrup, Ice Bucket, + Lime (when Lime Tea unlocked) */}
      <div className={`wb-row wb-grid cols-${row2Count}`}>
        <button
          type="button"
          id="obj-glass-stack"
          data-debug-label="glass-stack"
          className={`wb-tile wb-prop-btn ${
            guideTargetId === 'obj-glass-stack' ? 'rim-guide' : ''
          }`}
          onClick={onPlaceGlass}
          title="Set a tall faceted street glass on the woven coaster"
          aria-label={ui.glassLabel}
        >
          <img
            src={FOOD_ART.glassesRow}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className="wb-label">{ui.glassLabel}</span>
        </button>

        <button
          type="button"
          id="obj-milk-pour"
          data-debug-label="milk-syrup-tin"
          className={`wb-tile wb-prop-btn ${inBand ? 'applied-glow' : ''} ${
            guideTargetId === 'obj-milk-pour' ? 'rim-guide' : ''
          }`}
          onClick={onStartMilkPour}
          title="One tap pours the right amount"
          aria-label={isTeaMode ? ui.syrupLabel : ui.milkLabel}
        >
          {isTeaMode ? (
            <span className="wb-pan-icon" aria-hidden="true">
              <DishStepIconSvg iconKey="syrup" />
            </span>
          ) : (
            <img
              src={FOOD_ART.milkCan}
              alt=""
              className="wb-art-img wb-prop-img"
              draggable={false}
            />
          )}
          <span className="wb-label">{isTeaMode ? ui.syrupLabel : ui.milkLabel}</span>
        </button>

        <button
          type="button"
          id="obj-ice-bucket"
          data-debug-label="ice-bucket"
          className={`wb-tile wb-prop-btn ${glass.hasIce ? 'applied-glow' : ''} ${
            guideTargetId === 'obj-ice-bucket' ? 'rim-guide' : ''
          }`}
          onClick={onAddIce}
          title="Scoop glistening crushed ice into the glass"
          aria-label={ui.iceLabel}
        >
          <img
            src={FOOD_ART.iceBucket}
            alt=""
            className="wb-art-img wb-prop-img"
            draggable={false}
          />
          <span className="wb-label">{ui.iceLabel}</span>
        </button>

        {unlocked.hasLimeTea && (
          <button
            type="button"
            id="obj-lime-basket"
            data-debug-label="lime-basket"
            className={`wb-tile wb-prop-btn ${glass.limeSqueezes > 0 ? 'applied-glow' : ''} ${
              guideTargetId === 'obj-lime-basket' ? 'rim-guide' : ''
            }`}
            onClick={onSqueezeLime}
            title="Squeeze fresh Kampot lime wedge into glass"
            aria-label={ui.limeLabel}
          >
            <span className="wb-pan-icon" aria-hidden="true">
              <DishStepIconSvg iconKey="lime" />
            </span>
            <span className="wb-label">
              {glass.limeSqueezes > 0 ? `${ui.limeLabel} ×${glass.limeSqueezes}` : ui.limeLabel}
            </span>
          </button>
        )}
      </div>

      {/* Row 3: Painted Woven Coaster(s) & Glass(es) + Special Info + Drink Bin */}
      <div className={`wb-row wb-drinks-bottom ${coasterCount === 2 ? 'has-dual-coaster' : ''}`}>
        {displayedGlasses.map((gSlot, idx) => {
          const slotIdx = idx as 0 | 1;
          const isSlotActive = coasterCount === 1 || activeGlassIndex === slotIdx;
          const slotIsCane = gSlot.drinkBase === 'sugarcane';
          const slotIsTea =
            !slotIsCane &&
            unlocked.hasLimeTea &&
            (gSlot.drinkBase === 'tea' ||
              gSlot.limeSqueezes > 0 ||
              (gSlot.drinkBase === null && isTeaMode));
          const slotReadiness = evaluateDrinkReadinessForCustomers(gSlot, customers);
          const slotReady = slotReadiness.isComplete;
          const slotHasMain = slotReadiness.hasMainIngredients;
          const slotLabel = slotIsCane
            ? 'Sugarcane Juice'
            : slotIsTea
            ? 'Kampot Lime Tea'
            : 'Iced Milk Coffee';

          return (
            <div
              key={slotIdx}
              className={`wb-coaster-wrap ${coasterCount === 2 ? 'is-dual-slot' : ''} ${
                isSlotActive ? 'is-active-coaster' : ''
              }`}
              data-debug-label={slotIdx === 0 ? 'coaster-glass' : 'coaster-glass-2'}
              onClick={() => {
                if (coasterCount === 2 && onSelectGlassSlot) onSelectGlassSlot(slotIdx);
              }}
            >
              <img
                src={FOOD_ART.rattanCoaster}
                alt=""
                className="wb-coaster-bg-art"
                draggable={false}
              />
              {coasterCount === 2 && (
                <span
                  className={`coaster-slot-badge ${isSlotActive ? 'is-active' : ''}`}
                  aria-hidden="true"
                >
                  #{slotIdx + 1}
                </span>
              )}
              {gSlot.hasGlass ? (
                <div className="wb-live-glass-row">
                  <div
                    className={`wb-live-glass-art ${slotReady ? 'ready' : ''}`}
                    role={slotReady ? 'button' : undefined}
                    tabIndex={slotReady ? 0 : undefined}
                    aria-label={slotReady ? `Serve ${slotLabel}` : undefined}
                    onClick={(e) => {
                      if (coasterCount === 2 && onSelectGlassSlot) onSelectGlassSlot(slotIdx);
                      if (slotReady) {
                        e.stopPropagation();
                        onQuickServeDrink(slotIdx);
                      }
                    }}
                    onKeyDown={
                      slotReady
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onQuickServeDrink(slotIdx);
                            }
                          }
                        : undefined
                    }
                    onPointerDown={(e) => {
                      if (slotReady) {
                        onStartDrag({ kind: 'drink', label: slotLabel }, e);
                      }
                    }}
                  >
                    <PaintedDrinkGlass
                      glass={gSlot}
                      targetBand={targetBand}
                      isTeaMode={slotIsTea}
                    />
                  </div>

                  {slotReady ? (
                    <button
                      type="button"
                      className="wb-serve-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickServeDrink(slotIdx);
                      }}
                    >
                      <HandPlatter size={15} aria-hidden="true" />
                      <span>{ui.serveBtn}</span>
                    </button>
                  ) : slotHasMain && isSlotActive ? (
                    <button
                      type="button"
                      className={`wb-serve-btn serve-anyway ${
                        confirmDrinkServe ? 'armed' : ''
                      }`}
                      onClick={(e) => handleDrinkServeAnywayTap(e, slotIdx)}
                      title={`${ui.missingPrefix} ${missingItems.join(', ')}`}
                    >
                      <span>
                        {confirmDrinkServe ? ui.confirmServeAnywayBtn : ui.serveAnywayBtn}
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  className="wb-coaster-empty-btn"
                  onClick={() => {
                    if (coasterCount === 2 && onSelectGlassSlot) onSelectGlassSlot(slotIdx);
                    onPlaceGlass();
                  }}
                  aria-label={ui.setGlassLabel}
                >
                  <img
                    src={FOOD_ART.emptyGlass}
                    alt=""
                    className="wb-coaster-ghost-glass"
                    draggable={false}
                  />
                  <span className="wb-label">{ui.setGlassLabel}</span>
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          data-debug-label="daily-special"
          className="wb-tile wb-compact-tool wb-special-btn"
          onClick={onShowSpecialInfo}
          title={ui.dailySpecialLabel}
          aria-label={ui.dailySpecialLabel}
        >
          <Star size={16} fill="currentColor" className="wb-icon-gold" aria-hidden="true" />
          <span className="wb-label">{ui.dailySpecialBtnLabel}</span>
        </button>

        <button
          type="button"
          id="obj-drink-trash"
          data-debug-label="drink-bin"
          className={`wb-tile wb-compact-tool wb-bin-btn is-compact-bin ${
            displayedGlasses.some((g) => g.hasGlass) ? 'has-waste' : 'is-empty'
          } ${guideTargetId === 'obj-drink-trash' ? 'rim-guide' : ''}`}
          disabled={!displayedGlasses.some((g) => g.hasGlass)}
          onClick={onClearDrink}
          title={ui.binLabel}
          aria-label="Dump drink glass"
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
