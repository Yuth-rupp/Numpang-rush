import React, { useEffect, useRef, useState } from 'react';
import { HandPlatter, Star } from 'lucide-react';
import { DRINKS_HOTSPOTS } from '../data/counterHotspots';
import {
  MILK_TARGET_LIGHT,
  MILK_TARGET_REGULAR,
  SYRUP_TARGET_LIGHT,
  SYRUP_TARGET_REGULAR,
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
import { PaintedDrinkGlass } from './PaintedFoodArt';

interface DrinkSteamerStationProps {
  day: number;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  brewer: BrewerState;
  glass: DrinkGlassState;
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
  onSqueezeLime: () => void;
  onStirCoffee: (amount: number) => void;
  onClearDrink: () => void;
  onQuickServeDrink: () => void;
  onStartSteam: () => void;
  onScoopRice: () => void;
  dailySpecial: DishId;
  onShowSpecialInfo: () => void;
  onShowToast: (msg: string, ms?: number) => void;
  onStartDrag: (payload: DragPayload, e: React.PointerEvent) => void;
}

export function DrinkSteamerStation({
  day,
  language,
  upgrades,
  customers,
  brewer,
  glass,
  steamer,
  perfectPourAt,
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
  onSqueezeLime,
  onStirCoffee,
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

  // Reset pending "Serve anyway" whenever the drink changes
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
    glass.stirPct,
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
    glass.drinkBase === 'tea' ||
    glass.limeSqueezes > 0 ||
    (glass.drinkBase === null && Boolean(waitingTeaCust) && !waitingCoffeeCust);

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
  const showPerfectStamp = perfectPourAt > 0 && performance.now() - perfectPourAt < 1400;
  const drinkReadiness = evaluateDrinkReadinessForCustomers(glass, customers);
  const { isComplete, hasMainIngredients, missingItems } = drinkReadiness;

  const handleDrinkServeAnywayTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDrinkServe) {
      setConfirmDrinkServe(false);
      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = null;
      }
      onQuickServeDrink();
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

  const ringCirc = 2 * Math.PI * 16;

  return (
    <section
      className={`plate-station drinks-plate-station ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label="Drinks and bamboo steamer counter"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 1. Hammered Brass Cloth-Sock Kettle */}
        <button
          type="button"
          id="obj-kettle"
          data-debug-label="brass-kettle"
          className={`hotspot-obj ${brewer.status === 'brewing' ? 'rim-warm' : ''} ${
            brassLevel >= 1 ? 'kettle-upgraded' : ''
          } ${
            brewer.status === 'brewing' || brewer.shotsRemaining > 0 || kettleConfirmArmed
              ? 'is-live-status'
              : ''
          } ${kettleConfirmArmed ? 'confirm-armed' : ''} ${
            guideTargetId === 'obj-kettle' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.kettle}
          onClick={onStartBrew}
          title="Tap the brass cloth-sock kettle to brew dark roast & amber red tea (C)"
          aria-label="Brew brass cloth-sock kettle"
        >
          {(brewer.status === 'brewing' || (brewer.shotsRemaining > 0 && !kettleIsCold)) && (
            <div className={`plate-steam-plume ${brewer.status === 'brewing' ? 'heavy' : ''}`} aria-hidden="true">
              <span />
              <span />
            </div>
          )}

          {brewer.status === 'brewing' ? (
            <div className="appliance-ring-badge">
              <svg viewBox="0 0 38 38" width="32" height="32" aria-hidden="true">
                <circle cx="19" cy="19" r="16" className="mini-ring-bg" />
                <circle
                  cx="19"
                  cy="19"
                  r="16"
                  className="mini-ring-fill"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - brewPct / 100)}
                />
              </svg>
              <span>{brewPct}%</span>
            </div>
          ) : (
            <span className={`hotspot-whisper kettle-status ${kettleIsCold ? 'cold-cue' : ''}`}>
              {kettleConfirmArmed
                ? ui.coldTapAgain
                : brewer.shotsRemaining > 0
                ? kettleIsCold
                  ? ui.coldShotsLabel(brewer.shotsRemaining, brewer.maxShots)
                  : ui.hotShotsLabel(brewer.shotsRemaining, brewer.maxShots)
                : ui.brewLabel}{' '}
              <kbd className="whisper-kbd" aria-hidden="true">C</kbd>
            </span>
          )}
        </button>

        {/* 1b. Painted Tabletop Pouring Vessels (Coffee Carafe & Red Tea Pitcher) beside the brass kettle spout */}
        <div
          className="kettle-spout-actions"
          style={DRINKS_HOTSPOTS.pourControls}
          data-debug-label="pour-coffee-tea"
        >
          <button
            type="button"
            id="obj-pour-espresso"
            className={`pour-vessel-obj coffee ${
              brewer.shotsRemaining > 0 && !kettleIsCold ? 'has-brew' : ''
            } ${guideTargetId === 'obj-pour-espresso' ? 'rim-guide' : ''}`}
            onClick={onPourEspresso}
            title="Pour hot dark-roast coffee into glass"
            aria-label={ui.coffeeLabel}
          >
            <img
              src={FOOD_ART.pourCoffee}
              alt=""
              className="pour-vessel-img"
              draggable={false}
            />
            <span className="hotspot-whisper">{ui.coffeeLabel}</span>
          </button>
          <button
            type="button"
            id="obj-pour-tea"
            className={`pour-vessel-obj tea ${
              brewer.shotsRemaining > 0 && !kettleIsCold ? 'has-brew' : ''
            } ${guideTargetId === 'obj-pour-tea' ? 'rim-guide' : ''}`}
            onClick={onPourTea}
            title="Pour amber Kampot red tea into glass"
            aria-label={ui.redTeaLabel}
          >
            <img
              src={FOOD_ART.pourTea}
              alt=""
              className="pour-vessel-img"
              draggable={false}
            />
            <span className="hotspot-whisper">{ui.redTeaLabel}</span>
          </button>
        </div>

        {/* 2. Woven Bamboo Steamer (Day 2+) */}
        <button
          type="button"
          id={steamer.portionsRemaining > 0 ? 'obj-steamer-scoop' : 'obj-steamer'}
          data-debug-label="bamboo-steamer"
          className={`hotspot-obj ${day < 2 ? 'quiet-locked' : ''} ${
            steamer.status === 'steaming' || (steamer.portionsRemaining > 0 && !steamerIsCold)
              ? 'rim-warm'
              : ''
          } ${
            steamer.status === 'steaming' || steamer.portionsRemaining > 0 || steamerConfirmArmed
              ? 'is-live-status'
              : ''
          } ${steamerConfirmArmed ? 'confirm-armed' : ''} ${
            guideTargetId === 'obj-steamer' || guideTargetId === 'obj-steamer-scoop'
              ? 'rim-guide'
              : ''
          }`}
          style={DRINKS_HOTSPOTS.steamer}
          disabled={day < 2}
          onClick={
            steamer.status === 'steaming'
              ? onStartSteam
              : steamer.portionsRemaining > 0
              ? onScoopRice
              : onStartSteam
          }
          title={
            day < 2
              ? 'Bamboo steamer unlocks Day 2'
              : steamer.status === 'steaming'
              ? ui.stillSteaming
              : steamer.portionsRemaining > 0
              ? 'Scoop warm steamed pandan rice onto bowl or plate (S)'
              : 'Tap to steam fresh pandan sticky rice (S)'
          }
          aria-label="Bamboo rice steamer"
        >
          {day >= 2 && (steamer.status === 'steaming' || (steamer.portionsRemaining > 0 && !steamerIsCold)) && (
            <div className={`plate-steam-plume ${steamer.status === 'steaming' ? 'heavy' : ''}`} aria-hidden="true">
              <span />
              <span />
            </div>
          )}
          {day >= 2 &&
            (steamer.status === 'steaming' ? (
              <div className="appliance-ring-badge">
                <svg viewBox="0 0 38 38" width="32" height="32" aria-hidden="true">
                  <circle cx="19" cy="19" r="16" className="mini-ring-bg" />
                  <circle
                    cx="19"
                    cy="19"
                    r="16"
                    className="mini-ring-fill pandan"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringCirc * (1 - steamPct / 100)}
                  />
                </svg>
                <span>{steamPct}%</span>
              </div>
            ) : (
              <span className={`hotspot-whisper ${steamerIsCold ? 'cold-cue' : ''}`}>
                {steamerConfirmArmed
                  ? ui.coldTapAgain
                  : steamer.portionsRemaining > 0
                  ? steamerIsCold
                    ? ui.coldScoopLabel(steamer.portionsRemaining)
                    : ui.scoopLabel(steamer.portionsRemaining)
                  : ui.steamLabel}{' '}
                <kbd className="whisper-kbd" aria-hidden="true">S</kbd>
              </span>
            ))}
        </button>

        {/* 3. Daily Special Quick-Info Marker (replaces duplicate service bell) */}
        <button
          type="button"
          data-debug-label="daily-special"
          className="hotspot-obj daily-special-prop-btn is-live-status"
          style={DRINKS_HOTSPOTS.serviceBell}
          onClick={onShowSpecialInfo}
          title={ui.dailySpecialLabel}
          aria-label={ui.dailySpecialLabel}
        >
          <span className="daily-special-prop-badge" aria-hidden="true">
            <Star size={14} fill="currentColor" />
          </span>
          <span className="hotspot-whisper">{ui.dailySpecialBtnLabel}</span>
        </button>

        {/* 4. Stacked Faceted Clear Glasses */}
        <button
          type="button"
          id="obj-glass-stack"
          data-debug-label="glass-stack"
          className={`hotspot-obj ${guideTargetId === 'obj-glass-stack' ? 'rim-guide' : ''}`}
          style={DRINKS_HOTSPOTS.glassStack}
          onClick={onPlaceGlass}
          title="Set a tall faceted street glass on the woven coaster"
          aria-label="Set a tall street glass"
        >
          <span className="hotspot-whisper">{ui.glassLabel}</span>
        </button>

        {/* 5. Condensed Milk / Palm-Cane Syrup Tin (One-Tap Exact Pour) */}
        <button
          type="button"
          id="obj-milk-pour"
          data-debug-label="milk-syrup-tin"
          className={`hotspot-obj ${inBand ? 'applied-glow' : ''} ${
            guideTargetId === 'obj-milk-pour' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.milkTin}
          onClick={onStartMilkPour}
          title="One tap pours the exact right amount into the green band"
          aria-label={isTeaMode ? 'Pour palm syrup' : 'Pour condensed milk'}
        >
          <span className="hotspot-whisper">{isTeaMode ? ui.syrupLabel : ui.milkLabel}</span>
        </button>

        {/* 6. Stainless Steel Crushed Ice Bucket */}
        <button
          type="button"
          id="obj-ice-bucket"
          data-debug-label="ice-bucket"
          className={`hotspot-obj ${glass.hasIce ? 'applied-glow' : ''} ${
            guideTargetId === 'obj-ice-bucket' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.iceBucket}
          onClick={onAddIce}
          title="Scoop glistening crushed ice into the glass"
          aria-label="Add crushed ice"
        >
          <span className="hotspot-whisper">{ui.iceLabel}</span>
        </button>

        {/* 7. Center Woven Coaster Mat & Large Live Glass */}
        <div
          className="plate-coaster-stage"
          style={DRINKS_HOTSPOTS.coasterGlass}
          data-debug-label="coaster-glass"
        >
          {glass.hasGlass ? (
            <div
              className={`plate-live-glass ${isComplete ? 'ready' : ''}`}
              onClick={() => {
                if (glass.espressoShots > 0 && glass.stirPct < 100) {
                  onStirCoffee(50);
                }
              }}
              onPointerDown={(e) => {
                if (isComplete) {
                  onStartDrag(
                    {
                      kind: 'drink',
                      label: isTeaMode ? 'Kampot Lime Tea' : 'Iced Milk Coffee',
                    },
                    e
                  );
                }
              }}
              title={
                glass.espressoShots > 0 && glass.stirPct < 100
                  ? 'Tap glass or bar spoon to swirl until smooth'
                  : 'Drink on coaster'
              }
            >
              <PaintedDrinkGlass
                glass={glass}
                targetBand={targetBand}
                isTeaMode={isTeaMode}
              />

              {showPerfectStamp && (
                <>
                  <span className="golden-ripple-ring" aria-hidden="true" />
                  <span className="perfect-pour-pop" role="status">
                    Perfect!
                  </span>
                </>
              )}

              {confirmDrinkServe && !isComplete && missingItems.length > 0 && (
                <span className="serve-missing-pill coaster-missing" role="status">
                  {ui.missingPrefix} {missingItems.join(', ')}
                </span>
              )}

              {isComplete ? (
                <button
                  type="button"
                  className="wood-serve-btn coaster-serve"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickServeDrink();
                  }}
                >
                  <HandPlatter size={14} aria-hidden="true" />
                  <span>{ui.serveBtn}</span>
                </button>
              ) : hasMainIngredients ? (
                <button
                  type="button"
                  className={`wood-serve-btn coaster-serve serve-anyway ${
                    confirmDrinkServe ? 'armed' : ''
                  }`}
                  onClick={handleDrinkServeAnywayTap}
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
              className={`hotspot-obj coaster-empty-hit ${
                guideTargetId === 'obj-glass-stack' ? 'rim-guide' : ''
              }`}
              onClick={onPlaceGlass}
              aria-label="Place tall glass on coaster"
            >
              <span className="hotspot-whisper">{ui.setGlassLabel}</span>
            </button>
          )}
        </div>

        {/* 8. Woven Basket of Glossy Green Kampot Limes */}
        <button
          type="button"
          id="obj-lime-basket"
          data-debug-label="lime-basket"
          className={`hotspot-obj ${glass.limeSqueezes > 0 ? 'is-live-status' : ''} ${
            guideTargetId === 'obj-lime-basket' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.limeBasket}
          onClick={onSqueezeLime}
          title="Squeeze fresh Kampot lime wedge into glass"
          aria-label="Squeeze fresh Kampot lime"
        >
          <span className="hotspot-whisper">
            {glass.limeSqueezes > 0 ? `${ui.limeLabel} ×${glass.limeSqueezes}` : ui.limeLabel}
          </span>
        </button>

        {/* 9. Tall Silver Bar Spoon on Saucer */}
        <button
          type="button"
          id="obj-stir-spoon"
          data-debug-label="bar-spoon"
          className={`hotspot-obj ${glass.stirPct >= 85 ? 'is-live-status' : ''} ${
            guideTargetId === 'obj-stir-spoon' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.barSpoon}
          onClick={() => onStirCoffee(50)}
          title="Swirl drink with the silver bar spoon"
          aria-label="Stir drink with bar spoon"
        >
          <span className="hotspot-whisper">
            {glass.stirPct >= 85 ? ui.blendedLabel : ui.stirLabel}
          </span>
        </button>

        {/* 10. Brushed Metal Rinse / Dump Cup */}
        <button
          type="button"
          id="obj-drink-trash"
          data-debug-label="drink-bin"
          className={`hotspot-obj hotspot-bin ${
            guideTargetId === 'obj-drink-trash' ? 'rim-guide' : ''
          }`}
          style={DRINKS_HOTSPOTS.rinseBin}
          disabled={!glass.hasGlass}
          onClick={onClearDrink}
          title="Pour out glass and start fresh"
          aria-label="Dump drink glass"
        >
          <span className="hotspot-whisper">{ui.binLabel}</span>
        </button>
    </section>
  );
}
