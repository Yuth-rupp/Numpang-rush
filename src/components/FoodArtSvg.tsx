import React, { useId } from 'react';
import type {
  ChoppableId,
  CustomerMood,
  DishId,
  DrinkGlassState,
  FoodBoardState,
  GrillItemType,
  PrepIngredientId,
  RegularCharacter,
  SearAppearance,
} from '../types/game';

/** Lerp hex colors smoothly for realistic Maillard browning & charring. */
function lerpHex(a: string, b: string, t: number): string {
  const ct = Math.max(0, Math.min(1, t));
  const ah = parseInt(a.slice(1), 16);
  const bh = parseInt(b.slice(1), 16);
  const ar = (ah >> 16) & 0xff;
  const ag = (ah >> 8) & 0xff;
  const ab = ah & 0xff;
  const br = (bh >> 16) & 0xff;
  const bg = (bh >> 8) & 0xff;
  const bb = bh & 0xff;
  const rr = Math.round(ar + (br - ar) * ct);
  const rg = Math.round(ag + (bg - ag) * ct);
  const rb = Math.round(ab + (bb - ab) * ct);
  return `rgb(${rr}, ${rg}, ${rb})`;
}

/** Lighten/darken a #rrggbb hex string by amount (-1..1). */
function shadeHex(hex: string, amount: number): string {
  const h = hex.startsWith('#') ? hex.slice(1) : '888888';
  const num = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const target = amount >= 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  const r = Math.round(((num >> 16) & 0xff) + (target - ((num >> 16) & 0xff)) * t);
  const g = Math.round(((num >> 8) & 0xff) + (target - ((num >> 8) & 0xff)) * t);
  const b = Math.round((num & 0xff) + (target - (num & 0xff)) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getPorkColor(progress: number): {
  base: string;
  edge: string;
  highlight: string;
  markOpacity: number;
} {
  if (progress <= 55) {
    const t = progress / 55;
    return {
      base: lerpHex('#e29f88', '#be5e2b', t),
      edge: lerpHex('#a86250', '#692a0e', t),
      highlight: lerpHex('#f7cfc1', '#f3a45b', t),
      markOpacity: t * 0.68,
    };
  }
  if (progress <= 92) {
    const t = (progress - 55) / 37;
    return {
      base: lerpHex('#be5e2b', '#8d3614', t),
      edge: lerpHex('#692a0e', '#3c1507', t),
      highlight: lerpHex('#f3a45b', '#d97736', t),
      markOpacity: 0.68 + t * 0.28,
    };
  }
  const t = Math.min(1, (progress - 92) / 35);
  return {
    base: lerpHex('#8d3614', '#231613', t),
    edge: lerpHex('#3c1507', '#0c0807', t),
    highlight: lerpHex('#d97736', '#4a3028', t),
    markOpacity: 0.96,
  };
}

export function getBaguetteCrustColor(progress: number): string {
  if (progress <= 60) {
    return lerpHex('#ebd09b', '#d89231', progress / 60);
  }
  if (progress <= 95) {
    return lerpHex('#d89231', '#a35412', (progress - 60) / 35);
  }
  return lerpHex('#a35412', '#2c190f', Math.min(1, (progress - 95) / 32));
}

export function GrillItemSvg({
  type,
  progress,
  glazed = false,
}: {
  type: GrillItemType;
  progress: number;
  glazed?: boolean;
}): React.ReactElement {
  const uid = useId().replace(/:/g, '');

  if (type === 'pork') {
    const { base, edge, highlight, markOpacity } = getPorkColor(progress);
    const hasSheen = glazed || (progress > 38 && progress < 110);
    return (
      <svg viewBox="0 0 92 58" width="80" height="50" aria-hidden="true">
        <defs>
          <radialGradient id={`pk-${uid}`} cx="36%" cy="28%" r="74%">
            <stop offset="0%" stopColor={highlight} />
            <stop offset="52%" stopColor={base} />
            <stop offset="100%" stopColor={edge} />
          </radialGradient>
          <linearGradient id={`glz-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff7ed" stopOpacity={glazed ? 0.62 : 0.28} />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity={glazed ? 0.36 : 0.08} />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Grounded contact shadow on grate */}
        <path
          d="M11 31 C9 18, 25 11, 47 12 C68 13, 84 20, 81 34 C79 47, 62 52, 41 51 C21 50, 13 43, 11 31 Z"
          fill="rgba(0,0,0,0.42)"
        />
        {/* Marbled lemongrass pork shoulder cutlet */}
        <path
          d="M10 27 C7 14, 24 7, 46 8 C66 9, 83 16, 80 30 C77 43, 61 48, 40 47 C20 46, 13 39, 10 27 Z"
          fill={`url(#pk-${uid})`}
          stroke={edge}
          strokeWidth="2.1"
        />
        {/* Organic fat marbling ribbons */}
        <path
          d="M20 22 C31 18, 43 24, 54 19 C61 16, 68 20, 72 25"
          fill="none"
          stroke={progress > 95 ? '#3a2219' : '#f8e6d2'}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity={progress > 95 ? 0.35 : 0.42}
        />
        <path
          d="M26 35 C38 30, 50 38, 66 34"
          fill="none"
          stroke={progress > 95 ? '#331c15' : '#fae8d4'}
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity={0.34}
        />
        {/* Cross-hatch cast-iron sear marks */}
        <g opacity={markOpacity} stroke="#1a0903" strokeWidth="3.2" strokeLinecap="round">
          <line x1="25" y1="13" x2="20" y2="41" />
          <line x1="39" y1="10" x2="34" y2="45" />
          <line x1="53" y1="11" x2="48" y2="44" />
          <line x1="66" y1="16" x2="61" y2="40" />
        </g>
        <g opacity={markOpacity * 0.42} stroke="#1a0903" strokeWidth="1.9" strokeLinecap="round">
          <line x1="20" y1="21" x2="72" y2="27" />
          <line x1="22" y1="33" x2="67" y2="39" />
        </g>
        {/* Caramelized lemongrass, garlic & red chili specks */}
        <ellipse cx="30" cy="21" rx="2.1" ry="1.1" transform="rotate(-24 30 21)" fill="#d9f99d" opacity="0.68" />
        <ellipse cx="52" cy="17" rx="1.8" ry="1.0" transform="rotate(14 52 17)" fill="#fef3c7" opacity="0.72" />
        <circle cx="43" cy="34" r="1.4" fill="#ef4444" opacity="0.65" />
        <ellipse cx="64" cy="28" rx="1.7" ry="1.1" fill="#fde68a" opacity="0.62" />
        <circle cx="34" cy="36" r="1.1" fill="#bef264" opacity="0.58" />
        {/* Honey-lemongrass glaze specular coat */}
        {hasSheen && (
          <>
            <path
              d="M14 25 C14 14, 30 10, 46 11 C61 12, 74 17, 74 26 C64 21, 34 19, 14 25 Z"
              fill={`url(#glz-${uid})`}
            />
            {glazed && (
              <g fill="#fef08a" opacity="0.9">
                <circle cx="28" cy="17" r="1.6" />
                <circle cx="58" cy="19" r="1.4" />
                <path d="M41 15 Q49 12 56 15" stroke="#fffbeb" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              </g>
            )}
          </>
        )}
      </svg>
    );
  }

  if (type === 'baguette') {
    const crust = getBaguetteCrustColor(progress);
    const darkCrust = shadeHex(crust, -0.32);
    const lightCrust = shadeHex(crust, 0.24);
    const scorched = progress > 98;
    return (
      <svg viewBox="0 0 96 50" width="84" height="44" aria-hidden="true">
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lightCrust} />
            <stop offset="52%" stopColor={crust} />
            <stop offset="100%" stopColor={darkCrust} />
          </linearGradient>
        </defs>
        <g transform="rotate(-7 48 25)">
          {/* Contact shadow */}
          <ellipse cx="48" cy="37" rx="39" ry="7" fill="rgba(0,0,0,0.4)" />
          {/* Tapered Cambodian torpedo baguette */}
          <path
            d="M4 25 C6 15, 22 10, 48 10 C74 10, 90 15, 92 25 C90 35, 74 40, 48 40 C22 40, 6 35, 4 25 Z"
            fill={`url(#bg-${uid})`}
            stroke={scorched ? '#1a0c06' : '#6b310b'}
            strokeWidth="2"
          />
          {/* Opened golden grigne ear slashes showing airy crumb */}
          <path
            d="M21 15 Q27 23 32 33 M40 13 Q46 23 52 34 M59 13 Q65 22 70 33"
            stroke={scorched ? '#3f1e0e' : '#fcefce'}
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M22 15 Q28 23 33 33 M41 13 Q47 23 53 34 M60 13 Q66 22 71 33"
            stroke={scorched ? '#1a0c06' : '#a86420'}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
          {/* Flour dusting & blister dots */}
          <ellipse cx="46" cy="14" rx="22" ry="3.2" fill="#fffbeb" opacity="0.24" />
          <circle cx="17" cy="24" r="1.2" fill="#fff8e7" opacity="0.45" />
          <circle cx="35" cy="19" r="1.1" fill="#fff8e7" opacity="0.38" />
          <circle cx="77" cy="25" r="1.2" fill="#fff8e7" opacity="0.42" />
        </g>
      </svg>
    );
  }

  // Lacy cast-iron crispy sunny-side egg
  const setRatio = Math.max(0, Math.min(1, progress / 55));
  const lacy = progress > 52;
  const burntEdge = progress > 102;
  const edgeCol = burntEdge ? '#28150b' : lacy ? '#bf691b' : '#cbd5e1';
  return (
    <svg viewBox="0 0 74 74" width="62" height="62" aria-hidden="true">
      <defs>
        <radialGradient id={`yk-${uid}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#c2410c" />
        </radialGradient>
        <radialGradient id={`ew-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="82%" stopColor={lerpHex('#e2e8f0', '#fefaf2', setRatio)} />
          <stop offset="100%" stopColor={edgeCol} />
        </radialGradient>
      </defs>
      {/* Organic bubbling egg white silhouette */}
      <path
        d="M12 36 C10 21, 22 12, 34 13 C46 10, 60 18, 62 32 C64 46, 56 58, 43 60 C31 64, 16 58, 12 46 C9 42, 12 39, 12 36 Z"
        fill={`url(#ew-${uid})`}
        fillOpacity={0.68 + setRatio * 0.32}
        stroke={edgeCol}
        strokeWidth={lacy ? 2.7 : 1.2}
      />
      {/* Crisp ruffled lacy bubbles when seared */}
      {lacy && (
        <g fill="none" stroke={burntEdge ? '#1a0c05' : '#d97706'} strokeWidth="1.5" opacity="0.72">
          <circle cx="19" cy="24" r="2.2" />
          <circle cx="53" cy="23" r="2" />
          <circle cx="55" cy="48" r="2.4" />
          <circle cx="22" cy="51" r="2" />
        </g>
      )}
      {/* Yolk soft shadow & 3D Kampot amber-gold yolk */}
      <ellipse cx="37" cy="39" rx="12.5" ry="12" fill="rgba(180,83,9,0.28)" />
      <circle cx="36" cy="36" r="12" fill={`url(#yk-${uid})`} stroke="#b45309" strokeWidth="1.1" />
      <ellipse cx="32" cy="31.5" rx="4.2" ry="2.6" transform="rotate(-28 32 31.5)" fill="#fef9c3" opacity="0.88" />
      <circle cx="40.5" cy="40" r="1.4" fill="#fffbeb" opacity="0.45" />
      {/* Cracked Kampot black pepper specks */}
      <circle cx="28" cy="31" r="0.9" fill="#1e1b18" opacity="0.65" />
      <circle cx="43" cy="29" r="0.9" fill="#1e1b18" opacity="0.6" />
      <circle cx="31" cy="45" r="0.85" fill="#1e1b18" opacity="0.58" />
    </svg>
  );
}

/** Overhead artisanal food illustrations for the 5 stainless steel GN pans. */
export function GnPanArtSvg({ id }: { id: PrepIngredientId }): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  if (id === 'pate') {
    return (
      <svg viewBox="0 0 44 28" width="38" height="24" aria-hidden="true">
        <defs>
          <radialGradient id={`pt-${uid}`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#d49c89" />
            <stop offset="100%" stopColor="#8c5344" />
          </radialGradient>
        </defs>
        <ellipse cx="22" cy="16" rx="17" ry="10" fill="#7c4739" />
        <ellipse cx="22" cy="14" rx="15.5" ry="9" fill={`url(#pt-${uid})`} stroke="#5a3228" strokeWidth="1.2" />
        <path d="M12 13 Q18 9 26 13 T33 12" fill="none" stroke="#f0d3c6" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        {/* Tiny herb butter swirl & spreader */}
        <circle cx="19" cy="13" r="2.8" fill="#fef08a" opacity="0.72" />
        <path d="M24 14 L38 6" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="39" cy="5.5" r="2" fill="#92400e" />
      </svg>
    );
  }
  if (id === 'pickles') {
    return (
      <svg viewBox="0 0 44 28" width="38" height="24" aria-hidden="true">
        <defs>
          <radialGradient id={`pk-bg-${uid}`} cx="40%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#fdba74" />
          </radialGradient>
        </defs>
        <ellipse cx="22" cy="21" rx="18" ry="6.2" fill="rgba(66,24,4,0.34)" />
        <ellipse cx="22" cy="17" rx="17.5" ry="9" fill={`url(#pk-bg-${uid})`} stroke="#9a3412" strokeWidth="1.5" />
        <g strokeLinecap="round" fill="none">
          <path d="M6 18 Q15 10 25 13" stroke="#ea580c" strokeWidth="4.4" />
          <path d="M7 17.5 Q15 10 24 12.5" stroke="#fdba74" strokeWidth="1.4" opacity="0.8" />
          <path d="M11 21 Q21 12 33 15" stroke="#fffbeb" strokeWidth="3.8" />
          <path d="M16 17 Q26 8 38 12" stroke="#c2410c" strokeWidth="4.1" />
          <path d="M17 16.5 Q26 8.5 36 11.5" stroke="#fed7aa" strokeWidth="1.3" opacity="0.78" />
          <path d="M8 11 Q18 7 28 18" stroke="#fef3c7" strokeWidth="3.2" />
          <path d="M19 7 Q29 11 37 20" stroke="#f97316" strokeWidth="3.6" />
        </g>
        <ellipse cx="16" cy="10.5" rx="6" ry="1.8" fill="#ffffff" opacity="0.42" />
      </svg>
    );
  }
  if (id === 'herbs') {
    return (
      <svg viewBox="0 0 44 28" width="38" height="24" aria-hidden="true">
        <defs>
          <radialGradient id={`hb-cuc-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ecfccb" />
            <stop offset="60%" stopColor="#a3e635" />
            <stop offset="100%" stopColor="#4d7c0f" />
          </radialGradient>
          <linearGradient id={`hb-leaf-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="55%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#14532d" />
          </linearGradient>
        </defs>
        <ellipse cx="22" cy="23.5" rx="17" ry="4" fill="rgba(20,45,16,0.34)" />
        {/* Crisp glossy cucumber coin with seed center */}
        <circle cx="13" cy="17" r="8.2" fill={`url(#hb-cuc-${uid})`} stroke="#14532d" strokeWidth="2" />
        <circle cx="13" cy="17" r="4.2" fill="#f7fee7" />
        <circle cx="11.5" cy="16.5" r="0.95" fill="#4d7c0f" />
        <circle cx="14.5" cy="17.5" r="0.95" fill="#4d7c0f" />
        <ellipse cx="10.5" cy="12.5" rx="2.6" ry="1.2" fill="#ffffff" opacity="0.58" transform="rotate(-24 10.5 12.5)" />
        {/* Lush veined cilantro / sweet basil leaves */}
        <path
          d="M19 16 C19 6, 30 4, 32 12 C39 9, 41 19, 32 21 C25 22, 19 20, 19 16 Z"
          fill={`url(#hb-leaf-${uid})`}
          stroke="#052e16"
          strokeWidth="1.5"
        />
        <path d="M22 16 Q29 12.5 35 15.5" stroke="#dcfce7" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.88" />
        <path
          d="M14 9 C15 3, 24 3, 24 9 C20 12, 15 11, 14 9 Z"
          fill={`url(#hb-leaf-${uid})`}
          stroke="#052e16"
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  if (id === 'chili') {
    return (
      <svg viewBox="0 0 44 28" width="38" height="24" aria-hidden="true">
        <defs>
          <linearGradient id={`ch-body-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff5a4e" />
            <stop offset="52%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        <ellipse cx="22" cy="24" rx="16" ry="3.4" fill="rgba(68,14,10,0.34)" />
        {/* Bold glossy curved crimson bird's-eye chili pepper with green stem */}
        <path
          d="M8 21 C12 24, 24 23, 33 14 C36 11, 34 7, 30 8 C24 10, 18 17, 10 18 C7 18.5, 6 20, 8 21 Z"
          fill={`url(#ch-body-${uid})`}
          stroke="#450a0a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M15 19 C21 17, 27 13, 31 9.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.72" />
        <path d="M32 9 C35 6, 38 5, 40 7" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <circle cx="31.5" cy="9.5" r="2.2" fill="#14532d" />
        {/* Two bright sliced chili rings with golden seeds */}
        <g transform="translate(14 10)">
          <circle cx="0" cy="0" r="4.3" fill={`url(#ch-body-${uid})`} stroke="#450a0a" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="1.8" fill="#fef08a" />
          <circle cx="-1.3" cy="-1.3" r="0.8" fill="#ffffff" opacity="0.65" />
        </g>
        <g transform="translate(29 22)">
          <circle cx="0" cy="0" r="3.9" fill={`url(#ch-body-${uid})`} stroke="#450a0a" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="1.6" fill="#fef08a" />
        </g>
      </svg>
    );
  }
  // Kampot mango cubes — glossy golden-amber gradient with specular highlight & grounded shadow
  return (
    <svg viewBox="0 0 44 28" width="38" height="24" aria-hidden="true">
      <defs>
        <radialGradient id={`mg-${uid}`} cx="36%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      <ellipse cx="22" cy="23.5" rx="16.5" ry="4" fill="rgba(76,34,6,0.36)" />
      <ellipse cx="22" cy="14.5" rx="16.5" ry="10.2" fill={`url(#mg-${uid})`} stroke="#78350f" strokeWidth="1.6" />
      <path d="M10 12.5 L34 10.5 M12 18.5 L33 16.5 M17 6.5 L19 22.5 M26 6.5 L28 22.5" stroke="#92400e" strokeWidth="1.2" opacity="0.65" />
      <ellipse cx="17" cy="10" rx="6.8" ry="2.6" fill="#fffbeb" opacity="0.68" transform="rotate(-8 17 10)" />
    </svg>
  );
}

/** Realistic layered food assembly illustration for the teak cutting board. */
export function LiveBoardDishSvg({ board }: { board: FoodBoardState }): React.ReactElement | null {
  const uid = useId().replace(/:/g, '');
  if (!board.base) return null;

  if (board.base === 'baguette') {
    const crustColor = board.baseToasted
      ? getBaguetteCrustColor(65 + board.baseToastScore * 25)
      : '#e7c589';
    const crustDark = shadeHex(crustColor, -0.3);
    const crustLight = shadeHex(crustColor, 0.22);

    if (board.isWrapped) {
      return (
        <svg viewBox="0 0 228 98" width="100%" height="94" aria-hidden="true">
          <defs>
            <linearGradient id={`kf-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5cfa4" />
              <stop offset="55%" stopColor="#d2b483" />
              <stop offset="100%" stopColor="#a98856" />
            </linearGradient>
          </defs>
          <ellipse cx="114" cy="82" rx="90" ry="10" fill="rgba(0,0,0,0.34)" />
          <g transform="rotate(-2 114 48)">
            {/* Stuffed sandwich cross-section peeking out left */}
            <ellipse cx="44" cy="48" rx="23" ry="21" fill={crustColor} stroke={crustDark} strokeWidth="2.2" />
            <ellipse cx="46" cy="48" rx="16" ry="14" fill="#faecd2" />
            <path d="M34 49 Q46 54 58 47" stroke="#9c4119" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M36 44 Q47 38 56 45" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M39 47 L53 43" stroke="#fb923c" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="48" cy="46" r="2.6" fill="#dc2626" />
            {/* Folded wax-paper inner collar */}
            <path d="M52 24 L68 48 L52 72 L64 72 L76 48 L64 24 Z" fill="#fffdf6" stroke="#c7b596" strokeWidth="1" />
            {/* Street kraft paper sleeve */}
            <path
              d="M58 24 L188 21 C200 21, 204 34, 204 48 C204 62, 198 75, 186 75 L58 72 Z"
              fill={`url(#kf-${uid})`}
              stroke="#7e5f34"
              strokeWidth="2"
            />
            {/* Crease shadows */}
            <path d="M58 24 L82 48 L58 72" fill="none" stroke="#8f6e42" strokeWidth="1.6" opacity="0.8" />
            <path d="M88 30 L176 28" stroke="#fff7e6" strokeWidth="1.8" opacity="0.28" strokeLinecap="round" />
            {/* Red-and-white butcher twine & bow */}
            <line x1="118" y1="22" x2="118" y2="74" stroke="#b91c1c" strokeWidth="4" />
            <line x1="118" y1="22" x2="118" y2="74" stroke="#fff1f2" strokeWidth="1.6" strokeDasharray="4 4" />
            <path d="M118 47 C106 39, 108 55, 118 47 C128 39, 130 55, 118 47" fill="none" stroke="#b91c1c" strokeWidth="2.4" />
            {/* Heritage red ink street stamp */}
            <g transform="rotate(6 158 48)">
              <circle cx="158" cy="48" r="16" fill="rgba(185,28,28,0.06)" stroke="#8c2d19" strokeWidth="1.8" strokeDasharray="3 2" />
              <text x="158" y="45" textAnchor="middle" fill="#7c2d12" fontSize="6.3" fontWeight="800" fontFamily="sans-serif">
                NUM PANG
              </text>
              <text x="158" y="54" textAnchor="middle" fill="#7c2d12" fontSize="5.4" fontWeight="700" fontFamily="sans-serif">
                PHNOM PENH
              </text>
            </g>
          </g>
        </svg>
      );
    }

    const porkCount = board.porkSlices.length;
    const pickleCount = board.counts.pickles || 0;
    const hasHerbs = (board.counts.herbs || 0) > 0;
    const chiliCount = board.counts.chili || 0;

    return (
      <svg viewBox="0 0 228 98" width="100%" height="94" aria-hidden="true">
        <defs>
          <linearGradient id={`bc-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={crustLight} />
            <stop offset="55%" stopColor={crustColor} />
            <stop offset="100%" stopColor={crustDark} />
          </linearGradient>
        </defs>
        <ellipse cx="114" cy="81" rx="95" ry="11" fill="rgba(0,0,0,0.34)" />
        {/* Bottom tapered baguette shell */}
        <path
          d={
            board.isSplit
              ? 'M12 60 C16 46, 36 44, 114 44 C192 44, 212 46, 216 60 C212 75, 192 79, 114 79 C36 79, 16 75, 12 60 Z'
              : 'M12 50 C16 32, 38 28, 114 28 C190 28, 212 32, 216 50 C212 66, 190 70, 114 70 C38 70, 16 66, 12 50 Z'
          }
          fill={`url(#bc-${uid})`}
          stroke="#5f2d0d"
          strokeWidth="2.2"
        />
        {!board.isSplit ? (
          <>
            <path
              d="M46 33 Q55 44 64 56 M82 31 Q92 44 100 57 M118 31 Q128 44 136 57 M154 33 Q164 44 172 56"
              stroke="#fef3c7"
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.86"
              fill="none"
            />
            <ellipse cx="114" cy="35" rx="64" ry="5" fill="#fffbeb" opacity="0.24" />
          </>
        ) : (
          <>
            {/* Hinged upper baguette cap */}
            <path
              d="M15 44 C19 18, 46 12, 114 12 C182 12, 209 18, 213 44 Z"
              fill={`url(#bc-${uid})`}
              stroke="#5f2d0d"
              strokeWidth="2.1"
            />
            <path
              d="M48 19 Q56 27 62 35 M86 16 Q93 26 99 35 M124 16 Q131 26 137 35 M160 19 Q168 27 174 35"
              stroke="#fef3c7"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.72"
              fill="none"
            />
            {/* Airy cream baguette crumb */}
            <rect x="24" y="45" width="180" height="23" rx="11" fill="#fbf0da" stroke="#d4aa70" strokeWidth="1.3" />
            <g fill="#d9b98c" opacity="0.55">
              <circle cx="42" cy="54" r="1.4" />
              <circle cx="74" cy="59" r="1.2" />
              <circle cx="112" cy="52" r="1.5" />
              <circle cx="152" cy="60" r="1.3" />
              <circle cx="182" cy="53" r="1.2" />
            </g>
            {/* Glossy pork liver pâté layer scaled by spread % */}
            {board.pateSpread > 0 && (
              <g>
                <rect
                  x="30"
                  y="49"
                  width={Math.max(22, (168 * Math.min(100, board.pateSpread)) / 100)}
                  height="13.5"
                  rx="6.7"
                  fill="#b5705d"
                  stroke="#7a4234"
                  strokeWidth="1"
                />
                <path
                  d={`M38 54 Q70 51 ${Math.min(188, 38 + board.pateSpread * 1.4)} 55`}
                  fill="none"
                  stroke="#e8c3b7"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              </g>
            )}
            {/* Overlapping shingled grilled pork slices */}
            {board.porkSlices.map((p, idx) => {
              const pColor =
                p.appearance === 'charred' ? '#3a1c14' : p.appearance === 'golden' ? '#9c3e16' : '#c97458';
              const yOff = idx === 0 ? 38 : 30;
              return (
                <g key={idx}>
                  <rect
                    x={36 + idx * 5}
                    y={yOff}
                    width={porkCount > 1 ? 148 : 156}
                    height="14.5"
                    rx="7"
                    fill={pColor}
                    stroke="#3b1507"
                    strokeWidth="1.6"
                  />
                  <g stroke="#1b0a04" strokeWidth="2.2" opacity="0.65">
                    <line x1="60" y1={yOff + 1} x2="57" y2={yOff + 13} />
                    <line x1="90" y1={yOff + 1} x2="87" y2={yOff + 13} />
                    <line x1="120" y1={yOff + 1} x2="117" y2={yOff + 13} />
                    <line x1="150" y1={yOff + 1} x2="147" y2={yOff + 13} />
                  </g>
                  {p.glazed && (
                    <line
                      x1={48 + idx * 4}
                      y1={yOff + 3.5}
                      x2={170 + idx * 2}
                      y2={yOff + 3.5}
                      stroke="#fde68a"
                      strokeWidth="1.8"
                      opacity="0.52"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}
            {/* Cucumber spears & fresh serrated cilantro leaves */}
            {hasHerbs && (
              <g>
                <ellipse cx="62" cy="39" rx="19" ry="6.2" fill="#4ade80" stroke="#15803d" strokeWidth="1.3" />
                <ellipse cx="110" cy="37" rx="19" ry="6.2" fill="#22c55e" stroke="#15803d" strokeWidth="1.3" />
                <ellipse cx="158" cy="39" rx="19" ry="6.2" fill="#4ade80" stroke="#15803d" strokeWidth="1.3" />
                <path d="M68 35 C74 26, 86 25, 92 34 Z" fill="#15803d" />
                <path d="M126 34 C132 25, 144 24, 150 33 Z" fill="#166534" />
              </g>
            )}
            {/* Pickled carrot & papaya wavy ribbons */}
            {Array.from({ length: Math.min(2, pickleCount) }).map((_, layer) => (
              <g key={layer} strokeLinecap="round" fill="none">
                <path d={`M44 ${41 - layer * 5} Q64 ${31 - layer * 5} 84 ${38 - layer * 5}`} stroke="#fb923c" strokeWidth="3.8" />
                <path d={`M76 ${42 - layer * 5} Q98 ${32 - layer * 5} 120 ${38 - layer * 5}`} stroke="#f8fafc" strokeWidth="3.5" />
                <path d={`M110 ${41 - layer * 5} Q132 ${30 - layer * 5} 154 ${37 - layer * 5}`} stroke="#f97316" strokeWidth="3.8" />
                <path d={`M142 ${41 - layer * 5} Q162 ${31 - layer * 5} 182 ${36 - layer * 5}`} stroke="#f1f5f9" strokeWidth="3.3" />
              </g>
            ))}
            {/* Optional lacy crispy skillet egg */}
            {board.hasEgg && (
              <g>
                <ellipse cx="114" cy="34" rx="24" ry="9.5" fill="#fffdf8" stroke="#c26d1f" strokeWidth="1.8" />
                <circle cx="114" cy="33" r="6.2" fill="#f59e0b" stroke="#b45309" strokeWidth="0.9" />
                <circle cx="112" cy="31" r="1.8" fill="#fef08a" opacity="0.85" />
              </g>
            )}
            {/* Sliced crimson bird's-eye chili rings with seeds */}
            {chiliCount > 0 &&
              Array.from({ length: Math.min(2, chiliCount) }).map((_, cLayer) => (
                <g key={cLayer}>
                  {[62 + cLayer * 14, 102 + cLayer * 12, 148 + cLayer * 10].map((cx, i) => (
                    <g key={i}>
                      <circle cx={cx} cy={36 - cLayer * 4} r="4.4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
                      <circle cx={cx - 1} cy={36 - cLayer * 4} r="0.8" fill="#fef08a" />
                      <circle cx={cx + 1.2} cy={35.4 - cLayer * 4} r="0.8" fill="#fef08a" />
                    </g>
                  ))}
                </g>
              ))}
            {/* House Tuk Trey garlic-chili drizzle */}
            {board.sauceDrizzled && (
              <path
                d="M48 44 Q76 34 104 42 T164 39 T186 43"
                fill="none"
                stroke="#d97706"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.9"
              />
            )}
          </>
        )}
      </svg>
    );
  }

  if (board.base === 'bowl') {
    const mangoLayers = Math.min(2, board.counts.mango || 0);
    return (
      <svg viewBox="0 0 186 98" width="100%" height="94" aria-hidden="true">
        <defs>
          <radialGradient id={`mng-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </radialGradient>
        </defs>
        <ellipse cx="93" cy="82" rx="64" ry="9" fill="rgba(0,0,0,0.34)" />
        {/* Ribbed glossy banana-leaf liner */}
        <path d="M24 44 Q19 18 52 34 L134 34 Q167 18 162 44 Z" fill="#1b9e6c" stroke="#0d5c3e" strokeWidth="1.8" />
        <path d="M35 35 L46 42 M151 35 L140 42" stroke="#6ee7b7" strokeWidth="1.2" opacity="0.45" />
        {/* Hand-glazed celadon ceramic bowl */}
        <path d="M28 43 Q32 84 93 84 Q154 84 158 43 Z" fill="#f5f3ec" stroke="#0f766e" strokeWidth="2.8" />
        <path d="M40 58 Q93 66 146 58" fill="none" stroke="#0f766e" strokeWidth="1.2" opacity="0.35" />
        <ellipse cx="93" cy="43" rx="64" ry="15" fill="#e5e7e0" stroke="#0f766e" strokeWidth="1.8" />
        {/* Steamed pandan sticky rice mound with individual grains */}
        {board.hasRice && (
          <g>
            <ellipse cx="75" cy="39" rx="36" ry="16.5" fill="#f0f7e6" stroke="#c0d1ae" strokeWidth="1.4" />
            <g fill="#dce6cd">
              <ellipse cx="56" cy="36" rx="3" ry="1.4" transform="rotate(-12 56 36)" />
              <ellipse cx="68" cy="31" rx="3.2" ry="1.4" transform="rotate(14 68 31)" />
              <ellipse cx="82" cy="33" rx="3" ry="1.4" transform="rotate(-18 82 33)" />
              <ellipse cx="64" cy="42" rx="3" ry="1.4" transform="rotate(8 64 42)" />
              <ellipse cx="79" cy="44" rx="3" ry="1.4" transform="rotate(-6 79 44)" />
              <ellipse cx="94" cy="39" rx="2.8" ry="1.4" transform="rotate(20 94 39)" />
            </g>
          </g>
        )}
        {/* Fanned diamond-scored Kampot mango cheeks */}
        {Array.from({ length: mangoLayers }).map((_, l) => (
          <g key={l} transform={`translate(${90 + l * 6}, ${20 - l * 5})`}>
            <ellipse cx="14" cy="19" rx="23" ry="10" fill={`url(#mng-${uid})`} stroke="#b45309" strokeWidth="1.3" transform="rotate(-16 14 19)" />
            <ellipse cx="23" cy="16" rx="23" ry="10" fill={`url(#mng-${uid})`} stroke="#b45309" strokeWidth="1.3" transform="rotate(-5 23 16)" />
            <ellipse cx="30" cy="14" rx="21" ry="9" fill="#fde047" stroke="#d97706" strokeWidth="1.2" transform="rotate(5 30 14)" />
            <path d="M16 12 L42 15 M22 8 L26 22 M32 9 L36 21" stroke="#b45309" strokeWidth="0.9" opacity="0.48" />
          </g>
        ))}
        {/* Thick salted coconut cream drizzle & black/gold sesame seeds */}
        {board.coconutDrizzled && (
          <g>
            <path d="M48 39 Q68 23 86 39 T126 36" fill="none" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M56 44 Q74 34 92 43" fill="none" stroke="#fffdf9" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
            <circle cx="64" cy="32" r="1.4" fill="#d97706" />
            <circle cx="77" cy="37" r="1.3" fill="#1e1b18" />
            <circle cx="92" cy="31" r="1.4" fill="#d97706" />
            <circle cx="106" cy="35" r="1.2" fill="#1e1b18" />
          </g>
        )}
      </svg>
    );
  }

  // Ceramic plate for Bai Sach Chrouk + side saucer of tuk trey
  return (
    <svg viewBox="0 0 206 98" width="100%" height="94" aria-hidden="true">
      <ellipse cx="94" cy="54" rx="80" ry="34" fill="rgba(0,0,0,0.34)" />
      {/* Small side dipping saucer of golden-red tuk trey */}
      <circle cx="182" cy="56" r="15" fill="#f8f6f0" stroke="#475569" strokeWidth="1.6" />
      <circle cx="182" cy="56" r="10.5" fill={board.sauceDrizzled ? '#d97706' : '#fef3c7'} opacity="0.88" />
      <circle cx="179" cy="54" r="1.6" fill="#dc2626" />
      <circle cx="185" cy="58" r="1.2" fill="#fef08a" />
      {/* Main ceramic plate */}
      <ellipse cx="94" cy="49" rx="79" ry="34" fill="#faf8f3" stroke="#475569" strokeWidth="2.4" />
      <ellipse cx="94" cy="49" rx="61" ry="25" fill="none" stroke="#1d9c6c" strokeWidth="1.5" opacity="0.58" />
      {/* Broken jasmine rice mound */}
      {board.hasRice && (
        <g>
          <ellipse cx="70" cy="50" rx="31" ry="18.5" fill="#fefef9" stroke="#cbd5e1" strokeWidth="1.3" />
          <g fill="#e5e7eb">
            <ellipse cx="56" cy="45" rx="2.6" ry="1.2" />
            <ellipse cx="68" cy="40" rx="2.6" ry="1.2" />
            <ellipse cx="82" cy="46" rx="2.6" ry="1.2" />
            <ellipse cx="64" cy="56" rx="2.6" ry="1.2" />
            <ellipse cx="78" cy="58" rx="2.6" ry="1.2" />
          </g>
        </g>
      )}
      {/* Shingled caramelized pork slices */}
      {board.porkSlices.map((p, i) => (
        <g key={i}>
          <rect
            x={96 - i * 4}
            y={36 + i * 9}
            width="52"
            height="17"
            rx="6"
            fill={p.appearance === 'charred' ? '#3a1e16' : p.appearance === 'golden' ? '#9c4119' : '#c87358'}
            stroke="#451a03"
            strokeWidth="1.5"
          />
          <g stroke="#1b0a04" strokeWidth="1.8" opacity="0.6">
            <line x1={108 - i * 4} y1={37 + i * 9} x2={106 - i * 4} y2={52 + i * 9} />
            <line x1={124 - i * 4} y1={37 + i * 9} x2={122 - i * 4} y2={52 + i * 9} />
            <line x1={138 - i * 4} y1={37 + i * 9} x2={136 - i * 4} y2={52 + i * 9} />
          </g>
          {p.glazed && (
            <line x1={102 - i * 4} y1={40 + i * 9} x2={140 - i * 4} y2={40 + i * 9} stroke="#fde68a" strokeWidth="1.6" opacity="0.55" strokeLinecap="round" />
          )}
        </g>
      ))}
      {/* Sunny-side lacy crispy skillet egg */}
      {board.hasEgg && (
        <g>
          <ellipse cx="70" cy="48" rx="19" ry="12" fill="#fffdf8" stroke="#c26d1f" strokeWidth="1.7" />
          <circle cx="70" cy="47" r="6" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
          <circle cx="68" cy="45" r="1.8" fill="#fef08a" opacity="0.86" />
        </g>
      )}
      {(board.counts.pickles || 0) > 0 && (
        <g strokeLinecap="round" strokeWidth="3.4">
          <line x1="118" y1="64" x2="146" y2="55" stroke="#fb923c" />
          <line x1="122" y1="68" x2="150" y2="59" stroke="#e2e8f0" />
        </g>
      )}
      {(board.counts.herbs || 0) > 0 && (
        <g>
          <ellipse cx="46" cy="60" rx="7" ry="5" fill="#dcfce7" stroke="#15803d" strokeWidth="1.6" />
          <ellipse cx="57" cy="66" rx="7" ry="5" fill="#dcfce7" stroke="#15803d" strokeWidth="1.6" />
          <circle cx="46" cy="60" r="1.8" fill="#4ade80" />
        </g>
      )}
      {(board.counts.chili || 0) > 0 && (
        <g>
          <circle cx="136" cy="48" r="3.6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
          <circle cx="136" cy="48" r="0.8" fill="#fef08a" />
        </g>
      )}
      {board.sauceDrizzled && (
        <path d="M98 44 Q118 35 142 46" fill="none" stroke="#d97706" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      )}
    </svg>
  );
}

/** Produce SVG shown inside the tactile cleaver chopping zone. */
export function ChoppableProduceSvg({
  ingredientId,
  cutsDone,
  cutsRequired,
}: {
  ingredientId: ChoppableId;
  cutsDone: number;
  cutsRequired: number;
}): React.ReactElement {
  const split = cutsDone / Math.max(1, cutsRequired);
  const gap = split * 14;
  if (ingredientId === 'pickles') {
    return (
      <svg viewBox="0 0 180 86" width="176" height="84" aria-hidden="true">
        <g transform={`translate(${-gap}, 0)`}>
          <rect x="28" y="26" width="54" height="22" rx="11" fill="#fb923c" stroke="#c2410c" strokeWidth="2" />
        </g>
        <g transform={`translate(${gap * 0.4}, ${gap * 0.15})`}>
          <rect x="64" y="34" width="54" height="22" rx="11" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
        </g>
        <g transform={`translate(${gap}, ${-gap * 0.1})`}>
          <rect x="102" y="24" width="50" height="20" rx="10" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
        </g>
        {cutsDone > 0 && (
          <g strokeLinecap="round" strokeWidth="3.5">
            <line x1="70" y1="66" x2="108" y2="58" stroke="#fb923c" />
            <line x1="80" y1="71" x2="122" y2="62" stroke="#fff" />
          </g>
        )}
      </svg>
    );
  }
  if (ingredientId === 'herbs') {
    return (
      <svg viewBox="0 0 180 86" width="176" height="84" aria-hidden="true">
        <g transform={`translate(${-gap}, 0)`}>
          <rect x="24" y="30" width="66" height="26" rx="13" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <line x1="36" y1="36" x2="78" y2="36" stroke="#86efac" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g transform={`translate(${gap}, 0)`}>
          <path d="M98 44 Q118 18 148 34 Q138 56 98 44 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
          <path d="M106 46 Q128 38 152 54 Q132 66 106 46 Z" fill="#15803d" stroke="#14532d" strokeWidth="1.8" />
        </g>
      </svg>
    );
  }
  if (ingredientId === 'chili') {
    return (
      <svg viewBox="0 0 180 86" width="176" height="84" aria-hidden="true">
        <g transform={`translate(${-gap}, 0)`}>
          <path d="M36 44 Q64 22 92 38 Q70 58 36 44 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M92 38 L104 32" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <g transform={`translate(${gap}, 8)`}>
          <path d="M90 50 Q120 26 146 42 Q122 64 90 50 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
        </g>
        {cutsDone > 0 && (
          <g fill="#dc2626" stroke="#fecaca" strokeWidth="1">
            <circle cx="84" cy="68" r="5" />
            <circle cx="98" cy="65" r="5" />
          </g>
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 86" width="176" height="84" aria-hidden="true">
      <g transform={`translate(${-gap}, 0)`}>
        <ellipse cx="68" cy="44" rx="40" ry="22" fill="#f59e0b" stroke="#b45309" strokeWidth="2.2" transform="rotate(-8 68 44)" />
      </g>
      <g transform={`translate(${gap}, 0)`}>
        <ellipse cx="114" cy="42" rx="38" ry="20" fill="#fde047" stroke="#d97706" strokeWidth="2" transform="rotate(8 114 42)" />
      </g>
    </svg>
  );
}

/** 3D faceted heavy street glass tumbler supporting both Iced Milk Coffee and Kampot Iced Lime Tea. */
export function StreetCoffeeGlassSvg({
  glass,
  targetBand,
  isTeaMode = false,
}: {
  glass: DrinkGlassState;
  targetBand: [number, number];
  isTeaMode?: boolean;
}): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const isTea = isTeaMode || glass.drinkBase === 'tea' || glass.limeSqueezes > 0;
  const milkHeight = Math.min(72, (glass.milkPct / 60) * 72);
  const blend = Math.max(0, Math.min(1, glass.stirPct / 100));

  const sweetBaseCol = isTea ? '#f5c24a' : '#fff6dd';
  const bodyCol = isTea ? '#c2410c' : '#321406';
  const mixedCol = isTea
    ? lerpHex('#b45309', '#f59e0b', Math.min(1, glass.milkPct / 34))
    : lerpHex('#4a200b', '#ac7240', Math.min(1, glass.milkPct / 38));
  const bottomColor = glass.espressoShots > 0 ? lerpHex(sweetBaseCol, mixedCol, blend) : sweetBaseCol;
  const topColor = lerpHex(bodyCol, mixedCol, blend * 0.72);

  const bandBottomY = 112 - (targetBand[0] / 60) * 72;
  const bandTopY = 112 - (targetBand[1] / 60) * 72;

  return (
    <svg viewBox="0 0 116 132" width="96" height="110" aria-label={isTea ? 'Kampot iced lime tea glass' : 'Iced milk coffee glass'}>
      <defs>
        <clipPath id={`gl-${uid}`}>
          <polygon points="24,22 92,22 82,114 34,114" />
        </clipPath>
        <linearGradient id={`sh-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="72%" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      {/* Coaster shadow */}
      <ellipse cx="58" cy="121" rx="36" ry="6.5" fill="rgba(0,0,0,0.52)" />
      {/* Thick glass base rim */}
      <polygon points="34,108 82,108 80,118 36,118" fill="rgba(226,232,240,0.28)" stroke="rgba(248,250,252,0.5)" strokeWidth="1" />

      <g clipPath={`url(#gl-${uid})`}>
        {/* Sweetened base (condensed milk or palm-cane syrup) */}
        {glass.milkPct > 0 && (
          <rect x="20" y={114 - milkHeight} width="76" height={milkHeight + 4} fill={bottomColor} />
        )}
        {/* Dark roast espresso OR amber Kampot red tea body */}
        {glass.espressoShots > 0 && (
          <rect
            x="20"
            y={glass.hasIce ? 33 : 50}
            width="76"
            height={glass.hasIce ? Math.max(24, 82 - milkHeight * (1 - blend)) : 64}
            fill={topColor}
            opacity={0.93}
          />
        )}
        {/* Marbled swirl plume or tea citrus bubbles */}
        {glass.milkPct > 0 && glass.espressoShots > 0 && blend > 0.05 && blend < 0.96 && (
          <path
            d={`M26 ${112 - milkHeight} Q48 ${102 - milkHeight} 58 ${114 - milkHeight} T90 ${106 - milkHeight}`}
            fill="none"
            stroke={isTea ? '#fde68a' : '#d6a472'}
            strokeWidth="5"
            opacity="0.62"
            strokeLinecap="round"
          />
        )}
        {/* Velvety crema top on coffee / citrus glow on tea */}
        {glass.espressoShots > 0 && (
          <ellipse
            cx="58"
            cy={glass.hasIce ? 34 : 51}
            rx="33"
            ry="5"
            fill={isTea ? '#fbbf24' : '#c99362'}
            opacity={isTea ? 0.45 : 0.65}
          />
        )}
        {/* Translucent 3D ice cubes */}
        {glass.hasIce && (
          <g fill="#e0f2fe" stroke="#bae6fd" strokeWidth="1.2" opacity="0.82">
            <rect x="34" y="34" width="17" height="16" rx="3" transform="rotate(-14 42 42)" />
            <rect x="55" y="37" width="18" height="16" rx="3" transform="rotate(15 64 45)" />
            <rect x="44" y="54" width="17" height="15" rx="3" transform="rotate(8 52 61)" />
            <rect x="61" y="58" width="14" height="14" rx="3" transform="rotate(-12 68 65)" />
          </g>
        )}
        {/* Floating Kampot lime wheel slices for Iced Lime Tea */}
        {glass.limeSqueezes > 0 && (
          <g>
            <g transform="translate(46 44) rotate(-18)">
              <circle cx="0" cy="0" r="10.5" fill="#15803d" stroke="#14532d" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="8" fill="#bef264" />
              <path d="M-7 0 L7 0 M0 -7 L0 7 M-5 -5 L5 5 M5 -5 L-5 5" stroke="#ecfccb" strokeWidth="1.1" />
            </g>
            {glass.limeSqueezes >= 2 && (
              <g transform="translate(71 52) rotate(22)">
                <circle cx="0" cy="0" r="9.5" fill="#15803d" stroke="#14532d" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="7.2" fill="#bef264" />
                <path d="M-6 0 L6 0 M0 -6 L0 6" stroke="#ecfccb" strokeWidth="1" />
              </g>
            )}
          </g>
        )}
        {/* Effervescent bubbles when tea poured */}
        {isTea && glass.espressoShots > 0 && (
          <g fill="#fef9c3" opacity="0.68">
            <circle cx="42" cy="76" r="1.4" />
            <circle cx="67" cy="84" r="1.7" />
            <circle cx="52" cy="92" r="1.2" />
          </g>
        )}
        {/* Active pouring ribbon */}
        {glass.isPouringMilk && (
          <rect x="55" y="0" width="6" height="110" rx="3" fill={isTea ? '#fde68a' : '#fffbeb'} opacity="0.95" />
        )}
        {/* Vertical glass facet lighting overlay */}
        <rect x="24" y="22" width="68" height="92" fill={`url(#sh-${uid})`} />
      </g>

      {/* Etched Sweetness Target Band on glass exterior */}
      <line x1="21" y1={bandTopY} x2="95" y2={bandTopY} stroke="#34c38f" strokeWidth="1.4" strokeDasharray="3 2" />
      <line x1="21" y1={bandBottomY} x2="95" y2={bandBottomY} stroke="#34c38f" strokeWidth="1.4" strokeDasharray="3 2" />
      <rect x="16" y={bandTopY} width="5" height={Math.max(4, bandBottomY - bandTopY)} rx="2" fill="#34c38f" />

      {/* Top rim ellipse & glass walls */}
      <ellipse cx="58" cy="22" rx="34" ry="5" fill="rgba(255,255,255,0.08)" stroke="rgba(248,250,252,0.8)" strokeWidth="2" />
      <polygon
        points="24,22 92,22 82,114 34,114"
        fill="none"
        stroke="rgba(248,250,252,0.78)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Chilled exterior condensation droplets */}
      {glass.hasIce && (
        <g fill="#e0f2fe" opacity="0.65">
          <circle cx="31" cy="54" r="1.2" />
          <circle cx="34" cy="70" r="1.5" />
          <circle cx="81" cy="61" r="1.4" />
          <circle cx="78" cy="82" r="1.2" />
        </g>
      )}
      {/* Specular shine */}
      <line x1="33" y1="30" x2="39" y2="104" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
      {/* Mint garnish + street straw */}
      {glass.limeSqueezes > 0 && (
        <g transform="translate(74 17) rotate(18)">
          <path d="M0 6 C-6 0, 2 -8, 10 -6 C10 2, 4 8, 0 6 Z" fill="#16a34a" stroke="#14532d" strokeWidth="0.9" />
        </g>
      )}
      {glass.espressoShots > 0 && (
        <line
          x1="64"
          y1="98"
          x2="84"
          y2="4"
          stroke={isTea ? '#f59e0b' : '#1d9c6c'}
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      )}
      {glass.stirPct > 0 && glass.stirPct < 100 && (
        <line x1="48" y1="94" x2="38" y2="6" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Brass street kettle with cloth-sock filter dripping when brewing & visual upgrade tiers. */
export function BrewerCarafeSvg({
  brewing,
  upgradedLevel = 0,
  size = 54,
}: {
  brewing: boolean;
  upgradedLevel?: number;
  size?: number;
}): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 58" width={size} height={Math.round(size * 0.9)} aria-hidden="true">
      <defs>
        <linearGradient id={`kb-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={upgradedLevel >= 2 ? '#fef08a' : '#fde68a'} />
          <stop offset="48%" stopColor={upgradedLevel >= 1 ? '#f2b134' : '#d97706'} />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`cf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5c280e" />
          <stop offset="100%" stopColor="#1e0b04" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="30" cy="53" rx="20" ry="4" fill="rgba(0,0,0,0.45)" />
      {/* Rising steam wisps */}
      <g className={brewing ? 'steam-wisp active' : 'steam-wisp'} stroke="#fff4de" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity={brewing ? 0.85 : 0.32}>
        <path d="M22 14 Q19 8 23 3" />
        <path d="M31 12 Q35 7 31 2" />
        <path d="M40 14 Q37 8 41 4" />
      </g>
      {/* Gooseneck spout */}
      <path d="M16 34 C9 32, 6 24, 9 17" fill="none" stroke={`url(#kb-${uid})`} strokeWidth="4.2" strokeLinecap="round" />
      {/* Brass carafe body */}
      <path d="M16 28 L44 28 L49 48 Q30 53 11 48 Z" fill={`url(#cf-${uid})`} stroke="#e2e8f0" strokeWidth="1.6" />
      <path d="M15 28 L45 28 L46 33 L14 33 Z" fill={`url(#kb-${uid})`} stroke="#78350f" strokeWidth="1.2" />
      {/* Brass funnel & double-filter ring if upgraded */}
      <path d="M14 15 L46 15 L41 28 L19 28 Z" fill={`url(#kb-${uid})`} stroke="#78350f" strokeWidth="1.4" />
      {upgradedLevel >= 1 && (
        <ellipse cx="30" cy="15" rx="16.5" ry="3.6" fill="#fef08a" stroke="#92400e" strokeWidth="1.3" />
      )}
      {upgradedLevel >= 2 && (
        <>
          <circle cx="30" cy="21" r="3" fill="#fff4de" opacity="0.82" />
          <path d="M22 38 L38 38" stroke="#f2b134" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {/* Specular top-left highlight */}
      <line x1="21" y1="18" x2="23" y2="26" stroke="#fffbeb" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
      {/* Teak-wrapped handle */}
      <path d="M45 20 Q56 20 56 32 Q56 42 47 42" fill="none" stroke="#7a4a28" strokeWidth="4" strokeLinecap="round" />
      <path d="M45 20 Q56 20 56 32 Q56 42 47 42" fill="none" stroke="#f2b134" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.65" />
      {brewing && (
        <line x1="30" y1="28" x2="30" y2="43" stroke="#f59e0b" strokeWidth="2.6" strokeDasharray="3 2" />
      )}
    </svg>
  );
}

/** Woven crisscross bamboo steamer basket with rising pandan steam wisps. */
export function BambooSteamerSvg({
  steaming,
  warm,
  size = 54,
}: {
  steaming: boolean;
  warm: boolean;
  size?: number;
}): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 56" width={size} height={Math.round(size * 0.88)} aria-hidden="true">
      <defs>
        <linearGradient id={`bm-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde6b2" />
          <stop offset="48%" stopColor="#d19a4f" />
          <stop offset="100%" stopColor="#6e3c18" />
        </linearGradient>
        <linearGradient id={`bm-lid-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff3d1" />
          <stop offset="55%" stopColor="#d8a258" />
          <stop offset="100%" stopColor="#7c441c" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="50.5" rx="25" ry="4.8" fill="rgba(48,18,4,0.44)" />
      {(steaming || warm) && (
        <g
          className={steaming ? 'steam-wisp active' : 'steam-wisp'}
          stroke="#fff8e7"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          opacity={steaming ? 0.92 : 0.45}
        >
          <path d="M21 17 Q17 10 22 4" />
          <path d="M32 14 Q36 8 31 2" />
          <path d="M43 17 Q39 10 44 4" />
        </g>
      )}
      {/* Steamer woven dome lid with specular rim */}
      <path d="M9.5 27 Q32 12 54.5 27 Z" fill={`url(#bm-lid-${uid})`} stroke="#4f260b" strokeWidth="1.8" />
      <path d="M16 23 Q32 16 44 21" fill="none" stroke="#fffbeb" strokeWidth="1.6" opacity="0.55" strokeLinecap="round" />
      <path d="M25 19 Q32 14.5 39 19" fill="none" stroke="#4f260b" strokeWidth="2.8" strokeLinecap="round" />
      {/* Pandan leaf edge peeking out when warm */}
      {warm && <path d="M11 28 Q20 24.5 26 28 M39 28 Q47 24.5 53 28" stroke="#16a34a" strokeWidth="2.8" strokeLinecap="round" />}
      {/* Woven bamboo cylinder body */}
      <rect x="9" y="27" width="46" height="21.5" rx="4.5" fill={`url(#bm-${uid})`} stroke="#4f260b" strokeWidth="1.8" />
      <path d="M9 34 L55 34 M9 41 L55 41 M20 27 L20 48 M32 27 L32 48 M44 27 L44 48" stroke="#6b3814" strokeWidth="1.2" opacity="0.55" />
      <line x1="13" y1="30" x2="29" y2="30" stroke="#fffbeb" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

/** Physical street-cart objects used directly as tappable buttons on the counter. */
export function PorkTraySvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 64 44" width="52" height="36" aria-hidden="true">
      <ellipse cx="32" cy="39" rx="26" ry="4" fill="rgba(0,0,0,0.4)" />
      <rect x="6" y="10" width="52" height="28" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" />
      <rect x="10" y="14" width="44" height="20" rx="4" fill="#94a3b8" />
      {/* Marinated raw lemongrass pork cutlets */}
      <ellipse cx="24" cy="24" rx="12" ry="7.5" fill="#d9876d" stroke="#8c4431" strokeWidth="1.4" transform="rotate(-8 24 24)" />
      <ellipse cx="40" cy="25" rx="12" ry="7.5" fill="#e2967c" stroke="#8c4431" strokeWidth="1.4" transform="rotate(6 40 25)" />
      <circle cx="22" cy="22" r="1.4" fill="#d9f99d" />
      <circle cx="38" cy="23" r="1.4" fill="#fef08a" />
      <circle cx="44" cy="27" r="1.2" fill="#ef4444" />
    </svg>
  );
}

export function BreadBasketSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 64 44" width="52" height="36" aria-hidden="true">
      <ellipse cx="32" cy="39" rx="25" ry="4" fill="rgba(0,0,0,0.4)" />
      {/* Woven rattan basket */}
      <path d="M8 22 L56 22 L50 37 L14 37 Z" fill="#9c6334" stroke="#5c3618" strokeWidth="1.6" />
      <path d="M11 27 L53 27 M13 32 L51 32 M22 22 L24 37 M32 22 L32 37 M42 22 L40 37" stroke="#6b3e1b" strokeWidth="1.1" opacity="0.6" />
      {/* Crusty Cambodian baguettes peeking out */}
      <ellipse cx="26" cy="18" rx="17" ry="6.5" fill="#e6b86a" stroke="#8c5019" strokeWidth="1.5" transform="rotate(-14 26 18)" />
      <ellipse cx="40" cy="19" rx="16" ry="6.2" fill="#d89d45" stroke="#7c4314" strokeWidth="1.5" transform="rotate(11 40 19)" />
      <path d="M19 16 L24 21 M27 14 L32 19 M37 16 L41 21" stroke="#fff4de" strokeWidth="1.7" strokeLinecap="round" opacity="0.82" />
    </svg>
  );
}

export function EggBasketSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 60 44" width="48" height="36" aria-hidden="true">
      <ellipse cx="30" cy="39" rx="22" ry="4" fill="rgba(0,0,0,0.38)" />
      <path d="M10 24 Q12 38 30 38 Q48 38 50 24 Z" fill="#7a4a28" stroke="#4a2a14" strokeWidth="1.5" />
      <ellipse cx="21" cy="21" rx="7.5" ry="9.5" fill="#f7dec0" stroke="#b5835a" strokeWidth="1.3" transform="rotate(-10 21 21)" />
      <ellipse cx="31" cy="19" rx="7.8" ry="9.8" fill="#fce8cf" stroke="#b5835a" strokeWidth="1.3" />
      <ellipse cx="40" cy="22" rx="7.4" ry="9.2" fill="#edd0ac" stroke="#b5835a" strokeWidth="1.3" transform="rotate(10 40 22)" />
      <ellipse cx="28.5" cy="15.5" rx="2.2" ry="3.2" fill="#ffffff" opacity="0.55" />
    </svg>
  );
}

export function GlazeJarSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 54 46" width="44" height="38" aria-hidden="true">
      <ellipse cx="26" cy="42" rx="16" ry="3.5" fill="rgba(0,0,0,0.4)" />
      {/* Honey-lemongrass glass jar */}
      <rect x="12" y="16" width="24" height="24" rx="6" fill="#f2b134" stroke="#92400e" strokeWidth="1.6" />
      <rect x="14" y="21" width="20" height="17" rx="4" fill="#d97706" opacity="0.6" />
      <rect x="15" y="13" width="18" height="4.5" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
      {/* Bamboo basting brush dipping in */}
      <line x1="25" y1="22" x2="43" y2="5" stroke="#c79553" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M21 20 L27 25 L23 29 L18 24 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
      <line x1="16" y1="20" x2="16" y2="33" stroke="#fffbeb" strokeWidth="2" opacity="0.45" strokeLinecap="round" />
    </svg>
  );
}

export function BambooFanSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 54 46" width="44" height="38" aria-hidden="true">
      <path d="M12 10 Q27 2 42 10 L46 27 Q27 36 8 27 Z" fill="#d8ab6a" stroke="#7a4a28" strokeWidth="1.7" />
      <path d="M15 14 L40 24 M15 24 L40 14 M27 8 L27 30" stroke="#9c6334" strokeWidth="1.1" opacity="0.65" />
      <line x1="27" y1="29" x2="27" y2="43" stroke="#7a4a28" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M16 12 Q27 7 38 12" stroke="#fff4de" strokeWidth="1.5" opacity="0.4" fill="none" />
    </svg>
  );
}

export function SauceBottleSvg(): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 44 52" width="38" height="44" aria-hidden="true">
      <defs>
        <linearGradient id={`sb-body-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="45%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
        <linearGradient id={`sb-cap-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff6b4a" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="48.5" rx="13" ry="3.2" fill="rgba(64,20,4,0.42)" />
      <path d="M19 5 L25 5 L27 16 L17 16 Z" fill={`url(#sb-cap-${uid})`} stroke="#5c1708" strokeWidth="1.5" />
      <rect x="13" y="16" width="18" height="30.5" rx="5.5" fill={`url(#sb-body-${uid})`} stroke="#5c1708" strokeWidth="1.7" />
      <rect x="15" y="25" width="14" height="10.5" rx="2.5" fill="#fffbeb" stroke="#d97706" strokeWidth="0.9" />
      <circle cx="22" cy="30.2" r="2.8" fill="#dc2626" />
      <line x1="16.2" y1="19" x2="16.2" y2="42.5" stroke="#fffbeb" strokeWidth="2.2" opacity="0.62" strokeLinecap="round" />
    </svg>
  );
}

export function CoconutPitcherSvg(): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      <defs>
        <linearGradient id={`cp-${uid}`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#f0fdfa" />
          <stop offset="100%" stopColor="#99f6e4" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43.5" rx="14.5" ry="3.4" fill="rgba(19,78,74,0.38)" />
      <path d="M12 16 L36 16 L33 40 Q24 43.5 15 40 Z" fill={`url(#cp-${uid})`} stroke="#115e59" strokeWidth="1.9" />
      <path d="M35 20 Q43.5 20 43.5 28 Q43.5 34 34 34" fill="none" stroke="#115e59" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M12 16 L6.5 12.5 L13 21" fill={`url(#cp-${uid})`} stroke="#115e59" strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="24" cy="16" rx="11.5" ry="3.8" fill="#ffffff" stroke="#0f766e" strokeWidth="1.4" />
      <line x1="16.5" y1="21" x2="17.5" y2="37" stroke="#ffffff" strokeWidth="2.4" opacity="0.85" strokeLinecap="round" />
    </svg>
  );
}

export function KraftPaperStackSvg(): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 54 44" width="46" height="38" aria-hidden="true">
      <defs>
        <linearGradient id={`kp-top-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6dfba" />
          <stop offset="60%" stopColor="#d9b37c" />
          <stop offset="100%" stopColor="#a87b43" />
        </linearGradient>
      </defs>
      <ellipse cx="27" cy="39.5" rx="22.5" ry="3.8" fill="rgba(64,28,6,0.4)" />
      <rect x="9" y="15" width="36" height="22" rx="3.5" fill="#9c723f" stroke="#5c3618" strokeWidth="1.6" transform="rotate(-4 27 26)" />
      <rect x="9" y="11" width="36" height="22" rx="3.5" fill={`url(#kp-top-${uid})`} stroke="#5c3618" strokeWidth="1.7" transform="rotate(2 27 22)" />
      <line x1="12" y1="14" x2="34" y2="15" stroke="#fffbeb" strokeWidth="1.6" opacity="0.55" strokeLinecap="round" />
      <line x1="27" y1="11" x2="27" y2="33" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="3 2" />
      <circle cx="36" cy="22" r="5" fill="rgba(220,38,38,0.12)" stroke="#991b1b" strokeWidth="1.4" strokeDasharray="2 1.5" />
    </svg>
  );
}

export function MilkTinSvg({ isSyrup = false }: { isSyrup?: boolean }): React.ReactElement {
  return (
    <svg viewBox="0 0 50 52" width="42" height="44" aria-hidden="true">
      <ellipse cx="25" cy="48" rx="15" ry="3.4" fill="rgba(0,0,0,0.4)" />
      {isSyrup ? (
        <>
          <path d="M14 16 L36 16 L38 43 Q25 47 12 43 Z" fill="#f2b134" stroke="#92400e" strokeWidth="1.7" />
          <path d="M36 21 Q44 21 44 29 Q44 36 37 36" fill="none" stroke="#92400e" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="25" cy="16" rx="11" ry="3.2" fill="#fef08a" stroke="#92400e" strokeWidth="1.4" />
          <line x1="18" y1="21" x2="17" y2="39" stroke="#fffbeb" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="12" y="13" width="26" height="33" rx="3.5" fill="#fff4de" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="12" y="21" width="26" height="15" fill="#1d4ed8" />
          <circle cx="25" cy="28.5" r="5" fill="#f2b134" />
          <ellipse cx="25" cy="13" rx="13" ry="3.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.3" />
          <ellipse cx="19" cy="13" rx="2.2" ry="1.1" fill="#334155" />
          <ellipse cx="31" cy="13" rx="2.2" ry="1.1" fill="#334155" />
        </>
      )}
    </svg>
  );
}

export function IceBucketSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 54 48" width="44" height="40" aria-hidden="true">
      <ellipse cx="27" cy="44" rx="18" ry="3.5" fill="rgba(0,0,0,0.4)" />
      {/* Crushed ice mound */}
      <g fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.2">
        <rect x="14" y="10" width="10" height="9" rx="2" transform="rotate(-12 19 14)" />
        <rect x="24" y="8" width="11" height="10" rx="2" transform="rotate(8 29 13)" />
        <rect x="33" y="12" width="9" height="9" rx="2" transform="rotate(18 37 16)" />
      </g>
      {/* Brushed steel bucket */}
      <path d="M10 18 L44 18 L40 42 Q27 45 14 42 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.7" />
      <line x1="15" y1="22" x2="17" y2="39" stroke="#ffffff" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
      <path d="M12 24 L42 24" stroke="#64748b" strokeWidth="1.2" opacity="0.6" />
    </svg>
  );
}

export function LimeBasketSvg(): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 56 46" width="46" height="38" aria-hidden="true">
      <defs>
        <radialGradient id={`lm-g-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="55%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </radialGradient>
        <linearGradient id={`lm-bsk-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c98548" />
          <stop offset="100%" stopColor="#6b3714" />
        </linearGradient>
      </defs>
      <ellipse cx="28" cy="41.5" rx="20.5" ry="3.8" fill="rgba(56,22,4,0.42)" />
      <path d="M10 24 Q12 40 28 40 Q44 40 46 24 Z" fill={`url(#lm-bsk-${uid})`} stroke="#451a03" strokeWidth="1.7" />
      <circle cx="20" cy="21" r="8.2" fill={`url(#lm-g-${uid})`} stroke="#052e16" strokeWidth="1.5" />
      <circle cx="35.5" cy="22" r="8.2" fill={`url(#lm-g-${uid})`} stroke="#052e16" strokeWidth="1.5" />
      <circle cx="28" cy="18" r="7.8" fill="#15803d" stroke="#052e16" strokeWidth="1.5" />
      <circle cx="28" cy="18" r="5.5" fill="#bef264" />
      <path d="M23 18 L33 18 M28 13 L28 23" stroke="#f7fee7" strokeWidth="1.2" />
      <ellipse cx="17.5" cy="17.5" rx="2.4" ry="1.2" fill="#ffffff" opacity="0.55" transform="rotate(-28 17.5 17.5)" />
      <ellipse cx="33.5" cy="18" rx="2.2" ry="1.1" fill="#ffffff" opacity="0.52" transform="rotate(-24 33.5 18)" />
    </svg>
  );
}

export function GlassStackSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 52 50" width="44" height="42" aria-hidden="true">
      <ellipse cx="26" cy="46" rx="16" ry="3.5" fill="rgba(0,0,0,0.38)" />
      <polygon points="15,16 37,16 34,44 18,44" fill="rgba(226,232,240,0.22)" stroke="#e2e8f0" strokeWidth="1.8" />
      <polygon points="17,8 35,8 33,24 19,24" fill="rgba(226,232,240,0.18)" stroke="#f8fafc" strokeWidth="1.6" />
      <line x1="20" y1="12" x2="22" y2="40" stroke="#ffffff" strokeWidth="2" opacity="0.48" strokeLinecap="round" />
    </svg>
  );
}

export function BarSpoonSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 46 46" width="38" height="38" aria-hidden="true">
      <line x1="12" y1="36" x2="36" y2="8" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="11" cy="36" rx="6.5" ry="4" transform="rotate(-42 11 36)" fill="#f8fafc" stroke="#64748b" strokeWidth="1.3" />
      <circle cx="37" cy="7" r="2.6" fill="#f2b134" />
    </svg>
  );
}

export function DamascusCleaverSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 74 30" width="66" height="26" aria-hidden="true">
      <rect x="4" y="6" width="44" height="19" rx="2.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.4" />
      <path d="M8 10 Q18 14 28 10 T44 12 M8 17 Q18 20 28 16 T44 18" fill="none" stroke="#64748b" strokeWidth="1" opacity="0.55" />
      <circle cx="10" cy="11" r="2" fill="#334155" />
      <rect x="48" y="9" width="22" height="9" rx="4" fill="#7a4a28" stroke="#3f2310" strokeWidth="1.4" />
      <circle cx="55" cy="13.5" r="1.4" fill="#f2b134" />
      <circle cx="63" cy="13.5" r="1.4" fill="#f2b134" />
    </svg>
  );
}

export function JasminePotSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 44 48" width="38" height="42" aria-hidden="true">
      <path d="M12 28 L32 28 L29 44 L15 44 Z" fill="#b45309" stroke="#7c2d12" strokeWidth="1.4" />
      <rect x="10" y="25" width="24" height="4.5" rx="1.8" fill="#d97706" stroke="#7c2d12" strokeWidth="1.2" />
      <path d="M22 25 C15 19, 10 14, 15 11 C19 14, 21 19, 22 25 Z" fill="#15803d" />
      <path d="M22 25 C29 19, 34 14, 29 11 C25 14, 23 19, 22 25 Z" fill="#16a34a" />
      <path d="M22 25 L22 10" stroke="#15803d" strokeWidth="2" />
      <circle cx="16" cy="13" r="3" fill="#fffdf5" />
      <circle cx="28" cy="13" r="3" fill="#fffdf5" />
      <circle cx="22" cy="9" r="3.4" fill="#fffdf5" />
      <circle cx="22" cy="9" r="1.2" fill="#f2b134" />
    </svg>
  );
}

/** Shop physical equipment illustrations (replaces emoji icons). */
export function UpgradeObjectSvg({ id }: { id: string }): React.ReactElement {
  switch (id) {
    case 'charcoal_grade':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <ellipse cx="32" cy="44" rx="24" ry="5" fill="rgba(228,87,46,0.35)" />
          <path d="M12 36 L22 24 L34 38 Z" fill="#27272a" stroke="#e4572e" strokeWidth="1.5" />
          <path d="M26 38 L38 22 L52 36 Z" fill="#18181b" stroke="#f2b134" strokeWidth="1.5" />
          <path d="M28 24 Q32 8 38 19 Q42 12 40 28 Q32 32 28 24 Z" fill="#e4572e" />
          <path d="M31 24 Q34 14 37 22 Q34 28 31 24 Z" fill="#fef08a" />
        </svg>
      );
    case 'wide_grill':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <rect x="6" y="14" width="52" height="26" rx="4" fill="#27272a" stroke="#64748b" strokeWidth="2" />
          {[14, 22, 30, 38, 46, 54].map((x) => (
            <line key={x} x1={x} y1="15" x2={x} y2="39" stroke="#94a3b8" strokeWidth="2.4" />
          ))}
          <rect x="10" y="34" width="44" height="5" rx="2" fill="#e4572e" opacity="0.7" />
        </svg>
      );
    case 'damascus_cleaver':
      return <DamascusCleaverSvg />;
    case 'brass_brewer':
      return <BrewerCarafeSvg brewing={false} upgradedLevel={2} size={52} />;
    case 'double_board':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <rect x="6" y="16" width="24" height="24" rx="4" fill="#9c6334" stroke="#5c3618" strokeWidth="1.8" />
          <rect x="34" y="16" width="24" height="24" rx="4" fill="#b47442" stroke="#5c3618" strokeWidth="1.8" />
          <line x1="10" y1="22" x2="26" y2="22" stroke="#e5b884" strokeWidth="1.2" opacity="0.5" />
          <line x1="38" y1="22" x2="54" y2="22" stroke="#e5b884" strokeWidth="1.2" opacity="0.5" />
        </svg>
      );
    case 'extra_seat':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <ellipse cx="32" cy="18" rx="20" ry="6.5" fill="#b47442" stroke="#5c3618" strokeWidth="2" />
          <ellipse cx="32" cy="16.5" rx="14" ry="3.5" fill="#d99f62" opacity="0.6" />
          <line x1="18" y1="23" x2="13" y2="46" stroke="#7c4a21" strokeWidth="4" strokeLinecap="round" />
          <line x1="46" y1="23" x2="51" y2="46" stroke="#7c4a21" strokeWidth="4" strokeLinecap="round" />
          <line x1="32" y1="24" x2="32" y2="47" stroke="#5c3618" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="16" y1="36" x2="48" y2="36" stroke="#9c6334" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'speed_stations':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <circle cx="28" cy="28" r="16" fill="#1e293b" stroke="#64748b" strokeWidth="2.2" />
          <circle cx="28" cy="28" r="4" fill="#f2b134" />
          <path d="M28 14 C35 14, 38 22, 31 26 C35 28, 34 38, 28 42 C21 42, 18 34, 25 30 C21 28, 22 18, 28 14 Z" fill="#94a3b8" opacity="0.9" />
          <path d="M46 14 L54 14 M44 24 L56 24 M46 34 L54 34" stroke="#f2b134" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M51 10 L56 14 L51 18" fill="none" stroke="#e4572e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'festive_decor':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <path d="M4 12 Q32 34 60 12" fill="none" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="12" cy="18" r="5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="22" cy="23" r="5.5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />
          <circle cx="32" cy="25" r="6" fill="#ea580c" stroke="#9a3412" strokeWidth="1.2" />
          <circle cx="42" cy="23" r="5.5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />
          <circle cx="52" cy="18" r="5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          <line x1="32" y1="31" x2="32" y2="41" stroke="#b45309" strokeWidth="1.8" />
          <path d="M27 42 Q32 36 37 42 L39 46 H25 Z" fill="#f2b134" stroke="#92400e" strokeWidth="1.3" />
        </svg>
      );
    case 'helper_restock':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <path d="M16 48 C17 31, 47 31, 48 48 Z" fill="#0f766e" stroke="#134e4a" strokeWidth="1.8" />
          <path d="M25 34 L25 48 M39 34 L39 48" stroke="#fef3c7" strokeWidth="2.4" />
          <rect x="23" y="39" width="18" height="9" rx="2" fill="#fef3c7" stroke="#d6c5a3" strokeWidth="1" />
          <circle cx="32" cy="21" r="10.5" fill="#ecc19c" stroke="#9c6334" strokeWidth="1.5" />
          <path d="M21 19 C22 9, 42 9, 43 19 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
          <path d="M20 18 Q32 14 44 18" stroke="#f59e0b" strokeWidth="2.2" fill="none" />
          <circle cx="28.5" cy="22" r="1.4" fill="#1e130e" />
          <circle cx="35.5" cy="22" r="1.4" fill="#1e130e" />
          <path d="M28 26 Q32 29 36 26" fill="none" stroke="#7c2d12" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'toast_rack':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <rect x="6" y="34" width="52" height="6" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="1.6" />
          <line x1="12" y1="34" x2="12" y2="44" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <line x1="52" y1="34" x2="52" y2="44" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <path d="M10 26 C12 14, 24 11, 32 11 C40 11, 52 14, 54 26 C52 34, 40 36, 32 36 C24 36, 12 34, 10 26 Z" fill="#d89231" stroke="#78350f" strokeWidth="1.8" />
          <path d="M20 15 Q24 23 27 31 M31 13 Q35 22 38 31 M42 15 Q45 22 47 29" stroke="#fef3c7" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M16 42 Q32 48 48 42" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.85" />
        </svg>
      );
    case 'dual_coaster':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <ellipse cx="21" cy="40" rx="14" ry="5.5" fill="#d9a15a" stroke="#78350f" strokeWidth="1.5" />
          <ellipse cx="43" cy="40" rx="14" ry="5.5" fill="#d9a15a" stroke="#78350f" strokeWidth="1.5" />
          <polygon points="12,12 30,12 27,39 15,39" fill="#5c280e" stroke="#e2e8f0" strokeWidth="1.6" />
          <rect x="14.5" y="28" width="13" height="10" fill="#fef3c7" />
          <line x1="23" y1="14" x2="27" y2="5" stroke="#1d9c6c" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="34,12 52,12 49,39 37,39" fill="#c2410c" stroke="#e2e8f0" strokeWidth="1.6" />
          <circle cx="43" cy="24" r="5" fill="#bef264" stroke="#15803d" strokeWidth="1.4" />
          <line x1="45" y1="14" x2="49" y2="5" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'heat_lamp':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <path d="M10 46 L54 24" stroke="#fde047" strokeWidth="0" />
          <polygon points="20,26 44,26 56,48 8,48" fill="rgba(251,191,36,0.28)" />
          <line x1="32" y1="2" x2="32" y2="12" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <path d="M16 26 C16 14, 48 14, 48 26 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1.8" />
          <ellipse cx="32" cy="26" rx="16" ry="4" fill="#fef08a" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="32" cy="27" r="5" fill="#fffbeb" />
        </svg>
      );
    case 'tip_jar':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <rect x="18" y="18" width="28" height="26" rx="7" fill="#fbbf24" stroke="#78350f" strokeWidth="1.8" />
          <rect x="22" y="12" width="20" height="7" rx="2.5" fill="#b45309" stroke="#451a03" strokeWidth="1.4" />
          <circle cx="28" cy="30" r="5" fill="#fef08a" stroke="#b45309" strokeWidth="1.3" />
          <circle cx="37" cy="33" r="5" fill="#fde047" stroke="#b45309" strokeWidth="1.3" />
          <circle cx="32" cy="25" r="4.5" fill="#fffbeb" stroke="#d97706" strokeWidth="1.2" />
          <path d="M32 4 L33.5 8 L38 8.5 L34.5 11.5 L35.5 15 L32 13 L28.5 15 L29.5 11.5 L26 8.5 L30.5 8 Z" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
        </svg>
      );
    case 'sugarcane_press':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <rect x="12" y="16" width="28" height="26" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
          <circle cx="26" cy="26" r="8" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
          <path d="M8 10 L42 30" stroke="#65a30d" strokeWidth="6" strokeLinecap="round" />
          <path d="M8 10 L42 30" stroke="#bef264" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 6" />
          <polygon points="44,24 56,24 54,44 46,44" fill="#d9f99d" stroke="#4d7c0f" strokeWidth="1.6" />
          <ellipse cx="50" cy="25" rx="6" ry="2.2" fill="#ecfccb" />
        </svg>
      );
    case 'prem_pork':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <path d="M10 28 C10 14, 28 10, 42 14 C54 18, 56 32, 46 39 C34 45, 10 40, 10 28 Z" fill="#b45309" stroke="#451a03" strokeWidth="1.8" />
          <path d="M18 22 L44 26 M20 31 L42 34" stroke="#1a0903" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
          <circle cx="24" cy="20" r="2.2" fill="#1e293b" />
          <circle cx="34" cy="23" r="2" fill="#1e293b" />
          <circle cx="30" cy="30" r="2" fill="#fde047" />
          <circle cx="48" cy="14" r="6" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
          <text x="48" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#78350f">+</text>
        </svg>
      );
    case 'prem_drinks':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <ellipse cx="22" cy="29" rx="10" ry="13" transform="rotate(-18 22 29)" fill="#5c280e" stroke="#2d1104" strokeWidth="1.6" />
          <path d="M22 17 Q18 29 22 41" fill="none" stroke="#c99362" strokeWidth="1.8" transform="rotate(-18 22 29)" />
          <path d="M32 34 C34 18, 48 16, 52 28 C46 40, 36 42, 32 34 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.5" />
          <path d="M35 32 Q42 26 48 27" stroke="#bbf7d0" strokeWidth="1.4" fill="none" />
          <circle cx="50" cy="14" r="6" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
          <text x="50" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#78350f">+</text>
        </svg>
      );
    case 'prem_produce':
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <ellipse cx="26" cy="30" rx="14" ry="11" fill="#f59e0b" stroke="#b45309" strokeWidth="1.6" transform="rotate(-12 26 30)" />
          <path d="M30 22 C36 10, 50 12, 48 24 C42 30, 34 28, 30 22 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          <path d="M10 34 Q18 42 32 40" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="38" r="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
          <circle cx="50" cy="14" r="6" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
          <text x="50" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#78350f">+</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 52" width="56" height="46" aria-hidden="true">
          <path d="M4 12 Q32 18 60 12" fill="none" stroke="#52525b" strokeWidth="1.6" />
          <ellipse cx="20" cy="28" rx="9" ry="12" fill="#e4572e" stroke="#f2b134" strokeWidth="1.5" />
          <ellipse cx="44" cy="28" rx="9" ry="12" fill="#f2b134" stroke="#b45309" strokeWidth="1.5" />
          <line x1="20" y1="40" x2="20" y2="48" stroke="#f2b134" strokeWidth="2" />
          <line x1="44" y1="40" x2="44" y2="48" stroke="#e4572e" strokeWidth="2" />
        </svg>
      );
  }
}

