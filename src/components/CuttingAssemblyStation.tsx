import React, { useEffect, useRef, useState } from 'react';
import { HandPlatter, Scissors, Trash2, Undo2 } from 'lucide-react';
import { PREP_INGREDIENTS, type UnlockedCounterFeatures } from '../data/culinaryCatalog';
import { FOOD_ART } from '../data/foodArtAssets';
import { getUi } from '../data/i18n';
import {
  evaluateBoardReadinessForCustomers,
  formatMissingItems,
  getUnservedOrderItems,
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
  DishStepIconSvg,
} from './FoodArtSvg';
import { PaintedLiveBoardDish } from './PaintedFoodArt';

interface CuttingAssemblyStationProps {
  day: number;
  mode: GameMode;
  language: LanguageCode;
  upgrades: Record<string, number>;
  customers: ActiveCustomer[];
  selectedCustomerUid?: number | null;
  unlocked: UnlockedCounterFeatures;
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
  onUseCozyVeggies: () => void;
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

function getPanIconKey(id: PrepIngredientId): string {
  switch (id) {
    case 'pate':
      return 'pate';
    case 'pickles':
      return 'pickles';
    case 'herbs':
      return 'herbs';
    case 'chili':
      return 'chili';
    case 'mango':
      return 'mango';
  }
}

export function CuttingAssemblyStation({
  mode,
  language,
  customers,
  selectedCustomerUid = null,
  unlocked,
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
  onUseCozyVeggies,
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
  const hasGuide = Boolean(guideTargetId);

  const activeBoard = boards[activeBoardIndex] || boards[0];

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

  const getPanLabel = (id: PrepIngredientId): string => {
    switch (id) {
      case 'pate':
        return ui.pateShort;
      case 'pickles':
        return ui.picklesShort;
      case 'herbs':
        return ui.herbsShort;
      case 'chili':
        return ui.chiliShort;
      case 'mango':
        return ui.mangoShort;
    }
  };

  // Only show topping pans unlocked for the current day
  const visibleBins = bins.filter((bin) =>
    bin.id === 'mango' ? unlocked.hasMangoRice : true
  );

  // Determine whether active Cozy Num Pang / Bai Sach Chrouk order asks for No Chili
  const waitingCustomers = customers.filter((c) => c.status === 'waiting');
  const orderedWaiting =
    selectedCustomerUid !== null
      ? [...waitingCustomers].sort((a, b) =>
          a.uid === selectedCustomerUid ? -1 : b.uid === selectedCustomerUid ? 1 : 0
        )
      : waitingCustomers;
  let activeVeggieSkipLabel = '';
  for (const cust of orderedWaiting) {
    const match = getUnservedOrderItems(cust.order).find(
      (it) =>
        it.dishId === 'num_pang' ||
        it.dishId === 'num_pang_special' ||
        it.dishId === 'bai_sach_chrouk'
    );
    if (match) {
      const skips: string[] = [];
      if (match.modifiers.includes('no_chili')) skips.push(language === 'km' ? 'ម្ទេស' : 'Chili');
      if (match.modifiers.includes('no_pickles')) skips.push(language === 'km' ? 'ជ្រក់' : 'Pickles');
      if (match.modifiers.includes('no_herbs')) skips.push(language === 'km' ? 'ជី' : 'Herbs');
      if (skips.length > 0) {
        activeVeggieSkipLabel =
          language === 'km' ? `គ្មាន ${skips.join('/')}` : `No ${skips.join('/')}`;
      }
      break;
    }
  }

  const isCozy = mode === 'cozy';
  const showSauceBtn = !isCozy || unlocked.hasRicePlate;
  const showCoconutBtn = unlocked.hasMangoRice;
  const showWrapBtn = !isCozy;
  const showFinishRow = showSauceBtn || showCoconutBtn || showWrapBtn;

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
  const canNbcPrep = Boolean(activeBoard) && activeBoard.base === 'noodle_bowl';

  const starterCount =
    1 +
    (unlocked.hasMangoRice ? 1 : 0) +
    (unlocked.hasNumBanhChok ? 1 : 0) +
    (unlocked.hasRicePlate ? 1 : 0);

  const finishCount =
    (showSauceBtn ? 1 : 0) + (showCoconutBtn ? 1 : 0) + (showWrapBtn ? 1 : 0) + 1;

  const cozyPanCount = 2 + (unlocked.hasMangoRice ? 1 : 0);

  return (
    <section
      className={`wb-zone wb-zone-toppings ${
        isCozy ? 'is-cozy-mode' : ''
      } ${!showFinishRow ? 'has-expanded-board' : ''} ${
        unlocked.hasNumBanhChok ? 'has-nbc-row' : ''
      } ${debugHotspots ? 'debug-hotspots' : ''}`}
      aria-label={ui.groupToppings}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Row 1: Unlocked Ingredient Props (Cozy: Pâté Bowl + Veggie Tray [+ Mango]; Chef: Pâté, Pickles, Herbs, Chili [+ Mango]) */}
      {isCozy ? (
        <div className={`wb-row wb-grid cols-${cozyPanCount}`}>
          <button
            type="button"
            id="obj-pan-pate"
            data-debug-label="pan-pate"
            className={`wb-tile wb-pan-tile wb-prop-btn pan-pate ${
              guideTargetId === 'obj-pan-pate' ? 'rim-guide' : ''
            }`}
            onClick={() => onUsePrepPan('pate')}
            title="One tap spreads house liver pâté"
            aria-label={ui.pateShort}
          >
            <img
              src={FOOD_ART.pateBowl}
              alt=""
              className="wb-art-img wb-prop-img"
              draggable={false}
            />
            <span className="wb-label">{ui.pateShort}</span>
          </button>

          <button
            type="button"
            id="obj-pan-veggies"
            data-debug-label="pan-veggies"
            className={`wb-tile wb-pan-tile wb-prop-btn pan-veggies ${
              guideTargetId === 'obj-pan-veggies' ? 'rim-guide' : ''
            }`}
            onClick={onUseCozyVeggies}
            title="One tap adds pickles, herbs, and ticket-matched chili"
            aria-label={ui.cozyVeggiesShort}
          >
            <img
              src={FOOD_ART.veggieTray}
              alt=""
              className="wb-art-img wb-prop-img"
              draggable={false}
            />
            {activeVeggieSkipLabel && (
              <span className="veggie-mild-dot" title={activeVeggieSkipLabel} aria-hidden="true">
                {activeVeggieSkipLabel}
              </span>
            )}
            <span className="wb-label">{ui.cozyVeggiesShort}</span>
          </button>

          {unlocked.hasMangoRice && (
            <button
              type="button"
              id="obj-pan-mango"
              data-debug-label="pan-mango"
              className={`wb-tile wb-pan-tile wb-prop-btn pan-mango ${
                guideTargetId === 'obj-pan-mango' ? 'rim-guide' : ''
              }`}
              onClick={() => onUsePrepPan('mango')}
              title="One tap adds sweet Kampot mango"
              aria-label={ui.mangoShort}
            >
              <span className="wb-pan-icon" aria-hidden="true">
                <DishStepIconSvg iconKey="mango" />
              </span>
              <span className="wb-label">{ui.mangoShort}</span>
            </button>
          )}
        </div>
      ) : (
        <div className={`wb-row wb-grid cols-${visibleBins.length}`}>
          {visibleBins.map((bin) => {
            const meta = PREP_INGREDIENTS[bin.id];
            const isEmpty = !meta.unlimited && bin.portions <= 0;
            const isGuided = guideTargetId === `obj-pan-${bin.id}`;
            const isToggleable =
              bin.id === 'pickles' || bin.id === 'herbs' || bin.id === 'chili';
            const addedCount =
              isToggleable && activeBoard?.base ? activeBoard.counts[bin.id] || 0 : 0;
            const isAdded = addedCount > 0;

            return (
              <button
                key={bin.id}
                type="button"
                id={`obj-pan-${bin.id}`}
                data-debug-label={`pan-${bin.id}`}
                className={`wb-tile wb-pan-tile wb-prop-btn pan-${bin.id} ${
                  isEmpty ? 'pan-empty' : ''
                } ${isAdded ? 'is-added' : ''} ${isGuided ? 'rim-guide' : ''}`}
                onClick={() => onUsePrepPan(bin.id)}
                title={
                  isAdded
                    ? `Tap again to remove ${meta.label}`
                    : `One tap adds ready ${meta.label}`
                }
                aria-label={isAdded ? `Remove ${meta.label}` : `Add ${meta.label}`}
                aria-pressed={isToggleable ? isAdded : undefined}
              >
                {isAdded && (
                  <span className="wb-added-pill" aria-hidden="true">
                    {addedCount > 1 ? `×${addedCount}` : '✓'}
                  </span>
                )}
                {bin.id === 'pate' ? (
                  <img
                    src={FOOD_ART.pateBowl}
                    alt=""
                    className="wb-art-img wb-prop-img"
                    draggable={false}
                  />
                ) : (
                  <span className="wb-pan-icon" aria-hidden="true">
                    <DishStepIconSvg iconKey={getPanIconKey(bin.id)} />
                  </span>
                )}
                <span className="wb-label">{getPanLabel(bin.id)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Row 2: Painted Wooden Cutting Board Workspace */}
      <div className="wb-row wb-board-stage" data-debug-label="cutting-board">
        <img
          src={FOOD_ART.cuttingBoard}
          alt=""
          className="wb-board-bg-art"
          draggable={false}
        />
        {choppingTask ? (
          <button
            type="button"
            id="obj-chop-block"
            className={`wb-chop-zone ${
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
            <span className="wb-label">
              {ui.tapToChop(PREP_INGREDIENTS[choppingTask.ingredientId].short)}
            </span>
          </button>
        ) : (
          <div className={`wb-boards-grid count-${boards.length}`}>
            {boards.map((board, idx) => {
              const isActive = idx === activeBoardIndex;
              const readiness = evaluateBoardReadinessForCustomers(board, idx, customers, mode);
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
                  className={`wb-board-slot ${isActive ? 'active' : ''} ${
                    dropHint ? 'drop-ready' : ''
                  } ${boardGuided ? 'rim-guide' : ''}`}
                  onClick={() => onSelectBoard(idx)}
                >
                  {!board.base ? (
                    <div className={`wb-starters-grid cols-${starterCount}`}>
                      <button
                        type="button"
                        className="wb-starter-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlaceBase('baguette', idx);
                        }}
                        title="Start baguette on board"
                        aria-label={ui.breadLabel}
                      >
                        <img
                          src={FOOD_ART.baguetteWhole}
                          alt=""
                          className="wb-starter-img"
                          draggable={false}
                        />
                        <span className="wb-label">{ui.breadLabel}</span>
                      </button>

                      {unlocked.hasMangoRice && (
                        <button
                          type="button"
                          id={`obj-board-bowl-${idx}`}
                          className={`wb-starter-btn ${bowlGuided ? 'rim-guide' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlaceBase('bowl', idx);
                          }}
                          title="Set Banana-Leaf Bowl for Mango Sticky Rice"
                          aria-label={ui.leafBowlLabel}
                        >
                          <img
                            src={FOOD_ART.mangoBowl}
                            alt=""
                            className="wb-starter-img"
                            draggable={false}
                          />
                          <span className="wb-label">{ui.leafBowlLabel}</span>
                        </button>
                      )}

                      {unlocked.hasNumBanhChok && (
                        <button
                          type="button"
                          id={`obj-board-noodle-bowl-${idx}`}
                          className={`wb-starter-btn ${noodleBowlGuided ? 'rim-guide' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlaceBase('noodle_bowl', idx);
                          }}
                          title="Set Ceramic Noodle Bowl for Num Banh Chok"
                          aria-label={ui.noodleBowlLabel}
                        >
                          <img
                            src={FOOD_ART.noodleBowlEmpty}
                            alt=""
                            className="wb-starter-img"
                            draggable={false}
                          />
                          <span className="wb-label">{ui.noodleBowlLabel}</span>
                        </button>
                      )}

                      {unlocked.hasRicePlate && (
                        <button
                          type="button"
                          id={`obj-board-plate-${idx}`}
                          className={`wb-starter-btn ${plateGuided ? 'rim-guide' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlaceBase('plate', idx);
                          }}
                          title="Set Ceramic Plate for Pork & Egg Rice"
                          aria-label={ui.ricePlateLabel}
                        >
                          <img
                            src={FOOD_ART.ricePlate}
                            alt=""
                            className="wb-starter-img"
                            draggable={false}
                          />
                          <span className="wb-label">{ui.ricePlateLabel}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="wb-live-board-row">
                      <button
                        type="button"
                        id={`obj-board-split-${idx}`}
                        className={`wb-live-dish-btn ${splitGuided ? 'rim-guide' : ''} ${
                          showWrapAnim
                            ? 'wrap-pop-anim'
                            : showPopAnim
                            ? 'board-pop-anim'
                            : ''
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBoard(idx);
                          if (board.base === 'baguette' && !board.isSplit) {
                            onSplitBread(idx);
                          } else if (isComplete) {
                            onQuickServeBoard(idx);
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
                        aria-label={
                          board.base === 'baguette' && !board.isSplit
                            ? ui.tapToSlice
                            : 'Active dish on board'
                        }
                      >
                        <PaintedLiveBoardDish board={board} />
                        {board.base === 'baguette' && !board.isSplit && (
                          <span className="wb-slice-cue">
                            <Scissors size={13} aria-hidden="true" />
                            <span>{ui.tapToSlice}</span>
                          </span>
                        )}
                      </button>

                      {/* Non-overlapping sibling action buttons beside the live dish */}
                      {(canUndo || isComplete || hasMainIngredients || (!showFinishRow && board.base)) && (
                        <div className="wb-board-actions">
                          {canUndo && (
                            <button
                              type="button"
                              className="wb-action-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUndoBoard(idx);
                              }}
                              title={ui.undoBtn}
                              aria-label={ui.undoBtn}
                            >
                              <Undo2 size={15} aria-hidden="true" />
                            </button>
                          )}
                          {!showFinishRow && board.base && (
                            <button
                              type="button"
                              id={idx === activeBoardIndex ? 'obj-board-trash' : undefined}
                              className={`wb-action-btn wb-bin-btn ${
                                idx === activeBoardIndex && guideTargetId === 'obj-board-trash'
                                  ? 'rim-guide'
                                  : ''
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onClearBoard(idx);
                              }}
                              title="Clear active cutting board"
                              aria-label="Clear cutting board"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
                          {!isCozy && isComplete ? (
                            <button
                              type="button"
                              className="wb-serve-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickServeBoard(idx);
                              }}
                            >
                              <HandPlatter size={15} aria-hidden="true" />
                              <span>{ui.serveBtn}</span>
                            </button>
                          ) : !isCozy && hasMainIngredients ? (
                            <button
                              type="button"
                              className={`wb-serve-btn serve-anyway ${
                                isConfirmArmed ? 'armed' : ''
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleServeAnywayTap(idx, missingItems);
                              }}
                              title={`${ui.missingPrefix} ${missingItems.join(', ')}`}
                            >
                              <span>
                                {isConfirmArmed ? ui.confirmServeAnywayBtn : ui.serveAnywayBtn}
                              </span>
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Row 3 (Day 2+ ONLY when Num Banh Chok is unlocked): Gravy Pot, Rice Noodles, Veg & Herbs */}
      {unlocked.hasNumBanhChok && (
        <div className="wb-row wb-grid cols-3">
          <button
            type="button"
            id="obj-gravy-pot"
            data-debug-label="gravy-pot"
            className={`wb-tile wb-nbc-tile ${
              !hasGuide &&
              (gravyPot.status === 'simmering' || (canNbcPrep && gravyPot.ladlesRemaining > 0))
                ? 'rim-warm'
                : ''
            } ${gravyConfirmArmed ? 'confirm-armed' : ''} ${
              gravyGuided ? 'rim-guide' : ''
            }`}
            onClick={onGravyPotClick}
            title="Simmer and ladle hot fish curry gravy onto Num Banh Chok"
            aria-label={ui.gravyPotLabel}
          >
            {((gravyPot.status === 'simmering') ||
              (gravyPot.ladlesRemaining > 0 && !gravyIsCold)) && (
              <div className="prop-hot-fx" aria-hidden="true">
                <span className="prop-steam-wisp w1" />
                <span className="prop-steam-wisp w2" />
              </div>
            )}
            <img
              src={FOOD_ART.gravyPot}
              alt=""
              className="wb-art-img"
              draggable={false}
            />
            <span className={`wb-label ${gravyIsCold ? 'cold-cue' : ''}`}>
              {gravyPot.status === 'simmering'
                ? `${gravyPct}%`
                : gravyConfirmArmed
                ? ui.coldTapAgain
                : gravyPot.ladlesRemaining > 0
                ? gravyIsCold
                  ? ui.coldLadleLabel(gravyPot.ladlesRemaining)
                  : ui.ladleLabel(gravyPot.ladlesRemaining)
                : ui.simmerLabel}
            </span>
          </button>

          <button
            type="button"
            id="obj-nbc-noodles"
            data-debug-label="nbc-noodles"
            className={`wb-tile wb-nbc-tile ${
              !hasGuide && canNbcPrep && !activeBoard?.hasNoodles ? 'rim-warm' : ''
            } ${noodlesGuided ? 'rim-guide' : ''}`}
            onClick={onPlaceNoodles}
            title="Add fresh rice noodles to Noodle Bowl"
            aria-label={ui.noodlesLabel}
          >
            <img
              src={FOOD_ART.nbcNoodlesBasket}
              alt=""
              className="wb-art-img"
              draggable={false}
            />
            <span className="wb-label">{ui.noodlesLabel}</span>
          </button>

          <button
            type="button"
            id="obj-nbc-veggies"
            data-debug-label="nbc-veggies"
            className={`wb-tile wb-nbc-tile ${
              !hasGuide && canNbcPrep ? 'rim-warm' : ''
            } ${veggiesGuided ? 'rim-guide' : ''}`}
            onClick={onAddNbcVeggies}
            title="Add cucumber, bean sprouts, long beans, banana blossom & basil"
            aria-label={ui.veggiesLabel}
          >
            <img
              src={FOOD_ART.nbcVeggiesTray}
              alt=""
              className="wb-art-img"
              draggable={false}
            />
            <span className="wb-label">{ui.veggiesLabel}</span>
          </button>
        </div>
      )}

      {/* Row 4: Finish & Tools (only shown when unlocked/needed for current mode & day) */}
      {showFinishRow && (
        <div className={`wb-row wb-grid cols-${finishCount}`}>
          {showSauceBtn && (
            <button
              type="button"
              id={`obj-sauce-bottle-${activeBoardIndex}`}
              data-debug-label="sauce-bottle"
              className={`wb-tile wb-finish-tile ${
                !hasGuide && canSauce ? 'rim-warm' : ''
              } ${activeBoard?.sauceDrizzled ? 'applied-glow' : ''} ${
                sauceGuided ? 'rim-guide' : ''
              }`}
              onClick={() => {
                if (canSauce) onDrizzleSauce(activeBoardIndex);
              }}
              title="Drizzle house Tuk Trey garlic-chili sauce"
              aria-label="Drizzle Tuk Trey sauce"
            >
              <span className="wb-pan-icon" aria-hidden="true">
                <DishStepIconSvg iconKey="sauce" />
              </span>
              <span className="wb-label">
                {activeBoard?.sauceDrizzled ? ui.saucedLabel : ui.sauceLabel}
              </span>
            </button>
          )}

          {showCoconutBtn && (
            <button
              type="button"
              id={`obj-coconut-pitcher-${activeBoardIndex}`}
              data-debug-label="coconut-pitcher"
              className={`wb-tile wb-finish-tile ${
                !hasGuide && canCoconut ? 'rim-warm' : ''
              } ${activeBoard?.coconutDrizzled ? 'applied-glow' : ''} ${
                cocoGuided ? 'rim-guide' : ''
              }`}
              onClick={() => {
                if (canCoconut) onDrizzleCoconut(activeBoardIndex);
              }}
              title="Drizzle salted coconut cream onto Mango Sticky Rice"
              aria-label="Drizzle coconut cream"
            >
              <span className="wb-pan-icon" aria-hidden="true">
                <DishStepIconSvg iconKey="coconut" />
              </span>
              <span className="wb-label">
                {activeBoard?.coconutDrizzled ? ui.creamedLabel : ui.coconutLabel}
              </span>
            </button>
          )}

          {showWrapBtn && (
            <button
              type="button"
              id={`obj-wrap-paper-${activeBoardIndex}`}
              data-debug-label="kraft-paper"
              className={`wb-tile wb-finish-tile ${
                !hasGuide && canWrap ? 'rim-warm' : ''
              } ${wrapGuided ? 'rim-guide' : ''}`}
              onClick={() => {
                if (canWrap) onWrapSandwich(activeBoardIndex);
              }}
              title="Wrap finished Num Pang in Phnom Penh kraft paper"
              aria-label="Wrap sandwich in kraft paper"
            >
              <span className="wb-pan-icon" aria-hidden="true">
                <DishStepIconSvg iconKey="wrap" />
              </span>
              <span className="wb-label">{ui.wrapLabel}</span>
            </button>
          )}

          <button
            type="button"
            id="obj-board-trash"
            data-debug-label="board-bin"
            className={`wb-tile wb-bin-btn ${
              guideTargetId === 'obj-board-trash' ? 'rim-guide' : ''
            }`}
            disabled={!activeBoard?.base}
            onClick={() => onClearBoard(activeBoardIndex)}
            title="Clear active cutting board"
            aria-label="Clear cutting board"
          >
            <Trash2 size={16} aria-hidden="true" />
            <span className="wb-label">{ui.binLabel}</span>
          </button>
        </div>
      )}
    </section>
  );
}
