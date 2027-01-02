import React from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { CUSTOMER_PORTRAITS } from '../data/customerPortraits';
import type { CustomerMood, RegularCharacter } from '../types/game';

interface CustomerPortraitProps {
  char: RegularCharacter;
  mood?: CustomerMood;
  compact?: boolean;
}

/**
 * Bright, glossy 2.5D waist-up regular portrait with playful breathing,
 * joyful heart + sparkle reactions on serve, and warm sunlit depth.
 */
export function CustomerPortrait({
  char,
  mood = 'calm',
  compact = false,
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
    <div className={`painted-portrait-frame mood-${mood}`}>
      {/* Joyful hearts & golden sparkles bursting around delighted customer */}
      {mood === 'happy' && (
        <div className="portrait-delight-aura" aria-hidden="true">
          <Heart size={16} fill="#ff4d6d" className="delight-heart h1" />
          <Sparkles size={16} className="delight-spark s1" />
          <Sparkles size={14} className="delight-spark s2" />
          <Heart size={13} fill="#ff85a1" className="delight-heart h2" />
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