/** Picture-step icon for the one-card New Dish Intro modal. */
export function DishStepIconSvg({ iconKey }: { iconKey: string }): React.ReactElement {
  switch (iconKey) {
    case 'kettle':
      return <BrewerCarafeSvg brewing={true} size={38} />;
    case 'glass':
      return <GlassStackSvg />;
    case 'milk':
      return <MilkTinSvg isSyrup={false} />;
    case 'syrup':
      return <MilkTinSvg isSyrup={true} />;
    case 'ice':
      return <IceBucketSvg />;
    case 'espresso':
      return <DishPreviewSvg dishId="coffee" size={38} />;
    case 'tea':
      return <DishPreviewSvg dishId="lime_tea" size={38} />;
    case 'lime':
      return <LimeBasketSvg />;
    case 'stir':
      return <BarSpoonSvg />;
    case 'bread':
      return <BreadBasketSvg />;
    case 'split':
    case 'pate':
      return <GnPanArtSvg id="pate" />;
    case 'pork':
      return <GrillItemSvg type="pork" progress={74} glazed />;
    case 'egg':
      return <GrillItemSvg type="egg" progress={70} />;
    case 'pickles':
      return <GnPanArtSvg id="pickles" />;
    case 'herbs':
      return <GnPanArtSvg id="herbs" />;
    case 'chili':
      return <GnPanArtSvg id="chili" />;
    case 'veggies':
    case 'toppings':
      return (
        <svg viewBox="0 0 38 38" width="38" height="38" aria-hidden="true">
          {/* Orange carrot & ivory daikon pickles (left) */}
          <path d="M5 23 Q12 14 20 17" stroke="#f97316" strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <path d="M7 27 Q14 19 22 22" stroke="#fff7ed" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Crisp green cucumber coin + cilantro leaf (top-right) */}
          <circle cx="22" cy="13" r="6.4" fill="#bef264" stroke="#15803d" strokeWidth="1.8" />
          <circle cx="22" cy="13" r="3" fill="#ecfccb" />
          <path d="M24 14 C25 7, 34 7, 34 15 C31 19, 25 18, 24 14 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" />
          {/* Glossy red chili pepper (bottom-right) */}
          <path
            d="M17 30 C21 32, 29 30, 33 23 C34.5 21, 32.5 19, 30 20.5 C26.5 22.5, 22.5 27, 17 28 Z"
            fill="#dc2626"
            stroke="#7f1d1d"
            strokeWidth="1.3"
          />
          <path d="M32.5 20.5 L35.5 18" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'veggies_no_chili':
      return (
        <svg viewBox="0 0 38 38" width="38" height="38" aria-hidden="true">
          {/* Orange carrot & ivory daikon pickles (left) */}
          <path d="M5 24 Q12 14 21 17" stroke="#f97316" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M7 28 Q15 19 24 22" stroke="#fff7ed" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          <path d="M9 19 Q16 12 24 14" stroke="#ea580c" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Crisp green cucumber coins + cilantro leaves (right, no chili) */}
          <circle cx="25" cy="15" r="6.8" fill="#bef264" stroke="#15803d" strokeWidth="1.9" />
          <circle cx="25" cy="15" r="3.2" fill="#ecfccb" />
          <circle cx="27" cy="26" r="5.8" fill="#86efac" stroke="#15803d" strokeWidth="1.7" />
          <circle cx="27" cy="26" r="2.6" fill="#ecfccb" />
          <path d="M18 25 C19 18, 28 18, 28 25 C25 29, 19 28, 18 25 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" />
        </svg>
      );
    case 'sauce':
      return <SauceBottleSvg />;
    case 'wrap':
      return <KraftPaperStackSvg />;
    case 'steamer':
      return <BambooSteamerSvg steaming={true} warm={true} size={42} />;
    case 'bowl':
      return <DishPreviewSvg dishId="mango_rice" size={38} />;
    case 'plate':
      return <DishPreviewSvg dishId="bai_sach_chrouk" size={38} />;
    case 'mango':
      return <GnPanArtSvg id="mango" />;
    case 'coconut':
      return <CoconutPitcherSvg />;
    case 'noodle_bowl':
      return (
        <svg viewBox="0 0 36 36" width="38" height="38" aria-hidden="true">
          <path d="M5 17 Q6 30 18 30 Q30 30 31 17 Z" fill="#f8fafc" stroke="#1e3a5f" strokeWidth="1.9" />
          <ellipse cx="18" cy="17" rx="13" ry="4.4" fill="#e2e8f0" stroke="#1e3a5f" strokeWidth="1.4" />
        </svg>
      );
    case 'noodles':
      return (
        <svg viewBox="0 0 36 36" width="38" height="38" aria-hidden="true">
          <ellipse cx="18" cy="22" rx="12" ry="7.5" fill="#d97706" stroke="#78350f" strokeWidth="1.6" />
          <ellipse cx="18" cy="18" rx="10.5" ry="6" fill="#fefce8" stroke="#d6caa6" strokeWidth="1.4" />
          <path d="M10 18 Q18 12 26 18" fill="none" stroke="#e5dcc3" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 21 Q18 15 25 21" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'nbc_veg':
      return (
        <svg viewBox="0 0 36 36" width="38" height="38" aria-hidden="true">
          <circle cx="13" cy="20" r="6.5" fill="#86efac" stroke="#14532d" strokeWidth="1.6" />
          <circle cx="13" cy="20" r="3" fill="#ecfccb" />
          <path d="M19 25 L29 14" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 17 Q24 10 29 16 Q24 22 18 17 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
          <path d="M10 13 Q18 10 24 14" fill="none" stroke="#f5d0fe" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'gravy_pot':
      return (
        <svg viewBox="0 0 36 36" width="38" height="38" aria-hidden="true">
          <path d="M8 14 H28 V26 Q28 30 18 30 Q8 30 8 26 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.6" />
          <ellipse cx="18" cy="14" rx="10" ry="3.8" fill="#ca9a17" stroke="#475569" strokeWidth="1.4" />
          <line x1="21" y1="14" x2="29" y2="5" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14 9 Q15 6 14 4" fill="none" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'sugarcane':
      return <DishPreviewSvg dishId="sugarcane" size={38} />;
    default:
      return <DishPreviewSvg dishId="num_pang" size={38} />;
  }
}

/** Clean custom SVG icons for Badges (zero emojis). */
export function BadgeIconSvg({ iconKey }: { iconKey: string }): React.ReactElement {
  switch (iconKey) {
    case 'plate':
      return <DishPreviewSvg dishId="num_pang" size={34} />;
    case 'flame':
      return <UpgradeObjectSvg id="charcoal_grade" />;
    case 'coffee':
      return <DishPreviewSvg dishId="coffee" size={34} />;
    case 'citrus':
      return <DishPreviewSvg dishId="lime_tea" size={34} />;
    case 'knife':
      return <DamascusCleaverSvg />;
    case 'star':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
          <polygon points="18,3 22.6,12.4 33,13.9 25.5,21.2 27.3,31.5 18,26.6 8.7,31.5 10.5,21.2 3,13.9 13.4,12.4" fill="#f2b134" stroke="#92400e" strokeWidth="1.5" />
        </svg>
      );
    case 'receipt':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
          <path d="M8 4 L28 4 L28 32 L24 29 L21 32 L18 29 L15 32 L12 29 L8 32 Z" fill="#fff4de" stroke="#7a4a28" strokeWidth="1.6" />
          <line x1="12" y1="11" x2="24" y2="11" stroke="#7a4a28" strokeWidth="2" />
          <line x1="12" y1="17" x2="22" y2="17" stroke="#2e9e6b" strokeWidth="2" />
          <line x1="12" y1="23" x2="20" y2="23" stroke="#e4572e" strokeWidth="2" />
        </svg>
      );
    case 'lantern':
      return <UpgradeObjectSvg id="night_decor" />;
    case 'egg':
      return <GrillItemSvg type="egg" progress={72} />;
    case 'crown':
    default:
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
          <path d="M5 27 L8 12 L14 19 L18 8 L22 19 L28 12 L31 27 Z" fill="#f2b134" stroke="#92400e" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="6" y="27" width="24" height="4" rx="1.5" fill="#e4572e" />
        </svg>
      );
  }
}

