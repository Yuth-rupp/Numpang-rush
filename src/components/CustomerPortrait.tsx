import React from 'react';
import { Camera, Clock, Heart, Sparkles } from 'lucide-react';
import { CUSTOMER_PORTRAITS } from '../data/customerPortraits';
import type { CustomerMood, RegularCharacter } from '../types/game';

interface CustomerPortraitProps {
  char: RegularCharacter;
  mood?: CustomerMood;
  compact?: boolean;
  isVlogger?: boolean;
}

/**
 * Bright, glossy 2.5D waist-up regular portrait with playful breathing,
 * joyful heart + sparkle reactions on serve, anxious impatient cues,
 * and golden VIP Food Vlogger camera halo.
 */
export function CustomerPortrait({
  char,
  mood = 'calm',
  compact = false,
  isVlogger = false,
}: CustomerPortraitProps): React.ReactElement {
  const src = CUSTOMER_PORTRAITS[char.id] || CUSTOMER_PORTRAITS.sovann;

  if (compact) {
    return (
      <div className="painted-portrait-thumb">
        <img
          src={src}
          alt={char.name}
          className="painted-portrait-img"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div className={`painted-portrait-frame mood-${mood} ${isVlogger ? 'is-vlogger' : ''}`}>
      {/* VIP Food Vlogger golden lens-sparkle halo & unmistakable camera badge */}
      {isVlogger && (
        <div className="portrait-vlogger-fx" aria-hidden="true">
          <div className="portrait-vlogger-halo" />
          <span className="portrait-vlogger-badge">
            <Camera size={12} strokeWidth={2.5} />
            <span>VIP 2×</span>
          </span>
          <Sparkles size={14} className="vlogger-lens-spark sp1" />
          <Sparkles size={11} className="vlogger-lens-spark sp2" />
        </div>
      )}

      {/* Joyful hearts & golden sparkles bursting around delighted customer */}
      {mood === 'happy' && (
        <div className="portrait-delight-aura" aria-hidden="true">
          <Heart size={16} fill="#ff4d6d" className="delight-heart h1" />
          <Sparkles size={16} className="delight-spark s1" />
          <Sparkles size={14} className="delight-spark s2" />
          <Heart size={13} fill="#ff85a1" className="delight-heart h2" />
        </div>
      )}

      {/* Impatient (<25% patience) animated sweat-drop & urgent clock cue */}
      {mood === 'impatient' && (
        <div className="portrait-impatient-badge" aria-hidden="true">
          <svg className="impatient-sweat-svg" viewBox="0 0 14 18" width="12" height="15">
            <defs>
              <linearGradient id="sweatDropGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <path
              d="M7 1 C7 1 13 8.5 13 12.2 A6 6 0 0 1 1 12.2 C1 8.5 7 1 7 1 Z"
              fill="url(#sweatDropGrad)"
              stroke="#0369a1"
              strokeWidth="1.4"
            />
            <ellipse cx="5.2" cy="11.4" rx="1.4" ry="2.2" fill="#ffffff" opacity="0.75" />
          </svg>
          <span className="impatient-clock-dot">
            <Clock size={10} strokeWidth={2.8} />
          </span>
        </div>
      )}

      <img
        src={src}
        alt={`${char.name}, ${char.role}`}
        className="painted-portrait-img"
        draggable={false}
      />
    </div>
  );
}
