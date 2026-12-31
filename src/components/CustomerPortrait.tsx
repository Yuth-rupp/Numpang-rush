import React from 'react';
import { Sparkles } from 'lucide-react';
import { CUSTOMER_PORTRAITS } from '../data/customerPortraits';
import type { CustomerMood, RegularCharacter } from '../types/game';

interface CustomerPortraitProps {
  char: RegularCharacter;
  mood?: CustomerMood;
  compact?: boolean;
}

/**
 * Painted waist-up regular portrait with subtle, GPU-composited breathing,
 * arrival entrance, happy service bounce, and warm golden-hour lighting integration.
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
      {/* Subtle warm golden lantern glow behind delighted customer */}
      {mood === 'happy' && (
        <div className="portrait-delight-aura" aria-hidden="true">
          <Sparkles size={15} className="delight-spark s1" />
          <Sparkles size={12} className="delight-spark s2" />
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