/** Compact dish/drink icon for order tickets and the Recipe Codex. */
export function DishPreviewSvg({ dishId, size = 28 }: { dishId: DishId; size?: number }): React.ReactElement {
  if (dishId === 'coffee') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <polygon points="9,8 27,8 24,32 12,32" fill="#451a03" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="11.5" y="21" width="13" height="10" fill="#fef3c7" />
        <rect x="13" y="11" width="5" height="5" rx="1" fill="#e0f2fe" opacity="0.85" />
        <line x1="20" y1="10" x2="26" y2="2" stroke="#1d9c6c" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (dishId === 'lime_tea') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <polygon points="9,8 27,8 24,32 12,32" fill="#c2410c" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="11.5" y="22" width="13" height="9" fill="#fbbf24" />
        <circle cx="18" cy="16" r="5" fill="#15803d" />
        <circle cx="18" cy="16" r="3.6" fill="#bef264" />
        <line x1="21" y1="10" x2="26" y2="2" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (dishId === 'sugarcane') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="caneCupGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d9f99d" />
            <stop offset="48%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#3f6212" />
          </linearGradient>
        </defs>
        <ellipse cx="18" cy="33" rx="9" ry="2.2" fill="rgba(42,66,12,0.34)" />
        <polygon points="8.5,8 27.5,8 24.5,32 11.5,32" fill="url(#caneCupGrad)" stroke="#365314" strokeWidth="1.7" />
        <ellipse cx="18" cy="9.5" rx="8.8" ry="2.8" fill="#f7fee7" stroke="#65a30d" strokeWidth="1" />
        <rect x="12" y="13" width="5.2" height="5.2" rx="1.2" fill="#ffffff" opacity="0.82" />
        <rect x="18.8" y="16" width="4.6" height="4.6" rx="1.1" fill="#e0f2fe" opacity="0.8" />
        <line x1="12.8" y1="12" x2="14.2" y2="29" stroke="#ffffff" strokeWidth="1.6" opacity="0.48" strokeLinecap="round" />
        <line x1="21" y1="10" x2="26.5" y2="2" stroke="#15803d" strokeWidth="2.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (dishId === 'mango_rice') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <path d="M5 18 Q6 31 18 31 Q30 31 31 18 Z" fill="#f8fafc" stroke="#0f766e" strokeWidth="2" />
        <ellipse cx="14" cy="17" rx="7" ry="4.2" fill="#f0f7e6" />
        <ellipse cx="22" cy="15" rx="7.5" ry="4.5" fill="#f59e0b" transform="rotate(-12 22 15)" />
        <path d="M10 17 Q18 11 25 16" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (dishId === 'num_banh_chok') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <path d="M5 17 Q6 30 18 30 Q30 30 31 17 Z" fill="#f8fafc" stroke="#1e3a5f" strokeWidth="1.8" />
        <ellipse cx="18" cy="17" rx="12.5" ry="4.5" fill="#ca9a17" stroke="#713f12" strokeWidth="1.2" />
        <ellipse cx="15" cy="16.5" rx="6.2" ry="2.8" fill="#fefce8" />
        <circle cx="22" cy="16" r="2.6" fill="#22c55e" stroke="#14532d" strokeWidth="0.9" />
      </svg>
    );
  }
  if (dishId === 'bai_sach_chrouk') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <ellipse cx="18" cy="20" rx="15" ry="11" fill="#f8fafc" stroke="#475569" strokeWidth="1.8" />
        <ellipse cx="13" cy="20" rx="6" ry="5" fill="#fff" stroke="#cbd5e1" />
        <circle cx="13" cy="19.5" r="2.6" fill="#f59e0b" />
        <rect x="18" y="15" width="10" height="8" rx="3" fill="#9c4119" />
      </svg>
    );
  }
  const isSpecial = dishId === 'num_pang_special';
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      <ellipse cx="18" cy="20" rx="15" ry="9" fill="#c97d22" stroke="#6b3410" strokeWidth="1.8" />
      <rect x="7" y="18" width="22" height="4.5" rx="2" fill="#8d3614" />
      <path d="M8 18 Q13 13 18 18 Q23 13 28 18" fill="#fb923c" />
      {isSpecial && <circle cx="18" cy="14" r="3.4" fill="#f59e0b" stroke="#fff" strokeWidth="1.2" />}
      <circle cx="23" cy="17" r="1.8" fill="#dc2626" />
    </svg>
  );
}

