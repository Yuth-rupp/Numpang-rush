import React from 'react';
import { FOOD_ART } from '../data/foodArtAssets';
import type {
  DishId,
  DrinkGlassState,
  FoodBoardState,
  GrillItemType,
} from '../types/game';

/**
 * Painted grill food with live cooking progression:
 * - Pork crossfades smoothly from raw lemongrass marinade -> caramelized charcoal glaze,
 *   adds honey-gold specular sheen when glazed, and darkens realistically if over-charred.
 * - Baguette warms from pale crust -> crackly golden -> smoky char.
 * - Egg crisps from soft raw sheen -> golden lacy blistered edges.
 */
export function PaintedGrillItem({
  type,
  progress,
  glazed = false,
}: {
  type: GrillItemType;
  progress: number;
  glazed?: boolean;
}): React.ReactElement {
  const p = Math.max(0, Math.min(140, progress));

  if (type === 'pork') {
    const cookedMix = Math.max(0, Math.min(1, (p - 12) / 62));
    const charAmt = p > 92 ? Math.min(1, (p - 92) / 36) : 0;
    const brightness = 1 - charAmt * 0.56 + (glazed && charAmt < 0.4 ? 0.07 : 0);
    const saturate = 1 - charAmt * 0.52 + (glazed ? 0.18 : 0);
    const contrast = 1 + charAmt * 0.34;

    return (
      <div
        className={`painted-grill-food kind-pork ${glazed ? 'is-glazed' : ''}`}
        style={{ filter: `brightness(${brightness.toFixed(2)}) saturate(${saturate.toFixed(2)}) contrast(${contrast.toFixed(2)})` }}
      >
        <img
          src={FOOD_ART.porkRaw}
          alt=""
          className="painted-layer base"
          style={{ opacity: Math.max(0, 1 - cookedMix * 0.92) }}
          draggable={false}
        />
        <img
          src={FOOD_ART.porkGrill}
          alt=""
          className="painted-layer overlay"
          style={{ opacity: cookedMix }}
          draggable={false}
        />
      </div>
    );
  }

  if (type === 'baguette') {
    const toastMix = Math.max(0, Math.min(1, p / 68));
    const charAmt = p > 95 ? Math.min(1, (p - 95) / 35) : 0;
    const brightness = 1.15 - toastMix * 0.14 - charAmt * 0.58;
    const saturate = 0.72 + toastMix * 0.36 - charAmt * 0.48;
    const contrast = 0.92 + toastMix * 0.12 + charAmt * 0.32;

    return (
      <div
        className="painted-grill-food kind-baguette"
        style={{ filter: `brightness(${brightness.toFixed(2)}) saturate(${saturate.toFixed(2)}) contrast(${contrast.toFixed(2)})` }}
      >
        <img
          src={FOOD_ART.baguetteWhole}
          alt=""
          className="painted-layer base"
          draggable={false}
        />
      </div>
    );
  }

  // Skillet crispy egg
  const crispMix = Math.max(0, Math.min(1, p / 65));
  const charAmt = p > 98 ? Math.min(1, (p - 98) / 32) : 0;
  const brightness = 1.08 - crispMix * 0.06 - charAmt * 0.52;
  const saturate = 0.72 + crispMix * 0.34 - charAmt * 0.42;

  return (
    <div
      className="painted-grill-food kind-egg"
      style={{
        opacity: 0.78 + crispMix * 0.22,
        filter: `brightness(${brightness.toFixed(2)}) saturate(${saturate.toFixed(2)})`,
      }}
    >
      <img
        src={FOOD_ART.eggSkillet}
        alt=""
        className="painted-layer base"
        draggable={false}
      />
    </div>
  );
}

/** Mini painted cutout sitting on the wire warming / resting rack */
export function PaintedRestingChip({
  type,
  appearance,
}: {
  type: GrillItemType;
  appearance: 'under' | 'golden' | 'charred';
}): React.ReactElement {
  const src =
    type === 'pork'
      ? appearance === 'under'
        ? FOOD_ART.porkRaw
        : FOOD_ART.porkGrill
      : type === 'baguette'
      ? FOOD_ART.baguetteWhole
      : FOOD_ART.eggSkillet;

  const filter =
    appearance === 'charred'
      ? 'brightness(0.54) contrast(1.25)'
      : appearance === 'under'
      ? 'brightness(1.08) saturate(0.8)'
      : undefined;

  return (
    <img
      src={src}
      alt=""
      className="painted-rack-thumb"
      style={filter ? { filter } : undefined}
      draggable={false}
    />
  );
}

