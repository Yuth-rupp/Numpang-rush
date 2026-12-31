import React, { useEffect, useRef, useState } from 'react';
import { HandPlatter, Scissors, Undo2, UtensilsCrossed } from 'lucide-react';
import { BOARD_HOTSPOTS } from '../data/counterHotspots';
import { PREP_INGREDIENTS } from '../data/culinaryCatalog';
import { FOOD_ART } from '../data/foodArtAssets';
import { getUi } from '../data/i18n';
import {
  evaluateBoardReadinessForCustomers,
  formatMissingItems,
} from '../engine/craftEvaluator';
import { GRAVY_COLD_WARMTH } from '../hooks/useAssembly';
import type {
  ActiveCustomer,
  ChoppableId,
  ChoppingTask,
  DragPayload,
  FoodBoardState,
  GameMode,
  GravyPotState,
  LanguageCode,
  PrepBinState,
  PrepIngredientId,
} from '../types/game';
import {
  ChoppableProduceSvg,
  DamascusCleaverSvg,
} from './FoodArtSvg';
import { PaintedLiveBoardDish } from './PaintedFoodArt';

interface CuttingAssemblyStationProps {
  day: number;
  mode: GameMode;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  bins: PrepBinState[];
  choppingTask: ChoppingTask | null;
  boards: FoodBoardState[];
  boardHistory: Array<FoodBoardState | null>;
  activeBoardIndex: number;
  gravyPot: GravyPotState;
  gravyConfirmArmed: boolean;
  activeDrag: DragPayload | null;
  guideTargetId: string | null;
  debugHotspots: boolean;
  onSelectBoard: (idx: number) => void;
  onUsePrepPan: (id: PrepIngredientId) => void;
  onStartChop: (id: ChoppableId) => void;
  onPerformCut: () => void;
  onPlaceBase: (base: 'baguette' | 'bowl' | 'plate' | 'noodle_bowl', idx: number) => void;
  onPlaceNoodles: () => void;
  onAddNbcVeggies: () => void;
  onGravyPotClick: () => void;
  onSplitBread: (idx: number) => void;
  onSpreadPateSwipe: (idx: number, delta: number) => void;
  onDrizzleSauce: (idx: number) => void;
  onDrizzleCoconut: (idx: number) => void;
  onWrapSandwich: (idx: number) => void;
  onUndoBoard: (idx: number) => void;
  onClearBoard: (idx: number) => void;
  onQuickServeBoard: (idx: number) => void;
  onShowToast: (msg: string, ms?: number) => void;
  onStartDrag: (payload: DragPayload, e: React.PointerEvent) => void;
}

const PAN_RECTS: Record<PrepIngredientId, { left: string; top: string; width: string; height: string }> = {
  pate: BOARD_HOTSPOTS.panPate,
  pickles: BOARD_HOTSPOTS.panPickles,
  herbs: BOARD_HOTSPOTS.panHerbs,
  chili: BOARD_HOTSPOTS.panChili,
  mango: BOARD_HOTSPOTS.panMango,
};