export function RestingMiniIcon({
  type,
  appearance,
}: {
  type: GrillItemType;
  appearance: Exclude<SearAppearance, 'raw' | 'burnt'>;
}): React.ReactElement {
  const fill =
    type === 'baguette'
      ? '#d48d2d'
      : type === 'egg'
      ? '#f59e0b'
      : appearance === 'charred'
      ? '#3d1e15'
      : appearance === 'golden'
      ? '#a8471c'
      : '#c9785c';
  return (
    <svg viewBox="0 0 28 18" width="24" height="16" aria-hidden="true">
      {type === 'egg' ? (
        <>
          <ellipse cx="14" cy="9" rx="11" ry="7" fill="#fffdf8" stroke="#c26d1f" strokeWidth="1.2" />
          <circle cx="14" cy="9" r="3.5" fill={fill} />
        </>
      ) : (
        <rect x="2" y="3" width="24" height="12" rx="5" fill={fill} stroke="#2a1206" strokeWidth="1.3" />
      )}
    </svg>
  );
}

/** Realistic, shaded, expressive Phnom Penh customer portrait with natural blinking & moods. */
export function CustomerAvatarSvg({
  char,
  mood = 'calm',
  compact = false,
}: {
  char: RegularCharacter;
  mood?: CustomerMood;
  compact?: boolean;
}): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const skinLight = shadeHex(char.skin, 0.22);
  const skinDark = shadeHex(char.skin, -0.22);
  const shirtLight = shadeHex(char.shirt, 0.16);
  const shirtDark = shadeHex(char.shirt, -0.26);
  const hairHighlight = shadeHex(char.hair, char.hair === '#cbd5e1' ? 0.22 : 0.28);

  const faceShape = char.faceShape || 'oval';
  const facePath =
    faceShape === 'square'
      ? 'M25 32 C25 18, 59 18, 59 32 L58 46 C57 54, 49 58, 42 58 C35 58, 27 54, 26 46 Z'
      : faceShape === 'round'
      ? 'M23 36 C23 19, 61 19, 61 36 C61 52, 52 58, 42 58 C32 58, 23 52, 23 36 Z'
      : faceShape === 'heart'
      ? 'M24 33 C24 19, 60 19, 60 33 C59 47, 50 56, 42 58 C34 56, 25 47, 24 33 Z'
      : 'M24 34 C24 18, 60 18, 60 34 C60 49, 51 58, 42 58 C33 58, 24 49, 24 34 Z';

  const happy = mood === 'happy' || mood === 'greeting';
  const impatient = mood === 'impatient';
  const critique = mood === 'critique';

  // Articulated eyebrow tilt per mood
  const leftBrow = impatient
    ? 'M30 31.5 L38 33.8'
    : happy
    ? 'M29.5 31 Q34 28.5 38.5 30.8'
    : critique
    ? 'M30 33 Q34 30.5 38.5 31.8'
    : 'M30 32.5 Q34 30.8 38.5 32.2';
  const rightBrow = impatient
    ? 'M46 33.8 L54 31.5'
    : happy
    ? 'M45.5 30.8 Q50 28.5 54.5 31'
    : critique
    ? 'M45.5 31.8 Q50 30.5 54 33'
    : 'M45.5 32.2 Q50 30.8 54 32.5';

  return (
    <svg
      className={`${compact ? 'cust-svg-compact' : 'cust-svg'} cust-breathe ${mood === 'impatient' ? 'impatient' : ''}`}
      viewBox="0 0 84 102"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`sk-${uid}`} cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="68%" stopColor={char.skin} />
          <stop offset="100%" stopColor={skinDark} />
        </radialGradient>
        <linearGradient id={`sh-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shirtLight} />
          <stop offset="58%" stopColor={char.shirt} />
          <stop offset="100%" stopColor={shirtDark} />
        </linearGradient>
        <linearGradient id={`hr-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hairHighlight} />
          <stop offset="45%" stopColor={char.hair} />
          <stop offset="100%" stopColor={shadeHex(char.hair, -0.35)} />
        </linearGradient>
      </defs>

      {/* Back hair volume for long styles */}
      {(char.style === 'bob' || char.style === 'ponytail' || char.style === 'braid' || char.style === 'floral_bun') && (
        <ellipse cx="42" cy="39" rx="22.5" ry="22" fill={char.hair} />
      )}
      {char.style === 'ponytail' && (
        <path d="M58 29 C69 32, 72 48, 66 64 C62 56, 61 43, 56 36 Z" fill={char.hair} stroke={shadeHex(char.hair, -0.4)} strokeWidth="1" />
      )}

      {/* Shoulders & outfit with realistic fabric shading */}
      <path
        d={
          char.body === 'broad'
            ? 'M6 102 C7 63, 77 63, 78 102 Z'
            : char.body === 'round'
            ? 'M11 102 C12 63, 72 63, 73 102 Z'
            : 'M14 102 C15 64, 69 64, 70 102 Z'
        }
        fill={`url(#sh-${uid})`}
        stroke="#0f172a"
        strokeWidth="1.8"
      />
      {/* Shirt collar / lapel / accessories */}
      <path d="M29 66 Q42 75 55 66" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.2" strokeLinecap="round" />
      {char.acc === 'tote' && (
        <path d="M24 68 L28 102" stroke="#f5f0e1" strokeWidth="4.6" opacity="0.88" />
      )}
      {char.acc === 'krama' && (
        <>
          <path d="M23 68 Q42 82 61 68" fill="none" stroke="#fef3c7" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M23 68 Q42 82 61 68" fill="none" stroke="#b91c1c" strokeWidth="5.5" strokeDasharray="4 4" opacity="0.72" />
        </>
      )}
      {char.acc === 'towel' && (
        <path d="M26 67 L31 96 M58 67 L53 96" stroke="#f8fafc" strokeWidth="4.8" strokeLinecap="round" />
      )}
      {char.acc === 'apron' && (
        <>
          <path d="M31 66 L31 74 M53 66 L53 74" stroke="#fef3c7" strokeWidth="2.5" />
          <rect x="27" y="73" width="30" height="29" rx="3" fill="#fef3c7" stroke="#d6c5a3" strokeWidth="1" />
        </>
      )}
      {char.acc === 'blazer' && (
        <>
          <path d="M33 65 L42 84 L51 65" fill="#f8fafc" opacity="0.92" />
          <path d="M29 66 L38 88 L42 84 L33 65 Z M55 66 L46 88 L42 84 L51 65 Z" fill="#1e293b" />
        </>
      )}
      {char.acc === 'stethoscope' && (
        <g fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round">
          <path d="M31 64 C28 76, 36 86, 42 86 C48 86, 56 76, 53 64" />
          <line x1="42" y1="86" x2="42" y2="95" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx="42" cy="96" r="3.4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        </g>
      )}
      {char.style === 'braid' && (
        <path d="M55 46 Q62 60 58 78 Q55 88 53 94" stroke={char.hair} strokeWidth="6.8" strokeLinecap="round" fill="none" />
      )}

      {/* Neck & chin cast shadow */}
      <rect x="36.5" y="51" width="11" height="18" rx="4" fill={char.skin} />
      <ellipse cx="42" cy="57.5" rx="6" ry="3.2" fill={skinDark} opacity="0.58" />

      {/* Ears with subtle inner helix */}
      <ellipse cx="23.8" cy="39.5" rx="3.4" ry="5.5" fill={char.skin} stroke={skinDark} strokeWidth="1" />
      <ellipse cx="60.2" cy="39.5" rx="3.4" ry="5.5" fill={char.skin} stroke={skinDark} strokeWidth="1" />

      {/* Head shape with multi-stop lantern lighting */}
      <path d={facePath} fill={`url(#sk-${uid})`} stroke={skinDark} strokeWidth="1.15" />

      {/* Mature laugh lines for elder regulars */}
      {char.age === 'elder' && (
        <g stroke={skinDark} strokeWidth="0.9" fill="none" opacity="0.45">
          <path d="M31 44 Q28.5 47.5 31 50" />
          <path d="M53 44 Q55.5 47.5 53 50" />
          <path d="M34 25 Q42 23.5 50 25" />
        </g>
      )}

      {/* Hair styles with layered highlights */}
      {char.style === 'cap' ? (
        <>
          <path d="M22.5 31 C22.5 12, 61.5 12, 61.5 31 Z" fill={char.accent} stroke="#0f172a" strokeWidth="1.5" />
          <path d="M21 30 Q42 26 67 31" stroke={shadeHex(char.accent, -0.22)} strokeWidth="5.2" strokeLinecap="round" fill="none" />
          <path d="M31 19 Q42 15 53 19" stroke="rgba(255,255,255,0.28)" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      ) : char.style === 'bun' || char.style === 'floral_bun' ? (
        <>
          <circle cx="42" cy="14" r="8.2" fill={`url(#hr-${uid})`} />
          <path d="M23 33 C23 14, 61 14, 61 33 C54 22, 30 22, 23 33 Z" fill={`url(#hr-${uid})`} />
          <path d="M29 22 Q42 17 55 22" stroke="rgba(255,255,255,0.18)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {(char.style === 'floral_bun' || char.acc === 'flower') && (
            <g transform="translate(55 23)">
              <circle cx="0" cy="-3" r="2.7" fill="#fffdf5" />
              <circle cx="3" cy="0" r="2.7" fill="#fffdf5" />
              <circle cx="0" cy="3" r="2.7" fill="#fffdf5" />
              <circle cx="-3" cy="0" r="2.7" fill="#fffdf5" />
              <circle cx="0" cy="0" r="2.1" fill="#fbbf24" />
            </g>
          )}
        </>
      ) : char.style === 'curly' ? (
        <g fill={`url(#hr-${uid})`}>
          <circle cx="28" cy="24" r="8" />
          <circle cx="37" cy="19" r="8.5" />
          <circle cx="48" cy="19" r="8.5" />
          <circle cx="56" cy="25" r="7.5" />
          <path d="M24 31 Q42 22 60 31 Z" />
        </g>
      ) : char.style === 'parted' ? (
        <>
          <path d="M22.5 32 C22.5 12, 61.5 12, 61.5 32 C54 24, 38 19, 22.5 32 Z" fill={`url(#hr-${uid})`} />
          <path d="M35 16 Q48 18 56 26" stroke="rgba(255,255,255,0.2)" strokeWidth="1.6" fill="none" />
        </>
      ) : (
        <>
          <path d="M22.5 33 C22.5 13, 61.5 13, 61.5 33 C53 23, 31 23, 22.5 33 Z" fill={`url(#hr-${uid})`} />
          <path d="M29 22 Q42 17 55 22" stroke="rgba(255,255,255,0.18)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Expressive eyebrows */}
      <g stroke={char.hair === '#cbd5e1' ? '#64748b' : shadeHex(char.hair, -0.15)} strokeWidth="1.9" strokeLinecap="round" fill="none">
        <path d={leftBrow} />
        <path d={rightBrow} />
      </g>

      {/* Anatomical eyes with sclera, dark iris, catchlight, lashes & natural blinking */}
      {char.acc === 'shades' ? (
        <g>
          <rect x="28" y="33.5" width="12.5" height="7.5" rx="2.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.1" />
          <rect x="43.5" y="33.5" width="12.5" height="7.5" rx="2.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.1" />
          <line x1="40.5" y1="36.5" x2="43.5" y2="36.5" stroke="#e2e8f0" strokeWidth="1.4" />
          <line x1="30.5" y1="35.5" x2="34" y2="38.5" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="46" y1="35.5" x2="49.5" y2="38.5" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      ) : (
        <g className="cust-eye-blink">
          {/* Left eye */}
          <ellipse cx="34.5" cy="37.8" rx="4.2" ry={mood === 'happy' ? 2.5 : 3} fill="#fffdf9" />
          <circle cx="34.8" cy="37.9" r="2.1" fill="#2b1912" />
          <circle cx="34.8" cy="37.9" r="1.05" fill="#0b0806" />
          <circle cx="35.7" cy="37" r="0.8" fill="#ffffff" />
          <path d="M30.2 36.6 Q34.5 34 38.8 36.6" fill="none" stroke="#1e130e" strokeWidth="1.35" strokeLinecap="round" />
          {/* Right eye */}
          <ellipse cx="49.5" cy="37.8" rx="4.2" ry={mood === 'happy' ? 2.5 : 3} fill="#fffdf9" />
          <circle cx="49.8" cy="37.9" r="2.1" fill="#2b1912" />
          <circle cx="49.8" cy="37.9" r="1.05" fill="#0b0806" />
          <circle cx="50.7" cy="37" r="0.8" fill="#ffffff" />
          <path d="M45.2 36.6 Q49.5 34 53.8 36.6" fill="none" stroke="#1e130e" strokeWidth="1.35" strokeLinecap="round" />
        </g>
      )}

      {/* Glasses with thin rim & specular lens reflection */}
      {char.acc === 'glasses' && (
        <g fill="rgba(255,255,255,0.08)" stroke="#475569" strokeWidth="1.5">
          <circle cx="34.5" cy="37.8" r="5.5" />
          <circle cx="49.5" cy="37.8" r="5.5" />
          <line x1="40" y1="37.8" x2="44" y2="37.8" />
          <line x1="31.5" y1="35" x2="34.5" y2="34" stroke="#ffffff" strokeWidth="1" opacity="0.6" />
        </g>
      )}

      {/* Studio headphones */}
      {char.acc === 'headphones' && (
        <g>
          <path d="M22 37 C22 10, 62 10, 62 37" fill="none" stroke="#e11d48" strokeWidth="3.6" />
          <rect x="19" y="32" width="6.2" height="12.5" rx="3" fill="#0f172a" stroke="#e11d48" strokeWidth="1" />
          <rect x="58.8" y="32" width="6.2" height="12.5" rx="3" fill="#0f172a" stroke="#e11d48" strokeWidth="1" />
        </g>
      )}

      {/* Sculpted nose bridge & soft underside shadow */}
      <path d="M42.2 36.8 L41.5 43.2 Q42 44.5 44.2 43.2" fill="none" stroke={skinDark} strokeWidth="1.2" strokeLinecap="round" opacity="0.62" />

      {/* Warm rosy cheeks */}
      <ellipse cx="30" cy="44.2" rx="3.8" ry="2.2" fill="#f87171" opacity={happy ? 0.34 : 0.2} />
      <ellipse cx="54" cy="44.2" rx="3.8" ry="2.2" fill="#f87171" opacity={happy ? 0.34 : 0.2} />

      {/* Expressive natural mouth per mood */}
      {mood === 'happy' ? (
        <g>
          <path d="M34.5 47 Q42 54.5 49.5 47 Z" fill="#991b1b" stroke="#5c2419" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M36 47.6 Q42 50 48 47.6" fill="none" stroke="#fffdf9" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ) : mood === 'greeting' ? (
        <path d="M35.5 47.5 Q42 52.8 48.5 47.5" fill="none" stroke="#6b2e22" strokeWidth="2.1" strokeLinecap="round" />
      ) : mood === 'impatient' ? (
        <path d="M37 49.5 Q42 46.8 47 49.5" fill="none" stroke="#6b2e22" strokeWidth="2" strokeLinecap="round" />
      ) : mood === 'critique' ? (
        <path d="M37 48.8 Q42 47.4 47 49" fill="none" stroke="#6b2e22" strokeWidth="1.9" strokeLinecap="round" />
      ) : (
        <path d="M36.5 48 Q42 50.6 47.5 48" fill="none" stroke="#6b2e22" strokeWidth="1.9" strokeLinecap="round" />
      )}
    </svg>
  );
}
