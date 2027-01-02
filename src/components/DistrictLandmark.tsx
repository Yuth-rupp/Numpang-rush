import React from 'react';
import type { DistrictId } from '../types/game';

interface DistrictLandmarkProps {
  districtId: DistrictId;
  className?: string;
  aspect?: string;
}

/**
 * Clean inline SVG architectural silhouettes anchoring each Phnom Penh district:
 * - Riverside: Royal Palace spire & soft Mekong wave bands
 * - Central Market: Iconic Art Deco saffron-gold dome & wings
 * - Russian Market: Terracotta market arches & lantern eaves
 */
export const DistrictLandmark: React.FC<DistrictLandmarkProps> = ({
  districtId,
  className = '',
  aspect = 'xMidYMax meet',
}) => {
  if (districtId === 'riverside') {
    return (
      <svg
        className={`district-landmark landmark-riverside ${className}`}
        viewBox="0 0 640 160"
        preserveAspectRatio={aspect}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="riv-spire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        {/* Distant Mekong river shimmer bands */}
        <path
          d="M0 132 Q80 124 160 132 T320 132 T480 132 T640 132 L640 160 L0 160 Z"
          fill="#0e7490"
          fillOpacity="0.28"
        />
        <path
          d="M0 143 Q100 136 200 143 T400 143 T600 143 L640 143 L640 160 L0 160 Z"
          fill="#fef3c7"
          fillOpacity="0.25"
        />
        {/* Royal Palace inspired tiered roof & slender spire */}
        <g transform="translate(430, 10)" fill="url(#riv-spire)">
          <path d="M56 122 L56 96 L36 96 L64 76 L46 76 L72 56 L58 56 L78 36 L82 6 L86 36 L106 56 L92 56 L118 76 L100 76 L128 96 L108 96 L108 122 Z" />
          <path d="M18 122 L18 104 L4 104 L30 88 L56 104 L42 104 L42 122 Z" opacity="0.72" />
          <path d="M122 122 L122 104 L108 104 L134 88 L160 104 L146 104 L146 122 Z" opacity="0.72" />
        </g>
        {/* Palm fronds framing the left quay */}
        <g transform="translate(42, 42)" fill="#15803d" fillOpacity="0.24">
          <path d="M22 118 Q18 76 12 42" stroke="#14532d" strokeOpacity="0.3" strokeWidth="5" fill="none" />
          <path d="M12 42 Q-14 34 -30 52 Q-8 44 12 42 Z" />
          <path d="M12 42 Q-2 18 -20 16 Q-2 26 12 42 Z" />
          <path d="M12 42 Q34 22 52 34 Q32 34 12 42 Z" />
          <path d="M12 42 Q38 42 50 62 Q30 50 12 42 Z" />
        </g>
      </svg>
    );
  }

  if (districtId === 'central_market') {
    return (
      <svg
        className={`district-landmark landmark-central ${className}`}
        viewBox="0 0 640 160"
        preserveAspectRatio={aspect}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cm-dome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.88" />
            <stop offset="65%" stopColor="#eab308" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#a16207" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        {/* Art Deco stepped wings */}
        <rect x="64" y="106" width="512" height="54" rx="4" fill="#ca8a04" fillOpacity="0.24" />
        <rect x="130" y="92" width="380" height="68" rx="4" fill="#eab308" fillOpacity="0.28" />
        {/* Iconic Central Market ribbed golden dome */}
        <path
          d="M210 96 C210 38, 258 14, 320 14 C382 14, 430 38, 430 96 Z"
          fill="url(#cm-dome)"
        />
        <rect x="315" y="2" width="10" height="16" rx="3" fill="#fef08a" fillOpacity="0.78" />
        {/* Art Deco arched clerestory windows */}
        {[246, 276, 306, 336, 366].map((x) => (
          <path
            key={x}
            d={`M${x} 96 L${x} 72 Q${x + 11} 58 ${x + 22} 72 L${x + 22} 96 Z`}
            fill="#1e3a8a"
            fillOpacity="0.24"
          />
        ))}
        {/* Wing colonnades */}
        {[88, 114, 152, 180, 444, 472, 506, 532].map((x) => (
          <rect key={x} x={x} y="114" width="14" height="32" rx="7" fill="#78350f" fillOpacity="0.2" />
        ))}
      </svg>
    );
  }

  if (districtId === 'night_market') {
    return (
      <svg
        className={`district-landmark landmark-night ${className}`}
        viewBox="0 0 640 160"
        preserveAspectRatio={aspect}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nm-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bef264" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#65a30d" stopOpacity="0.26" />
          </linearGradient>
        </defs>
        <rect x="40" y="96" width="560" height="64" rx="4" fill="#4c1d95" fillOpacity="0.28" />
        {[80, 200, 320, 440].map((x, idx) => (
          <path
            key={x}
            d={`M${x} 96 L${x + 20} 66 L${x + 100} 66 L${x + 120} 96 Z`}
            fill={idx % 2 === 0 ? 'url(#nm-glow)' : '#f59e0b'}
            fillOpacity={idx % 2 === 0 ? 0.65 : 0.34}
          />
        ))}
        <path
          d="M0 44 Q160 72 320 44 T640 44"
          fill="none"
          stroke="#fef08a"
          strokeOpacity="0.55"
          strokeWidth="2.5"
        />
        {[60, 120, 180, 240, 300, 360, 420, 480, 540, 600].map((x, idx) => (
          <circle
            key={x}
            cx={x}
            cy={idx % 2 === 0 ? 54 : 46}
            r="6"
            fill={idx % 3 === 0 ? '#a3e635' : idx % 3 === 1 ? '#fde047' : '#f43f5e'}
            fillOpacity="0.82"
          />
        ))}
      </svg>
    );
  }

  if (districtId === 'bkk1_sunset') {
    return (
      <svg
        className={`district-landmark landmark-bkk1 ${className}`}
        viewBox="0 0 640 160"
        preserveAspectRatio={aspect}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bkk-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#fb7185" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#be123c" stopOpacity="0.24" />
          </linearGradient>
        </defs>
        <circle cx="320" cy="112" r="72" fill="url(#bkk-sun)" />
        <rect x="64" y="68" width="54" height="92" rx="4" fill="#881337" fillOpacity="0.34" />
        <rect x="132" y="42" width="46" height="118" rx="4" fill="#9f1239" fillOpacity="0.38" />
        <rect x="192" y="80" width="60" height="80" rx="4" fill="#881337" fillOpacity="0.28" />
        <rect x="398" y="64" width="58" height="96" rx="4" fill="#9f1239" fillOpacity="0.34" />
        <rect x="468" y="32" width="50" height="128" rx="4" fill="#881337" fillOpacity="0.4" />
        <rect x="530" y="76" width="56" height="84" rx="4" fill="#9f1239" fillOpacity="0.28" />
      </svg>
    );
  }

  return (
    <svg
      className={`district-landmark landmark-russian ${className}`}
      viewBox="0 0 640 160"
      preserveAspectRatio={aspect}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rm-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#9a3412" stopOpacity="0.34" />
        </linearGradient>
      </defs>
      {/* Layered terracotta market roofs & eaves */}
      <path d="M18 106 L82 64 L558 64 L622 106 Z" fill="url(#rm-roof)" />
      <path d="M148 64 L196 34 L444 34 L492 64 Z" fill="#c2410c" fillOpacity="0.36" />
      <rect x="44" y="106" width="552" height="54" fill="#7c2d12" fillOpacity="0.24" />
      {/* Warm repeating market archways */}
      {[74, 154, 234, 314, 394, 474, 538].map((x, idx) => (
        <path
          key={x}
          d={`M${x} 160 L${x} 118 Q${x + (idx === 6 ? 22 : 28)} 96 ${x + (idx === 6 ? 44 : 56)} 118 L${x + (idx === 6 ? 44 : 56)} 160 Z`}
          fill={idx % 2 === 0 ? '#f59e0b' : '#047857'}
          fillOpacity="0.24"
        />
      ))}
      {/* Hanging awning scalloped trim */}
      <path
        d="M18 106 Q48 118 78 106 T138 106 T198 106 T258 106 T318 106 T378 106 T438 106 T498 106 T558 106 T622 106"
        fill="none"
        stroke="#fef3c7"
        strokeOpacity="0.4"
        strokeWidth="3"
      />
    </svg>
  );
};