export function CuttingAssemblyStation({
  day,
  mode,
  language,
  upgrades,
  customers,
  bins,
  choppingTask,
  boards,
  boardHistory,
  activeBoardIndex,
  gravyPot,
  gravyConfirmArmed,
  activeDrag,
  guideTargetId,
  debugHotspots,
  onSelectBoard,
  onUsePrepPan,
  onStartChop,
  onPerformCut,
  onPlaceBase,
  onPlaceNoodles,
  onAddNbcVeggies,
  onGravyPotClick,
  onSplitBread,
  onSpreadPateSwipe,
  onDrizzleSauce,
  onDrizzleCoconut,
  onWrapSandwich,
  onUndoBoard,
  onClearBoard,
  onQuickServeBoard,
  onShowToast,
  onStartDrag,
}: CuttingAssemblyStationProps): React.ReactElement {
  const ui = getUi(language);
  const swipePosRef = useRef<{ x: number; boardIdx: number } | null>(null);
  const [confirmBoardIdx, setConfirmBoardIdx] = useState<number | null>(null);
  const confirmTimerRef = useRef<number | null>(null);

  const cleaverLevel = upgrades.damascus_cleaver || 0;
  const activeBoard = boards[activeBoardIndex] || boards[0];

  // Clear pending "Serve anyway" confirmation whenever boards change
  useEffect(() => {
    setConfirmBoardIdx(null);
    if (confirmTimerRef.current) {
      window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  }, [boards]);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, []);

  const handleServeAnywayTap = (idx: number, missingItems: string[]) => {
    if (confirmBoardIdx === idx) {
      setConfirmBoardIdx(null);
      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = null;
      }
      onQuickServeBoard(idx);
      return;
    }
    setConfirmBoardIdx(idx);
    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmBoardIdx(null);
      confirmTimerRef.current = null;
    }, 4500);
    onShowToast(ui.missingServeToast(formatMissingItems(missingItems)), 3200);
  };

  const canSauce =
    Boolean(activeBoard) &&
    ((activeBoard.base === 'baguette' && activeBoard.isSplit && !activeBoard.isWrapped) ||
      activeBoard.base === 'plate');
  const canWrap =
    Boolean(activeBoard) &&
    activeBoard.base === 'baguette' &&
    activeBoard.isSplit &&
    !activeBoard.isWrapped;
  const canCoconut = Boolean(activeBoard) && activeBoard.base === 'bowl';

  const sauceGuided = guideTargetId === `obj-sauce-bottle-${activeBoardIndex}`;
  const wrapGuided = guideTargetId === `obj-wrap-paper-${activeBoardIndex}`;
  const cocoGuided = guideTargetId === `obj-coconut-pitcher-${activeBoardIndex}`;
  const gravyGuided = guideTargetId === 'obj-gravy-pot';
  const noodlesGuided = guideTargetId === 'obj-nbc-noodles';
  const veggiesGuided = guideTargetId === 'obj-nbc-veggies';
  const gravyIsCold = gravyPot.ladlesRemaining > 0 && gravyPot.warmth < GRAVY_COLD_WARMTH;
  const gravyPct =
    gravyPot.status === 'simmering'
      ? Math.min(100, Math.round((gravyPot.elapsed / Math.max(1, gravyPot.duration)) * 100))
      : 0;
  const gravyRingCirc = 2 * Math.PI * 16;
  const canNbcPrep = Boolean(activeBoard) && activeBoard.base === 'noodle_bowl';

  return (
    <section
      className={`plate-station board-plate-station ${
        mode === 'cozy' ? 'is-cozy-mode' : ''
      } ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label="Cutting board and ingredient pans"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 1-5. Five Recessed Stainless Ingredient Pans directly over the painted food pans */}
        {bins.map((bin) => {
          const meta = PREP_INGREDIENTS[bin.id];
          const locked = meta.unlockDay > day;
          const isEmpty = !meta.unlimited && bin.portions <= 0;
          const fillRatio = meta.unlimited
            ? 1
            : Math.max(0, Math.min(1, bin.portions / Math.max(1, bin.maxPortions)));
          const emptyMaskHeightPct = Math.round((1 - fillRatio) * 78);
          const isGuided = guideTargetId === `obj-pan-${bin.id}`;

          return (
            <div
              key={bin.id}
              className={`pan-hotspot-wrap ${locked ? 'quiet-locked' : ''}`}
              style={PAN_RECTS[bin.id]}
              data-debug-label={`pan-${bin.id}`}
            >
              <button
                type="button"
                id={`obj-pan-${bin.id}`}
                className={`hotspot-obj pan-hotspot ${isEmpty ? 'pan-empty' : ''} ${
                  isGuided ? 'rim-guide' : ''
                }`}
                disabled={locked}
                onClick={() => onUsePrepPan(bin.id)}
                title={
                  locked
                    ? `Unlocks on Day ${meta.unlockDay}`
                    : `One tap adds ready ${meta.label}`
                }
                aria-label={`Add ${meta.label}`}
              >
                {/* Visual stock depletion: brushed stainless steel bottom shows as portions empty */}
                {!meta.unlimited && !locked && emptyMaskHeightPct > 0 && (
                  <span
                    className="pan-depletion-veil"
                    style={{ height: `${emptyMaskHeightPct}%` }}
                    aria-hidden="true"
                  />
                )}

                <span className="hotspot-whisper pan-name">{meta.short}</span>

                {!meta.unlimited && !locked && (
                  <span className={`pan-stock-num ${isEmpty ? 'ready-auto' : ''}`}>
                    {isEmpty ? '∞' : bin.portions}
                  </span>
                )}

                {!meta.unlimited && !locked && (bin.freshCutLeft || 0) > 0 && (
                  <span
                    className="pan-fresh-badge"
                    title={`Fresh-Cut bonus: +2¢ for next ${bin.freshCutLeft} portions`}
                  >
                    ✦{bin.freshCutLeft}
                  </span>
                )}
              </button>

              {!meta.unlimited && !locked && (
                <button
                  type="button"
                  className="pan-chop-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartChop(bin.id as ChoppableId);
                  }}
                  title={`Chop fresh ${meta.label}`}
                  aria-label={`Chop fresh ${meta.label}`}
                >
                  <span className="pan-chop-badge" aria-hidden="true">
                    <UtensilsCrossed size={13} />
                  </span>
                </button>
              )}
            </div>
          );
        })}

        {/* 6. Large Worn Teak Cutting Board Center Workspace */}
        <div
          className="plate-board-workspace"
          style={BOARD_HOTSPOTS.cuttingBoard}
          data-debug-label="cutting-board"
        >
          {cleaverLevel >= 1 && !choppingTask && (
            <div className="board-cleaver-prop" aria-hidden="true">
              <DamascusCleaverSvg />
            </div>
          )}

          {choppingTask ? (
            <button
              type="button"
              id="obj-chop-block"
              className={`plate-chop-zone ${
                guideTargetId === 'obj-chop-block' ? 'rim-guide' : ''
              }`}
              onClick={onPerformCut}
              aria-label={`Chop ${PREP_INGREDIENTS[choppingTask.ingredientId].label}`}
            >
              <ChoppableProduceSvg
                ingredientId={choppingTask.ingredientId}
                cutsDone={choppingTask.cutsDone}
                cutsRequired={choppingTask.cutsRequired}
              />
              <div className="plate-chop-prompt">
                <strong>{ui.tapToChop(PREP_INGREDIENTS[choppingTask.ingredientId].short)}</strong>
                <span className="chop-pips" aria-hidden="true">
                  {Array.from({ length: choppingTask.cutsRequired }).map((_, i) => (
                    <span
                      key={i}
                      className={`chop-pip ${i < choppingTask.cutsDone ? 'done' : ''}`}
                    />
                  ))}
                </span>
              </div>
            </button>
          ) : (
            <div className={`plate-boards-grid count-${boards.length}`}>
              {boards.map((board, idx) => {
                const isActive = idx === activeBoardIndex;
                const readiness = evaluateBoardReadinessForCustomers(board, idx, customers);
                const { isComplete, hasMainIngredients, missingItems } = readiness;
                const isConfirmArmed = confirmBoardIdx === idx;
                const canUndo = Boolean(boardHistory[idx]);
                const dropHint =
                  activeDrag?.kind === 'grill' || activeDrag?.kind === 'resting';
                const boardGuided = guideTargetId === `obj-board-${idx}`;
                const splitGuided = guideTargetId === `obj-board-split-${idx}`;
                const bowlGuided = guideTargetId === `obj-board-bowl-${idx}`;
                const noodleBowlGuided = guideTargetId === `obj-board-noodle-bowl-${idx}`;
                const plateGuided = guideTargetId === `obj-board-plate-${idx}`;
                const showWrapAnim =
                  board.isWrapped &&
                  board.wrappedAt &&
                  performance.now() - board.wrappedAt < 520;
                const showPopAnim =
                  !showWrapAnim &&
                  board.lastActionAt > 0 &&
                  performance.now() - board.lastActionAt < 280;

                return (
                  <div
                    key={idx}
                    id={`obj-board-${idx}`}
                    data-drop-board={idx}
                    className={`plate-board-slot ${isActive ? 'active' : ''} ${
                      dropHint ? 'drop-ready' : ''
                    } ${boardGuided ? 'rim-guide' : ''}`}
                    onClick={() => onSelectBoard(idx)}
                  >
                    {boards.length > 1 && (
                      <span className="board-idx-tag">#{idx + 1}</span>
                    )}

                    {!board.base ? (
                      <div className="board-empty-starters">
                        <button
                          type="button"
                          className="board-starter-obj kind-bread"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlaceBase('baguette', idx);
                          }}
                          title="Start fresh baguette directly (or toast on grill first for S-rank)"
                        >
                          <img
                            src={FOOD_ART.baguetteWhole}
                            alt=""
                            className="starter-painted-img"
                            draggable={false}
                          />
                          <span className="hotspot-whisper">{ui.breadLabel}</span>
                        </button>

                        {day >= 2 && (
                          <button
                            type="button"
                            id={`obj-board-bowl-${idx}`}
                            className={`board-starter-obj kind-bowl ${
                              bowlGuided ? 'rim-guide' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlaceBase('bowl', idx);
                            }}
                            title="Set Banana-Leaf Bowl for Mango Sticky Rice"
                          >
                            <img
                              src={FOOD_ART.mangoBowl}
                              alt=""
                              className="starter-painted-img"
                              draggable={false}
                            />
                            <span className="hotspot-whisper">{ui.leafBowlLabel}</span>
                          </button>
                        )}

                        {day >= 2 && (
                          <button
                            type="button"
                            id={`obj-board-noodle-bowl-${idx}`}
                            className={`board-starter-obj kind-noodle-bowl ${
                              noodleBowlGuided ? 'rim-guide' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlaceBase('noodle_bowl', idx);
                            }}
                            title="Set Ceramic Noodle Bowl for Num Banh Chok"
                          >
                            <img
                              src={FOOD_ART.noodleBowlEmpty}
                              alt=""
                              className="starter-painted-img"
                              draggable={false}
                            />
                            <span className="hotspot-whisper">{ui.noodleBowlLabel}</span>
                          </button>
                        )}

                        {day >= 3 && (
                          <button
                            type="button"
                            id={`obj-board-plate-${idx}`}
                            className={`board-starter-obj kind-plate ${
                              plateGuided ? 'rim-guide' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlaceBase('plate', idx);
                            }}
                            title="Set Ceramic Plate for Pork & Egg Rice"
                          >
                            <img
                              src={FOOD_ART.ricePlate}
                              alt=""
                              className="starter-painted-img"
                              draggable={false}
                            />
                            <span className="hotspot-whisper">{ui.ricePlateLabel}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="board-live-dish-wrap">
                        <div
                          id={`obj-board-split-${idx}`}
                          className={`board-food-target ${splitGuided ? 'rim-guide' : ''} ${
                            showWrapAnim ? 'wrap-pop-anim' : showPopAnim ? 'board-pop-anim' : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBoard(idx);
                            if (board.base === 'baguette' && !board.isSplit) {
                              onSplitBread(idx);
                            }
                          }}
                          onPointerDown={(e) => {
                            if (
                              board.base === 'baguette' &&
                              board.isSplit &&
                              board.pateSpread < 100 &&
                              !board.isWrapped
                            ) {
                              swipePosRef.current = { x: e.clientX, boardIdx: idx };
                            } else if (isComplete) {
                              onStartDrag(
                                {
                                  kind: 'board',
                                  slotIndex: idx,
                                  label:
                                    board.base === 'baguette'
                                      ? 'Num Pang'
                                      : board.base === 'bowl'
                                      ? 'Mango Rice'
                                      : board.base === 'noodle_bowl'
                                      ? 'Num Banh Chok'
                                      : 'Pork & Egg Rice',
                                },
                                e
                              );
                            }
                          }}
                          onPointerMove={(e) => {
                            if (swipePosRef.current && swipePosRef.current.boardIdx === idx) {
                              const dx = Math.abs(e.clientX - swipePosRef.current.x);
                              if (dx > 28) {
                                swipePosRef.current = null;
                                onSpreadPateSwipe(idx, 100);
                              }
                            }
                          }}
                          onPointerUp={() => {
                            swipePosRef.current = null;
                          }}
                        >
                          <PaintedLiveBoardDish board={board} />
                          {board.base === 'baguette' && !board.isSplit && (
                            <span className="board-slice-cue">
                              <Scissors size={12} aria-hidden="true" />
                              {ui.tapToSlice}
                            </span>
                          )}
                        </div>

                        {isConfirmArmed && !isComplete && missingItems.length > 0 && (
                          <div className="serve-missing-pill" role="status">
                            {ui.missingPrefix} {missingItems.join(', ')}
                          </div>
                        )}

                        <div
                          className="board-floating-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canUndo && (
                            <button
                              type="button"
                              className="wood-action-btn"
                              onClick={() => onUndoBoard(idx)}
                              title={ui.undoBtn}
                              aria-label={ui.undoBtn}
                            >
                              <Undo2 size={14} aria-hidden="true" />
                              <span>{ui.undoBtn}</span>
                            </button>
                          )}
                          {isComplete ? (
                            <button
                              type="button"
                              className="wood-serve-btn"
                              onClick={() => onQuickServeBoard(idx)}
                            >
                              <HandPlatter size={14} aria-hidden="true" />
                              <span>{ui.serveBtn}</span>
                            </button>
                          ) : hasMainIngredients ? (
                            <button
                              type="button"
                              className={`wood-serve-btn serve-anyway ${
                                isConfirmArmed ? 'armed' : ''
                              }`}
                              onClick={() => handleServeAnywayTap(idx, missingItems)}
                              title={`${ui.missingPrefix} ${missingItems.join(', ')}`}
                            >
                              <span>
                                {isConfirmArmed ? ui.confirmServeAnywayBtn : ui.serveAnywayBtn}
                              </span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 7. Amber Tuk Trey Garlic-Chili Sauce Bottle (painted bottom-left) */}
        <button
          type="button"
          id={`obj-sauce-bottle-${activeBoardIndex}`}
          data-debug-label="sauce-bottle"
          className={`hotspot-obj ${canSauce ? 'rim-warm' : 'quiet-idle'} ${
            activeBoard?.sauceDrizzled ? 'applied-glow' : ''
          } ${sauceGuided ? 'rim-guide' : ''}`}
          style={BOARD_HOTSPOTS.sauceBottle}
          onClick={() => {
            if (canSauce) onDrizzleSauce(activeBoardIndex);
          }}
          title="Drizzle house Tuk Trey garlic-chili sauce"
          aria-label="Drizzle Tuk Trey sauce"
        >
          <span className="hotspot-whisper">
            {activeBoard?.sauceDrizzled ? ui.saucedLabel : ui.sauceLabel}
          </span>
        </button>

        {/* 8. White Ceramic Coconut Cream Pitcher (painted lower-left) */}
        <button
          type="button"
          id={`obj-coconut-pitcher-${activeBoardIndex}`}
          data-debug-label="coconut-pitcher"
          className={`hotspot-obj ${canCoconut ? 'rim-warm' : 'quiet-idle'} ${
            activeBoard?.coconutDrizzled ? 'applied-glow' : ''
          } ${cocoGuided ? 'rim-guide' : ''}`}
          style={BOARD_HOTSPOTS.coconutPitcher}
          onClick={() => {
            if (canCoconut) onDrizzleCoconut(activeBoardIndex);
          }}
          title="Drizzle salted coconut cream onto Mango Sticky Rice"
          aria-label="Drizzle coconut cream"
        >
          <span className="hotspot-whisper">
            {activeBoard?.coconutDrizzled ? ui.creamedLabel : ui.coconutLabel}
          </span>
        </button>

        {/* 9. Brushed Steel Scrap Bin Cup (painted mid-right) */}
        <button
          type="button"
          id="obj-board-trash"
          data-debug-label="board-bin"
          className={`hotspot-obj hotspot-bin ${
            guideTargetId === 'obj-board-trash' ? 'rim-guide' : ''
          }`}
          style={BOARD_HOTSPOTS.scrapBin}
          disabled={!activeBoard?.base}
          onClick={() => onClearBoard(activeBoardIndex)}
          title="Clear active cutting board"
          aria-label="Clear cutting board"
        >
          <span className="hotspot-whisper">{ui.binLabel}</span>
        </button>

        {/* 10. Folded Kraft Wrapping Paper Stack (painted bottom-right) */}
        <button
          type="button"
          id={`obj-wrap-paper-${activeBoardIndex}`}
          data-debug-label="kraft-paper"
          className={`hotspot-obj ${canWrap ? 'rim-warm' : 'quiet-idle'} ${
            wrapGuided ? 'rim-guide' : ''
          }`}
          style={BOARD_HOTSPOTS.kraftPaper}
          onClick={() => {
            if (canWrap) onWrapSandwich(activeBoardIndex);
          }}
          title="Wrap finished Num Pang in Phnom Penh kraft paper"
          aria-label="Wrap sandwich in kraft paper"
        >
          <span className="hotspot-whisper">{ui.wrapLabel}</span>
        </button>

        {/* 11. Day 2+ Steaming Fish Curry Gravy Pot (Num Banh Chok) */}
        {day >= 2 && (
          <button
            type="button"
            id="obj-gravy-pot"
            data-debug-label="gravy-pot"
            className={`hotspot-obj nbc-prop-obj nbc-gravy-pot ${
              gravyPot.status === 'simmering' || (canNbcPrep && gravyPot.ladlesRemaining > 0)
                ? 'rim-warm'
                : ''
            } ${
              gravyPot.status === 'simmering' || gravyPot.ladlesRemaining > 0 || gravyConfirmArmed
                ? 'is-live-status'
                : ''
            } ${gravyConfirmArmed ? 'confirm-armed' : ''} ${
              gravyGuided ? 'rim-guide' : ''
            }`}
            style={BOARD_HOTSPOTS.gravyPot}
            onClick={onGravyPotClick}
            title="Simmer and ladle hot fish curry gravy onto Num Banh Chok"
            aria-label={ui.gravyPotLabel}
          >
            <img
              src={FOOD_ART.gravyPot}
              alt=""
              className="nbc-prop-img"
              draggable={false}
            />
            {(gravyPot.status === 'simmering' || (gravyPot.ladlesRemaining > 0 && !gravyIsCold)) && (
              <div
                className={`plate-steam-plume ${gravyPot.status === 'simmering' ? 'heavy' : ''}`}
                aria-hidden="true"
              >
                <span />
                <span />
              </div>
            )}
            {gravyPot.status === 'simmering' ? (
              <div className="appliance-ring-badge nbc-pot-ring">
                <svg viewBox="0 0 38 38" width="32" height="32" aria-hidden="true">
                  <circle cx="19" cy="19" r="16" className="mini-ring-bg" />
                  <circle
                    cx="19"
                    cy="19"
                    r="16"
                    className="mini-ring-fill"
                    strokeDasharray={gravyRingCirc}
                    strokeDashoffset={gravyRingCirc * (1 - gravyPct / 100)}
                  />
                </svg>
                <span>{gravyPct}%</span>
              </div>
            ) : (
              <span className={`hotspot-whisper ${gravyIsCold ? 'cold-cue' : ''}`}>
                {gravyConfirmArmed
                  ? ui.coldTapAgain
                  : gravyPot.ladlesRemaining > 0
                  ? gravyIsCold
                    ? ui.coldLadleLabel(gravyPot.ladlesRemaining)
                    : ui.ladleLabel(gravyPot.ladlesRemaining)
                  : ui.simmerLabel}
              </span>
            )}
          </button>
        )}

        {/* 12. Day 2+ Fresh Khmer Rice Noodles Basket (Num Banh Chok) */}
        {day >= 2 && (
          <button
            type="button"
            id="obj-nbc-noodles"
            data-debug-label="nbc-noodles"
            className={`hotspot-obj nbc-prop-obj ${
              canNbcPrep && !activeBoard.hasNoodles ? 'rim-warm' : 'quiet-idle'
            } ${noodlesGuided ? 'rim-guide' : ''}`}
            style={BOARD_HOTSPOTS.noodlesBasket}
            onClick={onPlaceNoodles}
            title="Add fresh rice noodles to Noodle Bowl"
            aria-label={ui.noodlesLabel}
          >
            <img
              src={FOOD_ART.nbcNoodlesBasket}
              alt=""
              className="nbc-prop-img"
              draggable={false}
            />
            <span className="hotspot-whisper">{ui.noodlesLabel}</span>
          </button>
        )}

        {/* 13. Day 2+ Fresh Herbs & Vegetables Tray (Num Banh Chok) */}
        {day >= 2 && (
          <button
            type="button"
            id="obj-nbc-veggies"
            data-debug-label="nbc-veggies"
            className={`hotspot-obj nbc-prop-obj ${
              canNbcPrep ? 'rim-warm' : 'quiet-idle'
            } ${veggiesGuided ? 'rim-guide' : ''}`}
            style={BOARD_HOTSPOTS.veggiesTray}
            onClick={onAddNbcVeggies}
            title="Add cucumber, bean sprouts, long beans, banana blossom & basil"
            aria-label={ui.veggiesLabel}
          >
            <img
              src={FOOD_ART.nbcVeggiesTray}
              alt=""
              className="nbc-prop-img"
              draggable={false}
            />
            <span className="hotspot-whisper">{ui.veggiesLabel}</span>
          </button>
        )}
    </section>
  );
}