/**
 * Painted live assembly dish on the worn teak cutting board.
 * Dynamically composes painted bases, grilled proteins, eggs, toppings,
 * sauces, and kraft-paper wrap step by step.
 */
export function PaintedLiveBoardDish({
  board,
}: {
  board: FoodBoardState;
}): React.ReactElement | null {
  if (!board.base) return null;

  // =========================================================================
  // 1. NUM PANG & ROYAL SPECIAL NUM PANG
  // =========================================================================
  if (board.base === 'baguette') {
    if (board.isWrapped) {
      return (
        <div className="painted-board-dish kind-wrapped">
          <img
            src={FOOD_ART.numpangWrapped}
            alt="Wrapped Num Pang"
            className="board-dish-img"
            draggable={false}
          />
        </div>
      );
    }

    if (!board.isSplit) {
      const toastFilter =
        !board.baseToasted
          ? 'brightness(1.12) saturate(0.76)'
          : board.baseToastScore < 0.45
          ? 'brightness(0.58) contrast(1.22)'
          : undefined;
      return (
        <div className="painted-board-dish kind-baguette">
          <img
            src={FOOD_ART.baguetteWhole}
            alt="Cambodian baguette"
            className="board-dish-img"
            style={toastFilter ? { filter: toastFilter } : undefined}
            draggable={false}
          />
        </div>
      );
    }

    // Sliced open baguette with progressive painted fillings
    const pickles = board.counts.pickles || 0;
    const herbs = board.counts.herbs || 0;
    const chili = board.counts.chili || 0;
    const pateOpacity = Math.min(1, board.pateSpread / 100);

    return (
      <div className="painted-board-dish kind-open-numpang">
        <img
          src={FOOD_ART.numpangOpen}
          alt="Sliced Num Pang"
          className="board-dish-img"
          draggable={false}
        />

        {/* Pork liver pâté brushstroke spread inside the split baguette */}
        {board.pateSpread > 0 && (
          <div
            className="dish-pate-smear"
            style={{ opacity: 0.42 + pateOpacity * 0.56 }}
            aria-hidden="true"
          />
        )}

        {/* Grilled lemongrass pork slices layered inside */}
        {board.porkSlices.length >= 1 && (
          <img
            src={
              board.porkSlices[0].appearance === 'under'
                ? FOOD_ART.porkRaw
                : FOOD_ART.porkGrill
            }
            alt=""
            className="dish-topping-pork slot-1"
            draggable={false}
          />
        )}
        {board.porkSlices.length >= 2 && (
          <img
            src={
              board.porkSlices[1].appearance === 'under'
                ? FOOD_ART.porkRaw
                : FOOD_ART.porkGrill
            }
            alt=""
            className="dish-topping-pork slot-2"
            draggable={false}
          />
        )}

        {/* Optional crispy skillet egg */}
        {board.hasEgg && (
          <img
            src={FOOD_ART.eggSkillet}
            alt=""
            className="dish-topping-egg on-bread"
            draggable={false}
          />
        )}

        {/* Painterly shaded garnish overlays (pickles, cucumber & herbs, chili, amber sauce) */}
        {(pickles > 0 || herbs > 0 || chili > 0 || board.sauceDrizzled) && (
          <svg
            className="dish-garnish-svg"
            viewBox="0 0 240 160"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="npCarrot" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffb347" />
                <stop offset="55%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#c2410c" />
              </linearGradient>
              <linearGradient id="npDaikon" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fffdf4" />
                <stop offset="65%" stopColor="#f5e3b8" />
                <stop offset="100%" stopColor="#d9ba7c" />
              </linearGradient>
              <radialGradient id="npCuke" cx="38%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="62%" stopColor="#86efac" />
                <stop offset="100%" stopColor="#22c55e" />
              </radialGradient>
              <linearGradient id="npHerb" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="55%" stopColor="#16a34a" />
                <stop offset="100%" stopColor="#14532d" />
              </linearGradient>
              <radialGradient id="npChili" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ff6b6b" />
                <stop offset="55%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
              </radialGradient>
            </defs>

            {herbs > 0 && (
              <g>
                {/* Layered crisp cucumber coins with dark rind, pale flesh & seed center */}
                {[
                  { cx: 78, cy: 96, r: -14 },
                  { cx: 128, cy: 86, r: -16 },
                  { cx: 168, cy: 73, r: -14 },
                ].map((c, i) => (
                  <g key={i} transform={`translate(${c.cx} ${c.cy}) rotate(${c.r})`}>
                    <ellipse cx="1" cy="2.2" rx="15.5" ry="7.6" fill="rgba(20,9,3,0.34)" />
                    <ellipse cx="0" cy="0" rx="15" ry="7.2" fill="url(#npCuke)" stroke="#14532d" strokeWidth="1.9" />
                    <ellipse cx="0" cy="-0.4" rx="8.5" ry="3.6" fill="#ecfccb" opacity="0.82" />
                    <circle cx="-3.5" cy="-0.5" r="0.9" fill="#a3e635" />
                    <circle cx="0" cy="0.4" r="0.9" fill="#a3e635" />
                    <circle cx="3.8" cy="-0.4" r="0.9" fill="#a3e635" />
                  </g>
                ))}
                {/* Veined fresh cilantro sprigs */}
                <path
                  d="M90 66 C95 51 113 51 115 62 C125 56 132 66 121 73 C109 76 94 74 90 66 Z"
                  fill="url(#npHerb)"
                  stroke="#14532d"
                  strokeWidth="1"
                />
                <path d="M95 67 Q108 63 119 67" stroke="#bbf7d0" strokeWidth="0.9" fill="none" opacity="0.7" />
                <path
                  d="M141 59 C148 46 164 46 165 57 C174 52 181 62 170 69 C158 72 144 67 141 59 Z"
                  fill="url(#npHerb)"
                  stroke="#14532d"
                  strokeWidth="1"
                />
                <path d="M147 61 Q159 57 169 62" stroke="#bbf7d0" strokeWidth="0.9" fill="none" opacity="0.7" />
              </g>
            )}

            {pickles > 0 && (
              <g>
                {/* Glossy pickled carrot & papaya julienne ribbons with warm under-shadow */}
                <path d="M55 84 Q92 68 134 78" stroke="rgba(34,14,4,0.34)" strokeWidth="6" strokeLinecap="round" fill="none" />
                <path d="M55 82 Q92 66 134 76" stroke="url(#npCarrot)" strokeWidth="4.6" strokeLinecap="round" fill="none" />
                <path d="M62 80 Q93 66 126 73" stroke="#ffedd5" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.75" />

                <path d="M72 91 Q114 75 162 81" stroke="rgba(34,14,4,0.3)" strokeWidth="5.2" strokeLinecap="round" fill="none" />
                <path d="M72 89 Q114 73 162 79" stroke="url(#npDaikon)" strokeWidth="3.8" strokeLinecap="round" fill="none" />

                <path d="M95 69 Q138 56 179 66" stroke="rgba(34,14,4,0.3)" strokeWidth="5.6" strokeLinecap="round" fill="none" />
                <path d="M95 67 Q138 54 179 64" stroke="url(#npCarrot)" strokeWidth="4.2" strokeLinecap="round" fill="none" />
                <path d="M104 64 Q138 54 170 61" stroke="#ffedd5" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.7" />

                {pickles >= 2 && (
                  <>
                    <path d="M62 72 Q108 58 150 66" stroke="url(#npDaikon)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                    <path d="M112 88 Q154 74 190 76" stroke="url(#npCarrot)" strokeWidth="4.1" strokeLinecap="round" fill="none" />
                  </>
                )}
              </g>
            )}

            {chili > 0 && (
              <g>
                {[
                  { cx: 98, cy: 76, r: 5 },
                  { cx: 146, cy: 68, r: 5 },
                  { cx: 122, cy: 84, r: 4.5 },
                  ...(chili >= 2
                    ? [
                        { cx: 76, cy: 86, r: 4.6 },
                        { cx: 166, cy: 62, r: 4.6 },
                      ]
                    : []),
                ].map((ch, i) => (
                  <g key={i}>
                    <circle cx={ch.cx + 1} cy={ch.cy + 1.6} r={ch.r} fill="rgba(20,8,3,0.42)" />
                    <circle cx={ch.cx} cy={ch.cy} r={ch.r} fill="url(#npChili)" stroke="#7f1d1d" strokeWidth="1.1" />
                    <circle cx={ch.cx} cy={ch.cy} r={ch.r * 0.42} fill="#fef08a" />
                    <circle cx={ch.cx - 1.4} cy={ch.cy - 1.5} r={1.1} fill="#ffffff" opacity="0.72" />
                  </g>
                ))}
              </g>
            )}

            {board.sauceDrizzled && (
              <g>
                <path
                  d="M65 88 C88 70, 106 96, 128 76 C148 60, 166 84, 187 66"
                  stroke="rgba(42,14,4,0.42)"
                  strokeWidth="5.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M65 86 C88 68, 106 94, 128 74 C148 58, 166 82, 187 64"
                  stroke="#d97706"
                  strokeWidth="4.0"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.92"
                />
                <path
                  d="M68 84 C88 68, 106 92, 128 73 C148 57, 165 80, 184 63"
                  stroke="#fef3c7"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.78"
                />
              </g>
            )}
          </svg>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. KAMPOT MANGO STICKY RICE (Banana-Leaf Bowl)
  // =========================================================================
  if (board.base === 'bowl') {
    const mangoCount = board.counts.mango || 0;
    const isComplete = board.hasRice && mangoCount > 0 && board.coconutDrizzled;

    if (isComplete) {
      return (
        <div className="painted-board-dish kind-mango">
          <img
            src={FOOD_ART.mangoFinished}
            alt="Kampot Mango Sticky Rice"
            className="board-dish-img"
            draggable={false}
          />
        </div>
      );
    }

    return (
      <div className="painted-board-dish kind-mango">
        <img
          src={FOOD_ART.mangoBowl}
          alt="Banana-leaf sticky rice bowl"
          className="board-dish-img"
          style={
            !board.hasRice
              ? { filter: 'brightness(0.76) saturate(0.85)', opacity: 0.78 }
              : undefined
          }
          draggable={false}
        />
        {!board.hasRice && (
          <span className="board-need-tag">Need Rice</span>
        )}
        {(mangoCount > 0 || board.coconutDrizzled) && (
          <svg className="dish-garnish-svg" viewBox="0 0 240 160" aria-hidden="true">
            <defs>
              <linearGradient id="mgFlesh" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="52%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="mgCream" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f3e5c7" />
              </linearGradient>
            </defs>
            {mangoCount > 0 && (
              <g>
                <ellipse cx="148" cy="98" rx="36" ry="19" transform="rotate(-24 148 98)" fill="rgba(26,12,4,0.34)" />
                <ellipse cx="146" cy="94" rx="35" ry="18.5" transform="rotate(-24 146 94)" fill="url(#mgFlesh)" stroke="#92400e" strokeWidth="1.4" />
                <ellipse cx="141" cy="88" rx="26" ry="9" transform="rotate(-24 141 88)" fill="#fef08a" opacity="0.52" />
                <line x1="125" y1="99" x2="144" y2="75" stroke="#b45309" strokeWidth="1.8" opacity="0.8" />
                <line x1="141" y1="105" x2="160" y2="81" stroke="#b45309" strokeWidth="1.8" opacity="0.8" />
                <line x1="156" y1="109" x2="173" y2="87" stroke="#b45309" strokeWidth="1.8" opacity="0.8" />
                {mangoCount >= 2 && (
                  <>
                    <ellipse cx="116" cy="109" rx="24" ry="12" transform="rotate(-14 116 109)" fill="url(#mgFlesh)" stroke="#b45309" strokeWidth="1.3" />
                    <ellipse cx="112" cy="105" rx="16" ry="5" transform="rotate(-14 112 105)" fill="#fef9c3" opacity="0.55" />
                  </>
                )}
              </g>
            )}
            {board.coconutDrizzled && (
              <g>
                <path
                  d="M78 75 C98 61, 124 91, 148 77 C162 69, 174 83, 162 95"
                  stroke="rgba(34,18,7,0.28)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M78 72 C98 58, 124 88, 148 74 C162 66, 174 80, 162 92"
                  stroke="url(#mgCream)"
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.96"
                />
                <path
                  d="M82 70 C100 58, 124 85, 148 72"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.85"
                />
              </g>
            )}
          </svg>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2b. NUM BANH CHOK (Khmer Fish Curry Rice Noodle Bowl)
  // =========================================================================
  if (board.base === 'noodle_bowl') {
    const chili = board.counts.chili || 0;
    const isCompleteNbc =
      board.hasNoodles &&
      board.noodleVegCount > 0 &&
      board.gravyLadles > 0 &&
      chili === 0;

    if (isCompleteNbc) {
      return (
        <div className="painted-board-dish kind-noodle-bowl">
          <img
            src={FOOD_ART.numBanhChokFinished}
            alt="Num Banh Chok"
            className="board-dish-img"
            draggable={false}
          />
          {(board.noodleVegCount >= 2 || board.gravyLadles >= 2) && (
            <svg className="dish-garnish-svg" viewBox="0 0 240 160" aria-hidden="true">
              {board.gravyLadles >= 2 && (
                <ellipse
                  cx="120"
                  cy="74"
                  rx="62"
                  ry="25"
                  fill="rgba(217, 174, 24, 0.28)"
                  stroke="rgba(250, 204, 21, 0.45)"
                  strokeWidth="1.5"
                />
              )}
              {board.noodleVegCount >= 2 && (
                <g>
                  <path
                    d="M72 62 C78 49 94 49 96 60 C104 54 111 63 101 69 C89 72 76 69 72 62 Z"
                    fill="#16a34a"
                    stroke="#14532d"
                    strokeWidth="1"
                  />
                  <path
                    d="M142 58 C149 46 164 46 165 57 C173 52 179 61 169 67 C157 70 145 65 142 58 Z"
                    fill="#22c55e"
                    stroke="#14532d"
                    strokeWidth="1"
                  />
                  <path
                    d="M108 55 Q122 44 136 53"
                    stroke="#fef08a"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              )}
            </svg>
          )}
        </div>
      );
    }

    return (
      <div className="painted-board-dish kind-noodle-bowl">
        <img
          src={FOOD_ART.noodleBowlEmpty}
          alt="Ceramic noodle bowl"
          className="board-dish-img"
          draggable={false}
        />

        {(board.hasNoodles || board.noodleVegCount > 0 || board.gravyLadles > 0 || chili > 0) && (
          <svg className="dish-garnish-svg" viewBox="0 0 240 160" aria-hidden="true">
            <defs>
              <radialGradient id="nbcGravyGrad" cx="44%" cy="38%" r="62%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="48%" stopColor="#ca9a17" />
                <stop offset="85%" stopColor="#85680d" />
                <stop offset="100%" stopColor="#5c4608" />
              </radialGradient>
              <linearGradient id="nbcNoodleGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fffef8" />
                <stop offset="70%" stopColor="#f3ebd6" />
                <stop offset="100%" stopColor="#d8cca9" />
              </linearGradient>
              <radialGradient id="nbcCuke" cx="36%" cy="34%" r="66%">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="65%" stopColor="#86efac" />
                <stop offset="100%" stopColor="#16a34a" />
              </radialGradient>
              <radialGradient id="nbcChili" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ff6b6b" />
                <stop offset="55%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
              </radialGradient>
            </defs>

            {/* Yellow-green turmeric & lemongrass fish curry gravy pool */}
            {board.gravyLadles > 0 && (
              <g>
                <ellipse
                  cx="120"
                  cy="76"
                  rx={board.gravyLadles >= 2 ? 66 : 58}
                  ry={board.gravyLadles >= 2 ? 29 : 24}
                  fill="url(#nbcGravyGrad)"
                  opacity={board.gravyLadles >= 2 ? 0.96 : 0.88}
                />
                <ellipse
                  cx="112"
                  cy="68"
                  rx="26"
                  ry="8"
                  fill="#fef08a"
                  opacity="0.32"
                />
                {/* Tiny minced lemongrass & lime leaf specks */}
                <circle cx="96" cy="79" r="2.2" fill="#4d7c0f" opacity="0.85" />
                <circle cx="144" cy="73" r="2.4" fill="#3f6212" opacity="0.8" />
                <circle cx="122" cy="88" r="2.0" fill="#65a30d" opacity="0.85" />
              </g>
            )}

            {/* Coiled white rice noodles mound */}
            {board.hasNoodles && (
              <g>
                <ellipse cx="120" cy="74" rx="46" ry="20" fill="rgba(28, 16, 6, 0.2)" />
                <ellipse cx="118" cy="70" rx="43" ry="18" fill="url(#nbcNoodleGrad)" stroke="#d6caa6" strokeWidth="1.2" />
                <path d="M84 71 Q104 54 126 67 Q144 76 154 64" fill="none" stroke="#e5dcc3" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M86 64 Q109 78 134 62 Q146 57 152 70" fill="none" stroke="#fffdf7" strokeWidth="3.0" strokeLinecap="round" />
                <path d="M92 78 Q116 62 146 77" fill="none" stroke="#e5dcc3" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M96 60 Q118 51 142 63" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
              </g>
            )}

            {/* Crisp cucumber, bean sprouts, long beans, banana blossom & basil */}
            {board.noodleVegCount > 0 && (
              <g>
                {/* Cucumber coins */}
                {[
                  { cx: 88, cy: 68, r: -16 },
                  { cx: 103, cy: 61, r: -8 },
                ].map((c, i) => (
                  <g key={i} transform={`translate(${c.cx} ${c.cy}) rotate(${c.r})`}>
                    <ellipse cx="1" cy="2" rx="12" ry="6.2" fill="rgba(20,9,3,0.3)" />
                    <ellipse cx="0" cy="0" rx="11.5" ry="5.8" fill="url(#nbcCuke)" stroke="#14532d" strokeWidth="1.4" />
                    <ellipse cx="0" cy="-0.3" rx="6.2" ry="2.8" fill="#ecfccb" opacity="0.82" />
                  </g>
                ))}
                {/* Long beans */}
                <path d="M134 60 L156 54" stroke="#15803d" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M139 66 L160 61" stroke="#22c55e" strokeWidth="3.2" strokeLinecap="round" />
                {/* Shredded banana blossom */}
                <path d="M112 78 Q126 70 140 77" stroke="#f5d0fe" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                <path d="M116 83 Q130 76 142 82" stroke="#d8b4fe" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                {/* Bean sprouts */}
                <path d="M98 76 Q106 84 118 81" stroke="#fefce8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M124 61 Q132 54 140 60" stroke="#fefce8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                {/* Sweet basil leaf */}
                <path
                  d="M119 59 C125 46 140 46 141 56 C149 52 154 61 144 66 C133 68 122 65 119 59 Z"
                  fill="#16a34a"
                  stroke="#14532d"
                  strokeWidth="1"
                />
                {board.noodleVegCount >= 2 && (
                  <g>
                    <path d="M74 63 C80 51 94 52 95 62 C86 67 78 67 74 63 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
                    <path d="M148 70 L165 66" stroke="#16a34a" strokeWidth="3.2" strokeLinecap="round" />
                  </g>
                )}
              </g>
            )}

            {/* Optional chili slices if player accidentally added chili */}
            {chili > 0 && (
              <g>
                {[
                  { cx: 112, cy: 71 },
                  { cx: 129, cy: 69 },
                  ...(chili >= 2 ? [{ cx: 120, cy: 78 }] : []),
                ].map((ch, i) => (
                  <g key={i}>
                    <circle cx={ch.cx + 1} cy={ch.cy + 1.4} r="4.5" fill="rgba(20,8,3,0.4)" />
                    <circle cx={ch.cx} cy={ch.cy} r="4.4" fill="url(#nbcChili)" stroke="#7f1d1d" strokeWidth="1.1" />
                    <circle cx={ch.cx} cy={ch.cy} r="1.8" fill="#fef08a" />
                  </g>
                ))}
              </g>
            )}
          </svg>
        )}

        {!board.hasNoodles ? (
          <span className="board-need-tag">Need Noodles</span>
        ) : board.gravyLadles === 0 ? (
          <span className="board-need-tag">Need Gravy</span>
        ) : null}
      </div>
    );
  }

  // =========================================================================
  // 3. BAI SACH CHROUK (Grilled Pork & Crispy Egg Rice Plate)
  // =========================================================================
  const pickles = board.counts.pickles || 0;
  const herbs = board.counts.herbs || 0;
  const chili = board.counts.chili || 0;
  const isCompletePlate =
    board.hasRice &&
    board.porkSlices.length > 0 &&
    board.hasEgg &&
    (pickles > 0 || herbs > 0) &&
    board.sauceDrizzled;

  if (isCompletePlate) {
    return (
      <div className="painted-board-dish kind-baisach">
        <img
          src={FOOD_ART.baisachFinished}
          alt="Bai Sach Chrouk"
          className="board-dish-img"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div className="painted-board-dish kind-baisach">
      <img
        src={FOOD_ART.ricePlate}
        alt="Bai Sach Chrouk ceramic plate"
        className="board-dish-img"
        style={!board.hasRice ? { opacity: 0.72, filter: 'contrast(0.92)' } : undefined}
        draggable={false}
      />

      {!board.hasRice && <span className="board-need-tag">Need Rice</span>}

      {board.porkSlices.length >= 1 && (
        <img
          src={
            board.porkSlices[0].appearance === 'under'
              ? FOOD_ART.porkRaw
              : FOOD_ART.porkGrill
          }
          alt=""
          className="dish-plate-pork p1"
          draggable={false}
        />
      )}
      {board.porkSlices.length >= 2 && (
        <img
          src={
            board.porkSlices[1].appearance === 'under'
              ? FOOD_ART.porkRaw
              : FOOD_ART.porkGrill
          }
          alt=""
          className="dish-plate-pork p2"
          draggable={false}
        />
      )}

      {board.hasEgg && (
        <img
          src={FOOD_ART.eggSkillet}
          alt=""
          className="dish-plate-egg"
          draggable={false}
        />
      )}

      {(pickles > 0 || herbs > 0 || chili > 0 || board.sauceDrizzled) && (
        <svg className="dish-garnish-svg" viewBox="0 0 240 160" aria-hidden="true">
          <defs>
            <linearGradient id="bsCarrot" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffb347" />
              <stop offset="55%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
            <radialGradient id="bsCuke" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#d9f99d" />
              <stop offset="65%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#16a34a" />
            </radialGradient>
            <radialGradient id="bsChili" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="55%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
          </defs>
          {pickles > 0 && (
            <g>
              <path d="M74 58 Q96 46 123 52" stroke="rgba(30,12,4,0.3)" strokeWidth="5.4" strokeLinecap="round" fill="none" />
              <path d="M74 56 Q96 44 123 50" stroke="url(#bsCarrot)" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              <path d="M78 63 Q102 52 127 57" stroke="#f5e3b8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              {pickles >= 2 && (
                <path d="M84 49 Q108 38 131 45" stroke="url(#bsCarrot)" strokeWidth="3.8" strokeLinecap="round" fill="none" />
              )}
            </g>
          )}
          {herbs > 0 && (
            <g>
              {[
                { cx: 132, cy: 48 },
                { cx: 149, cy: 53 },
              ].map((c, i) => (
                <g key={i}>
                  <circle cx={c.cx + 1} cy={c.cy + 1.8} r="10.6" fill="rgba(20,9,3,0.32)" />
                  <circle cx={c.cx} cy={c.cy} r="10.4" fill="url(#bsCuke)" stroke="#14532d" strokeWidth="1.7" />
                  <circle cx={c.cx} cy={c.cy} r="5.4" fill="#ecfccb" opacity="0.82" />
                </g>
              ))}
              <path d="M113 70 C118 59 131 59 133 70 C140 65 146 74 135 79 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
            </g>
          )}
          {chili > 0 && (
            <g>
              {[
                { cx: 136, cy: 96 },
                { cx: 147, cy: 102 },
                ...(chili >= 2 ? [{ cx: 128, cy: 106 }] : []),
              ].map((ch, i) => (
                <g key={i}>
                  <circle cx={ch.cx + 1} cy={ch.cy + 1.5} r="4.5" fill="rgba(20,8,3,0.4)" />
                  <circle cx={ch.cx} cy={ch.cy} r="4.4" fill="url(#bsChili)" stroke="#7f1d1d" strokeWidth="1.1" />
                  <circle cx={ch.cx} cy={ch.cy} r="1.8" fill="#fef08a" />
                </g>
              ))}
            </g>
          )}
          {board.sauceDrizzled && (
            <g>
              <path d="M84 110 C102 102, 118 120, 145 110" stroke="rgba(42,14,4,0.36)" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M84 108 C102 100, 118 118, 145 108" stroke="#d97706" strokeWidth="3.8" strokeLinecap="round" fill="none" opacity="0.92" />
              <path d="M87 107 C103 100, 118 116, 143 107" stroke="#fef3c7" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.75" />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}

/**
 * Painted tall faceted Phnom Penh street glass with live interactive pouring:
 * - Translucent painted empty faceted glass wraps around live rising milk/syrup,
 *   the crisp etched green target band, glistening crushed ice, and espresso/red tea.
 * - Crossfades smoothly into the finished hand-painted iced coffee or Kampot lime tea
 *   as the player stirs!
 */
export function PaintedDrinkGlass({
  glass,
  targetBand,
  isTeaMode,
}: {
  glass: DrinkGlassState;
  targetBand: [number, number];
  isTeaMode: boolean;
}): React.ReactElement {
  const milkPct = Math.max(0, Math.min(55, glass.milkPct));
  const inBand = milkPct >= targetBand[0] && milkPct <= targetBand[1];
  const isTea = glass.drinkBase === 'tea' || (glass.drinkBase === null && isTeaMode);
  const showTargetBand = glass.espressoShots === 0;

  // Map 0..55% milkPct onto the glass interior vertical span (bottom=86% down to top=20%)
  const interiorBottom = 86;
  const interiorSpan = 64; // 64% of image height
  const milkHeightPct = (milkPct / 55) * (interiorSpan * 0.65);
  const bandBottomPct = 100 - interiorBottom + (targetBand[0] / 55) * (interiorSpan * 0.65);
  const bandHeightPct =
    ((targetBand[1] - targetBand[0]) / 55) * (interiorSpan * 0.65);

  // Smoothly crossfade to the full painted finished drink once coffee/tea is poured & stirred
  const hasBrew = glass.espressoShots > 0;
  const finishedOpacity = !hasBrew
    ? 0
    : glass.stirPct >= 85
    ? 1
    : 0.28 + (glass.stirPct / 100) * 0.72;

  const finishedSrc = isTea ? FOOD_ART.drinkTea : FOOD_ART.drinkCoffee;

  return (
    <div className="painted-drink-glass">
      {/* Live interior liquid / ice / target-band stack clipped cleanly to faceted glass silhouette */}
      <div
        className="glass-live-interior"
        style={{ opacity: finishedOpacity >= 0.98 ? 0 : 1 }}
        aria-hidden="true"
      >
        {/* Dark roast espresso or amber red tea body */}
        {hasBrew && (
          <div
            className={`glass-brew-fill ${isTea ? 'is-tea' : 'is-coffee'} ${
              glass.hasIce ? 'with-ice' : ''
            }`}
          />
        )}

        {/* Condensed milk or golden palm-cane syrup layer at bottom */}
        {milkPct > 0 && (
          <div
            className={`glass-sweet-fill ${isTea ? 'is-syrup' : 'is-milk'}`}
            style={{ height: `${Math.max(4, milkHeightPct)}%` }}
          />
        )}

        {/* Glistening crushed ice crystal bed */}
        {glass.hasIce && (
          <div className={`glass-ice-layer ${hasBrew ? 'floating' : ''}`}>
            <span className="ice-shard s1" />
            <span className="ice-shard s2" />
            <span className="ice-shard s3" />
            <span className="ice-shard s4" />
            <span className="ice-shard s5" />
          </div>
        )}

        {/* Crisp etched green target band on glass wall while measuring sweetness */}
        {showTargetBand && (
          <div
            className={`glass-target-band ${inBand ? 'hit' : ''}`}
            style={{
              bottom: `${bandBottomPct}%`,
              height: `${Math.max(6, bandHeightPct)}%`,
            }}
          />
        )}
      </div>

      {/* Real translucent painted faceted glass shell (specular flutes & heavy base) */}
      <img
        src={FOOD_ART.glassEmpty}
        alt="Tall faceted street glass"
        className="glass-shell-img"
        style={{ opacity: Math.max(0.08, 1 - finishedOpacity * 0.92) }}
        draggable={false}
      />

      {/* Hand-painted finished iced coffee / Kampot lime tea crossfading in as you stir */}
      {hasBrew && (
        <img
          src={finishedSrc}
          alt={isTea ? 'Kampot Iced Lime Tea' : 'Phnom Penh Iced Milk Coffee'}
          className="glass-finished-img"
          style={{ opacity: finishedOpacity }}
          draggable={false}
        />
      )}

      {/* Subtle fresh lime wedge cue if squeezed before full stir */}
      {glass.limeSqueezes > 0 && finishedOpacity < 0.85 && (
        <span className="glass-lime-badge" aria-hidden="true">
          Lime ×{glass.limeSqueezes}
        </span>
      )}
    </div>
  );
}

/**
 * Painted dish thumbnail used across Order Bubbles, Board Starters,
 * New Recipe Intro cards, and the Recipe Codex.
 */
export function PaintedDishPreview({
  dishId,
  size = 40,
}: {
  dishId: DishId;
  size?: number;
}): React.ReactElement {
  const src =
    dishId === 'coffee'
      ? FOOD_ART.drinkCoffee
      : dishId === 'lime_tea'
      ? FOOD_ART.drinkTea
      : dishId === 'mango_rice'
      ? FOOD_ART.mangoFinished
      : dishId === 'num_banh_chok'
      ? FOOD_ART.numBanhChokFinished
      : dishId === 'bai_sach_chrouk'
      ? FOOD_ART.baisachFinished
      : FOOD_ART.numpangWrapped;

  return (
    <span
      className={`painted-dish-thumb dish-${dishId}`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt=""
        className="painted-dish-thumb-img"
        draggable={false}
      />
      {dishId === 'num_pang_special' && (
        <span className="special-crown-dot" title="Royal Special" aria-hidden="true" />
      )}
    </span>
  );
}
