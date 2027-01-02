// Web Audio API procedural sound & Khmer lo-fi music engine for Num Pang Rush
// Zero external audio files — warm Phnom Penh charcoal sizzle, brass bell, crisp chops,
// grill ready/burn cues, independent soft street ambience, and 3-track ~75 BPM Khmer lo-fi music.

export type MusicTrackId = 'morning' | 'golden' | 'night';

interface MusicPattern {
  /** 16-step bar count (4 bars = 64 sixteenth steps) */
  totalSteps: number;
  /** Soft roneat-style bamboo xylophone melody (freq in Hz or 0) */
  roneat: Record<number, { freq: number; vel: number }>;
  /** Gentle plucked string (khim/chapey feel) arpeggios & chord notes */
  pluck: Record<number, { freq: number; vel: number }>;
  /** Warm sub/round bass */
  bass: Record<number, { freq: number; dur: number; vel: number }>;
  /** Brushed shaker/hat swing pattern (step -> accent vel) */
  brush: Record<number, number>;
  /** Subtle kitchen rhythm: spoon on glass, pot lid, wooden chopping tap */
  spoon: Record<number, number>;
  potLid: Record<number, number>;
  woodTap: Record<number, number>;
  /** Subtle warm pad root + fifth frequencies per bar */
  barChords: Array<[number, number, number]>;
}

const TRACK_IDS: MusicTrackId[] = ['morning', 'golden', 'night'];

// ~75 BPM relaxed lo-fi pulse (1 beat = 0.8s, 1 sixteenth = 0.2s)
const MUSIC_BPM = 75;
const SIXTEENTH_SEC = 60 / MUSIC_BPM / 4;
const SWING_OFFSET_SEC = 0.024;
const LOOKAHEAD_SEC = 0.2;
const SCHEDULER_INTERVAL_MS = 75;
const CROSSFADE_TC = 0.68; // ~2s perceptible smooth crossfade

// Note frequency helpers (Khmer pentatonic scales sit beautifully on warm sine/wood harmonics)
const N = {
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// Track 1: Morning Prep — sunny Phnom Penh pentatonic morning breeze (D major pentatonic)
const MORNING_PATTERN: MusicPattern = {
  totalSteps: 64,
  barChords: [
    [N.D3, N.A3, N.Fs4],
    [N.B2, N.G3, N.D4],
    [N.G3, N.D4, N.B4],
    [N.A2, N.E3, N.A3],
  ],
  bass: {
    0: { freq: N.D3 * 0.5, dur: 1.8, vel: 0.24 },
    10: { freq: N.A2, dur: 0.9, vel: 0.16 },
    16: { freq: N.B2 * 0.5, dur: 1.7, vel: 0.22 },
    28: { freq: N.A2 * 0.5, dur: 0.8, vel: 0.14 },
    32: { freq: N.G3 * 0.5, dur: 1.9, vel: 0.23 },
    44: { freq: N.D3 * 0.5, dur: 0.7, vel: 0.15 },
    48: { freq: N.A2, dur: 1.8, vel: 0.22 },
    60: { freq: N.E3 * 0.5, dur: 0.7, vel: 0.14 },
  },
  roneat: {
    0: { freq: N.D5, vel: 0.16 },
    3: { freq: N.E5, vel: 0.12 },
    6: { freq: N.A4, vel: 0.14 },
    10: { freq: N.B4, vel: 0.11 },
    16: { freq: N.B4, vel: 0.15 },
    20: { freq: N.A4, vel: 0.12 },
    22: { freq: N.Fs4, vel: 0.1 },
    26: { freq: N.D4, vel: 0.11 },
    32: { freq: N.G4, vel: 0.15 },
    35: { freq: N.A4, vel: 0.12 },
    38: { freq: N.D5, vel: 0.14 },
    42: { freq: N.B4, vel: 0.11 },
    48: { freq: N.A4, vel: 0.14 },
    52: { freq: N.E5, vel: 0.13 },
    56: { freq: N.D5, vel: 0.11 },
    60: { freq: N.A4, vel: 0.09 },
  },
  pluck: {
    2: { freq: N.A4, vel: 0.09 },
    8: { freq: N.Fs4, vel: 0.08 },
    14: { freq: N.D4, vel: 0.08 },
    18: { freq: N.G4, vel: 0.09 },
    24: { freq: N.D4, vel: 0.08 },
    30: { freq: N.B3, vel: 0.07 },
    34: { freq: N.D4, vel: 0.09 },
    40: { freq: N.G4, vel: 0.08 },
    46: { freq: N.B4, vel: 0.08 },
    50: { freq: N.E4, vel: 0.09 },
    54: { freq: N.A4, vel: 0.07 },
    58: { freq: N.Fs4, vel: 0.08 },
  },
  brush: {
    2: 0.07,
    6: 0.09,
    10: 0.06,
    14: 0.08,
    18: 0.07,
    22: 0.09,
    26: 0.06,
    30: 0.08,
    34: 0.07,
    38: 0.09,
    42: 0.06,
    46: 0.08,
    50: 0.07,
    54: 0.09,
    58: 0.06,
    62: 0.08,
  },
  spoon: {
    12: 0.07,
    44: 0.065,
  },
  potLid: {
    24: 0.055,
    56: 0.05,
  },
  woodTap: {
    4: 0.075,
    14: 0.05,
    20: 0.07,
    36: 0.075,
    46: 0.055,
    52: 0.07,
  },
};

// Track 2: Golden Hour — warm amber sunset groove (A minor / C pentatonic)
const GOLDEN_PATTERN: MusicPattern = {
  totalSteps: 64,
  barChords: [
    [N.A2, N.E3, N.C4],
    [N.F3, N.C4, N.A4],
    [N.C3, N.G3, N.E4],
    [N.G3, N.D4, N.B4],
  ],
  bass: {
    0: { freq: N.A2, dur: 1.9, vel: 0.27 },
    12: { freq: N.G3 * 0.5, dur: 0.7, vel: 0.16 },
    16: { freq: N.F3 * 0.5, dur: 1.9, vel: 0.26 },
    26: { freq: N.C3 * 0.5, dur: 0.9, vel: 0.15 },
    32: { freq: N.C3, dur: 1.7, vel: 0.25 },
    42: { freq: N.G3 * 0.5, dur: 0.8, vel: 0.16 },
    48: { freq: N.G3 * 0.5, dur: 1.8, vel: 0.26 },
    58: { freq: N.E3 * 0.5, dur: 0.9, vel: 0.16 },
  },
  roneat: {
    0: { freq: N.E5, vel: 0.16 },
    4: { freq: N.C5, vel: 0.13 },
    6: { freq: N.D5, vel: 0.14 },
    10: { freq: N.A4, vel: 0.12 },
    16: { freq: N.A4, vel: 0.15 },
    19: { freq: N.C5, vel: 0.13 },
    22: { freq: N.E5, vel: 0.12 },
    28: { freq: N.D5, vel: 0.11 },
    32: { freq: N.G4, vel: 0.15 },
    36: { freq: N.A4, vel: 0.14 },
    39: { freq: N.C5, vel: 0.12 },
    44: { freq: N.E5, vel: 0.13 },
    48: { freq: N.D5, vel: 0.15 },
    51: { freq: N.C5, vel: 0.12 },
    54: { freq: N.A4, vel: 0.13 },
    60: { freq: N.G4, vel: 0.11 },
  },
  pluck: {
    0: { freq: N.E4, vel: 0.085 },
    4: { freq: N.C4, vel: 0.075 },
    8: { freq: N.A4, vel: 0.09 },
    13: { freq: N.G4, vel: 0.07 },
    16: { freq: N.C4, vel: 0.085 },
    20: { freq: N.A4, vel: 0.08 },
    24: { freq: N.G4, vel: 0.08 },
    30: { freq: N.E4, vel: 0.075 },
    32: { freq: N.G4, vel: 0.085 },
    38: { freq: N.C5, vel: 0.08 },
    40: { freq: N.E4, vel: 0.075 },
    46: { freq: N.A4, vel: 0.07 },
    48: { freq: N.D4, vel: 0.085 },
    54: { freq: N.G4, vel: 0.08 },
    56: { freq: N.B4, vel: 0.07 },
    62: { freq: N.D4, vel: 0.075 },
  },
  brush: {
    0: 0.05,
    2: 0.085,
    6: 0.07,
    10: 0.09,
    14: 0.065,
    16: 0.05,
    18: 0.085,
    22: 0.07,
    26: 0.09,
    30: 0.065,
    32: 0.05,
    34: 0.085,
    38: 0.07,
    42: 0.09,
    46: 0.065,
    48: 0.05,
    50: 0.085,
    54: 0.07,
    58: 0.09,
    62: 0.065,
  },
  spoon: {
    8: 0.07,
    28: 0.06,
    40: 0.075,
    60: 0.065,
  },
  potLid: {
    12: 0.065,
    44: 0.06,
  },
  woodTap: {
    4: 0.08,
    11: 0.05,
    20: 0.075,
    27: 0.05,
    36: 0.08,
    43: 0.05,
    52: 0.075,
    59: 0.05,
  },
};

// Track 3: Night Market — cozy lantern-lit lo-fi groove (D minor pentatonic)
const NIGHT_PATTERN: MusicPattern = {
  totalSteps: 64,
  barChords: [
    [N.D3, N.A3, N.F4],
    [N.G3, N.D4, N.A4],
    [N.C3, N.G3, N.E4],
    [N.A2, N.E3, N.C4],
  ],
  bass: {
    0: { freq: N.D3 * 0.5, dur: 2.2, vel: 0.3 },
    14: { freq: N.C3 * 0.5, dur: 0.6, vel: 0.16 },
    16: { freq: N.G3 * 0.5, dur: 2.0, vel: 0.27 },
    30: { freq: N.A2 * 0.5, dur: 0.6, vel: 0.15 },
    32: { freq: N.C3 * 0.5, dur: 2.0, vel: 0.28 },
    44: { freq: N.G3 * 0.5, dur: 0.8, vel: 0.17 },
    48: { freq: N.A2, dur: 2.1, vel: 0.26 },
    62: { freq: N.C3 * 0.5, dur: 0.5, vel: 0.15 },
  },
  roneat: {
    2: { freq: N.A4, vel: 0.14 },
    6: { freq: N.C5, vel: 0.12 },
    10: { freq: N.D5, vel: 0.13 },
    18: { freq: N.G4, vel: 0.13 },
    22: { freq: N.A4, vel: 0.12 },
    26: { freq: N.F4, vel: 0.11 },
    32: { freq: N.G4, vel: 0.14 },
    36: { freq: N.C5, vel: 0.11 },
    40: { freq: N.D5, vel: 0.12 },
    48: { freq: N.C5, vel: 0.13 },
    54: { freq: N.A4, vel: 0.12 },
    58: { freq: N.F4, vel: 0.11 },
  },
  pluck: {
    0: { freq: N.F4, vel: 0.09 },
    5: { freq: N.A4, vel: 0.075 },
    8: { freq: N.D4, vel: 0.085 },
    12: { freq: N.G4, vel: 0.075 },
    16: { freq: N.D4, vel: 0.085 },
    21: { freq: N.F4, vel: 0.08 },
    24: { freq: N.A4, vel: 0.08 },
    28: { freq: N.C5, vel: 0.07 },
    32: { freq: N.E4, vel: 0.085 },
    37: { freq: N.G4, vel: 0.08 },
    42: { freq: N.A4, vel: 0.075 },
    46: { freq: N.E4, vel: 0.07 },
    48: { freq: N.C4, vel: 0.085 },
    52: { freq: N.G4, vel: 0.08 },
    56: { freq: N.A4, vel: 0.075 },
    60: { freq: N.D4, vel: 0.075 },
  },
  brush: {
    2: 0.08,
    6: 0.06,
    10: 0.085,
    14: 0.055,
    18: 0.08,
    22: 0.06,
    26: 0.085,
    30: 0.055,
    34: 0.08,
    38: 0.06,
    42: 0.085,
    46: 0.055,
    50: 0.08,
    54: 0.06,
    58: 0.085,
    62: 0.055,
  },
  spoon: {
    6: 0.075,
    22: 0.065,
    38: 0.075,
    54: 0.07,
    62: 0.055,
  },
  potLid: {
    12: 0.07,
    28: 0.055,
    44: 0.07,
    60: 0.06,
  },
  woodTap: {
    4: 0.07,
    20: 0.065,
    36: 0.07,
    52: 0.065,
  },
};

const MUSIC_PATTERNS: Record<MusicTrackId, MusicPattern> = {
  morning: MORNING_PATTERN,
  golden: GOLDEN_PATTERN,
  night: NIGHT_PATTERN,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private trackGains: Record<MusicTrackId, GainNode | null> = {
    morning: null,
    golden: null,
    night: null,
  };
  private trackGainLevels: Record<MusicTrackId, number> = {
    morning: 0,
    golden: 0,
    night: 1,
  };
  private noiseBuffer: AudioBuffer | null = null;
  private sizzleGain: GainNode | null = null;
  private sizzleSource: AudioBufferSourceNode | null = null;
  private ambienceNodes: AudioNode[] = [];
  private ambienceStoppers: Array<() => void> = [];
  private chimeTimer: number | null = null;

  private muted = false;
  private sfxVolume = 0.72;
  private ambienceVolume = 0.45;
  private musicVolume = 0.42;
  private ambienceActive = false;

  // Music scheduler state
  private musicEnabled = false;
  private musicTrack: MusicTrackId = 'night';
  private feverMode = false;
  private musicTempoMultiplier = 1.0;
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private duckRecoverTimer: number | null = null;
  private visibilityBound = false;
  private tabHidden = false;
  private unlocked = false;

  private getSixteenthSec(): number {
    return SIXTEENTH_SEC / this.musicTempoMultiplier;
  }

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.tabHidden = document.hidden;
    if (this.tabHidden) {
      this.stopMusicScheduler();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicEnabled && !this.muted && this.musicVolume > 0.01) {
        this.startMusicScheduler();
      }
      this.applyGains();
    }
  };

  private bindVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    this.tabHidden = document.hidden;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindVisibilityListener();

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
      this.sfxGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.computeAmbienceTarget();
      this.ambienceGain.connect(this.ctx.destination);

      // Shared lo-fi music bus: track gains -> warm lowpass -> duck -> music master -> destination
      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.value = this.computeMusicTarget();
      this.musicMasterGain.connect(this.ctx.destination);

      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1;
      this.musicDuckGain.connect(this.musicMasterGain);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2350;
      this.musicFilter.Q.value = 0.5;
      this.musicFilter.connect(this.musicDuckGain);

      for (const id of TRACK_IDS) {
        const tg = this.ctx.createGain();
        tg.gain.value = id === this.musicTrack ? 1 : 0;
        this.trackGainLevels[id] = id === this.musicTrack ? 1 : 0;
        tg.connect(this.musicFilter);
        this.trackGains[id] = tg;
      }

      // Reusable 1s soft noise buffer for brushes & kitchen percussion
      const bufLen = this.ctx.sampleRate;
      const nb = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = nb.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nb;
    }

    if (!this.tabHidden && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private computeAmbienceTarget(): number {
    if (this.muted || !this.ambienceActive) return 0;
    // Soft golden-hour street bed even at 100% slider so kitchen SFX stay crisp
    return Math.max(0, Math.min(1, this.ambienceVolume)) * 0.18;
  }

  private computeMusicTarget(): number {
    if (this.muted || !this.musicEnabled) return 0;
    // Balanced warm bed so cooking SFX & coin chimes always cut through clearly
    return Math.max(0, Math.min(1, this.musicVolume)) * 0.34;
  }

  private applyGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, now, 0.03);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.cancelScheduledValues(now);
      this.ambienceGain.gain.setTargetAtTime(this.computeAmbienceTarget(), now, 0.08);
    }
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(this.computeMusicTarget(), now, 0.12);
    }
    for (const id of TRACK_IDS) {
      const tg = this.trackGains[id];
      const target = id === this.musicTrack ? 1 : 0;
      if (tg) {
        tg.gain.cancelScheduledValues(now);
        tg.gain.setTargetAtTime(target, now, CROSSFADE_TC);
      }
    }
  }

  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicEnabled = true;
    this.applyGains();
    if (!this.tabHidden && !this.muted && this.musicVolume > 0.01) {
      this.startMusicScheduler();
    }
  }

  public setPrefs(
    muted: boolean,
    sfxVolume: number,
    ambienceVolume = this.ambienceVolume,
    musicVolume = this.musicVolume
  ): void {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.ambienceVolume = Math.max(0, Math.min(1, ambienceVolume));
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.applyGains();

    if (this.muted || this.musicVolume <= 0.01) {
      this.stopMusicScheduler();
      if (this.sizzleGain && this.ctx && this.muted) {
        this.sizzleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      }
    } else if (this.unlocked && this.musicEnabled && !this.tabHidden) {
      this.startMusicScheduler();
    }
  }

  public setMusicTrack(track: MusicTrackId): void {
    if (track === this.musicTrack) return;
    this.musicTrack = track;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const id of TRACK_IDS) {
      const tg = this.trackGains[id];
      if (!tg) continue;
      const target = id === track ? 1 : 0;
      this.trackGainLevels[id] = target;
      tg.gain.cancelScheduledValues(now);
      tg.gain.setTargetAtTime(target, now, CROSSFADE_TC);
    }
  }

  /** Smoothly lifts or restores the music tempo & filter brightness (ready for Tuk-Tuk Fever). */
  public setMusicEnergy(multiplier: number): void {
    const clamped = Math.max(0.85, Math.min(1.45, Number.isFinite(multiplier) ? multiplier : 1));
    this.musicTempoMultiplier = clamped;
    if (this.ctx && this.musicFilter) {
      const targetFreq = this.feverMode
        ? 4200
        : Math.round(2350 + Math.max(0, clamped - 1) * 3200);
      const now = this.ctx.currentTime;
      this.musicFilter.frequency.cancelScheduledValues(now);
      this.musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.28);
    }
  }

  /** Toggles upbeat Tuk-Tuk Fever energy (~99 BPM brighter Khmer groove with extra shaker lift). */
  public setFeverMode(active: boolean): void {
    if (active === this.feverMode) return;
    this.feverMode = active;
    this.setMusicEnergy(active ? 1.32 : 1.0);
    if (active) {
      this.playFeverStart();
    }
  }

  public getFeverMode(): boolean {
    return this.feverMode;
  }

  /** Bright upbeat Khmer pentatonic horn-chime fanfare when Tuk-Tuk Fever kicks in. */
  public playFeverStart(): void {
    this.duckMusic(0.42, 700);
    const notes = [N.D5, N.E5, N.G5, N.A5];
    notes.forEach((f, idx) => {
      this.tone(f, 0.18 + idx * 0.04, 'triangle', 0.16, idx * 0.075);
    });
    this.tone(N.D5 * 2, 0.3, 'sine', 0.12, 0.28);
  }

  /** Briefly lowers the music bed so coin chimes, bells & day-end fanfares sparkle clearly */
  public duckMusic(level = 0.34, holdMs = 900): void {
    if (!this.ctx || !this.musicDuckGain || this.muted || this.musicVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setTargetAtTime(level, now, 0.045);

    if (this.duckRecoverTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.duckRecoverTimer);
    }
    if (typeof window !== 'undefined') {
      this.duckRecoverTimer = window.setTimeout(() => {
        this.duckRecoverTimer = null;
        if (!this.ctx || !this.musicDuckGain) return;
        const t = this.ctx.currentTime;
        this.musicDuckGain.gain.cancelScheduledValues(t);
        this.musicDuckGain.gain.setTargetAtTime(1.0, t, 0.28);
      }, holdMs);
    }
  }

  private startMusicScheduler(): void {
    if (typeof window === 'undefined' || this.schedulerTimer !== null) return;
    if (!this.ctx || this.tabHidden || this.muted || this.musicVolume <= 0.01) return;

    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.08);
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || this.tabHidden || this.muted || !this.musicEnabled || this.musicVolume <= 0.01) {
        this.stopMusicScheduler();
        return;
      }
      if (this.ctx.state !== 'running') return;

      // Guard against huge catch-up after browser throttling
      if (this.nextStepTime < this.ctx.currentTime - 0.5) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }

      while (this.nextStepTime < this.ctx.currentTime + LOOKAHEAD_SEC) {
        const swing = this.currentStep % 2 === 1 ? SWING_OFFSET_SEC / this.musicTempoMultiplier : 0;
        const scheduledTime = this.nextStepTime + swing;
        this.scheduleMusicStep(this.currentStep, scheduledTime);
        this.nextStepTime += this.getSixteenthSec();
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, SCHEDULER_INTERVAL_MS);
  }

  private stopMusicScheduler(): void {
    if (this.schedulerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private scheduleMusicStep(step: number, time: number): void {
    if (!this.ctx) return;
    for (const id of TRACK_IDS) {
      const bus = this.trackGains[id];
      if (!bus) continue;
      // Schedule active track and any track still mid-crossfade
      if (bus.gain.value < 0.01 && id !== this.musicTrack) continue;
      const pattern = MUSIC_PATTERNS[id];
      const s = step % pattern.totalSteps;

      // Soft warm chord swell at the start of every 16-step bar
      const stepSec = this.getSixteenthSec();
      if (s % 16 === 0) {
        const chord = pattern.barChords[Math.floor(s / 16) % pattern.barChords.length];
        this.playWarmPad(chord, time, stepSec * 15.2, this.feverMode ? 0.04 : 0.032, bus);
      }

      const bassHit = pattern.bass[s];
      if (bassHit) {
        const bassDur = bassHit.dur / this.musicTempoMultiplier;
        this.playWarmBass(bassHit.freq, time, bassDur, this.feverMode ? bassHit.vel * 1.12 : bassHit.vel, bus);
      }

      const roneatHit = pattern.roneat[s];
      if (roneatHit) {
        this.playRoneatNote(
          roneatHit.freq,
          time,
          this.feverMode ? roneatHit.vel * 1.16 : roneatHit.vel,
          bus
        );
        // Bright octave sparkle during Fever mode
        if (this.feverMode && s % 8 === 0) {
          this.playRoneatNote(roneatHit.freq * 2, time + stepSec, roneatHit.vel * 0.42, bus);
        }
      }

      const pluckHit = pattern.pluck[s];
      if (pluckHit) {
        this.playPluckNote(pluckHit.freq, time, pluckHit.vel, bus);
      }

      const brushVel = pattern.brush[s];
      if (brushVel) {
        this.playBrushPerc(time, this.feverMode ? brushVel * 1.25 : brushVel, bus);
      } else if (this.feverMode && s % 4 === 0) {
        // Gentle upbeat shaker pulse during Fever mode
        this.playBrushPerc(time, 0.052, bus);
      }

      const spoonVel = pattern.spoon[s];
      if (spoonVel) {
        this.playKitchenSpoon(time, spoonVel, bus);
      }

      const potVel = pattern.potLid[s];
      if (potVel) {
        this.playKitchenPotLid(time, potVel, bus);
      }

      const woodVel = pattern.woodTap[s];
      if (woodVel) {
        this.playKitchenWoodTap(time, woodVel, bus);
      }
    }
  }

  /** Soft warm ambient pad underneath the roneat & plucked strings */
  private playWarmPad(
    freqs: [number, number, number],
    time: number,
    dur: number,
    vel: number,
    bus: GainNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, time);
      const peak = vel * (idx === 0 ? 0.9 : 0.45);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(peak, time + 0.42);
      g.gain.setValueAtTime(peak * 0.72, time + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(bus);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    });
  }

  /** Soft Cambodian roneat-style bamboo xylophone bar */
  private playRoneatNote(freq: number, time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    // Fundamental bamboo body
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel, time + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.36);

    // Woody overtone harmonic (~3.86x gives gentle wooden marimba/roneat knock)
    const harm = ctx.createOscillator();
    const hg = ctx.createGain();
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 3.86, time);
    hg.gain.setValueAtTime(0.0001, time);
    hg.gain.exponentialRampToValueAtTime(vel * 0.16, time + 0.003);
    hg.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    harm.connect(hg);
    hg.connect(bus);
    harm.start(time);
    harm.stop(time + 0.065);
  }

  /** Gentle plucked khim / nylon string */
  private playPluckNote(freq: number, time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.008, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.035);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.2, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), time + 0.42);
    filter.Q.value = 0.8;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.56);

    osc.connect(filter);
    filter.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.58);
  }

  /** Warm rounded sub-bass */
  private playWarmBass(
    freq: number,
    time: number,
    dur: number,
    vel: number,
    bus: GainNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel, time + 0.025);
    g.gain.exponentialRampToValueAtTime(vel * 0.42, time + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  /** Soft brushed lo-fi percussion */
  private playBrushPerc(time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 4600;
    filter.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    src.start(time, Math.random() * 0.6, 0.09);
  }

  /** Light kitchen rhythm: spoon tapping glass gently */
  private playKitchenSpoon(time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1920, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel * 0.45, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  /** Light kitchen rhythm: soft muted pot lid clink */
  private playKitchenPotLid(time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1025, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel * 0.6, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    osc.connect(g);
    osc2.connect(g);
    g.connect(bus);
    osc.start(time);
    osc2.start(time);
    osc.stop(time + 0.14);
    osc2.stop(time + 0.14);
  }

  /** Light kitchen rhythm: warm chopping-board wooden tap */
  private playKitchenWoodTap(time: number, vel: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(220, time + 0.045);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vel * 0.65, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  public setStreetAmbience(active: boolean): void {
    if (active === this.ambienceActive) {
      if (active && this.ambienceNodes.length === 0 && this.ctx) {
        this.buildAmbienceGraph();
      }
      return;
    }
    this.ambienceActive = active;
    if (active) {
      if (this.ctx) {
        this.buildAmbienceGraph();
        this.applyGains();
      }
    } else {
      this.applyGains();
      if (this.chimeTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(this.chimeTimer);
        this.chimeTimer = null;
      }
    }
  }

  private buildAmbienceGraph(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;

    if (this.ambienceNodes.length === 0) {
      // 1. Soft warm golden-hour evening breeze (pink-ish filtered noise)
      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.04;
        b1 = 0.985 * b1 + white * 0.06;
        b2 = 0.95 * b2 + white * 0.08;
        data[i] = (b0 + b1 + b2) * 0.24;
      }

      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;

      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.value = 340;
      breezeFilter.Q.value = 0.6;

      // Gentle breeze swell LFO
      const breezeLfo = ctx.createOscillator();
      breezeLfo.type = 'sine';
      breezeLfo.frequency.value = 0.14;
      const breezeLfoGain = ctx.createGain();
      breezeLfoGain.gain.value = 85;
      breezeLfo.connect(breezeLfoGain);
      breezeLfoGain.connect(breezeFilter.frequency);

      const breezeBedGain = ctx.createGain();
      breezeBedGain.gain.value = 0.56;

      breezeSrc.connect(breezeFilter);
      breezeFilter.connect(breezeBedGain);
      breezeBedGain.connect(this.ambienceGain);

      // 2. Subtle warm distant Phnom Penh boulevard hum
      const citySrc = ctx.createBufferSource();
      citySrc.buffer = noiseBuffer;
      citySrc.loop = true;

      const cityFilter = ctx.createBiquadFilter();
      cityFilter.type = 'bandpass';
      cityFilter.frequency.value = 185;
      cityFilter.Q.value = 1.1;

      const cityGain = ctx.createGain();
      cityGain.gain.value = 0.34;

      citySrc.connect(cityFilter);
      cityFilter.connect(cityGain);
      cityGain.connect(this.ambienceGain);

      breezeSrc.start();
      breezeLfo.start();
      citySrc.start();

      this.ambienceNodes = [
        breezeSrc,
        breezeFilter,
        breezeLfo,
        breezeLfoGain,
        breezeBedGain,
        citySrc,
        cityFilter,
        cityGain,
      ];
      this.ambienceStoppers = [
        () => {
          try {
            breezeSrc.stop();
          } catch {
            // ignore
          }
        },
        () => {
          try {
            breezeLfo.stop();
          } catch {
            // ignore
          }
        },
        () => {
          try {
            citySrc.stop();
          } catch {
            // ignore
          }
        },
      ];
    }

    // 3. Occasional ultra-soft distant Phnom Penh wind-chime / evening shimmer
    if (typeof window !== 'undefined' && this.chimeTimer === null) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0];
      const scheduleChime = () => {
        const delayMs = 6400 + Math.random() * 5800;
        this.chimeTimer = window.setTimeout(() => {
          this.chimeTimer = null;
          if (!this.ambienceActive) return;
          if (!this.muted && this.ambienceVolume > 0.02 && this.ctx && this.ambienceGain && !this.tabHidden) {
            const now = this.ctx.currentTime;
            const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.05, now + 0.06);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
            osc.connect(g);
            g.connect(this.ambienceGain);
            osc.start(now);
            osc.stop(now + 1.6);
          }
          scheduleChime();
        }, delayMs);
      };
      scheduleChime();
    }
  }

  public setGrillSizzleIntensity(intensity: number): void {
    if (intensity <= 0.02 || this.muted || this.sfxVolume <= 0.01 || this.tabHidden) {
      if (this.sizzleGain && this.ctx) {
        this.sizzleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    if (!this.sizzleSource) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.88 ? 1.0 : 0.35);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 4200;
      hp.Q.value = 0.7;

      const g = ctx.createGain();
      g.gain.value = 0;

      src.connect(hp);
      hp.connect(g);
      g.connect(this.sfxGain);
      src.start();

      this.sizzleSource = src;
      this.sizzleGain = g;
    }
    if (this.sizzleGain) {
      const target = Math.min(0.16, intensity * 0.14);
      this.sizzleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.18,
    delay = 0,
    freqEnd?: number
  ): void {
    if (this.muted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, freq: number, q: number, gainPeak = 0.14, delay = 0): void {
    if (this.muted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playClick(): void {
    this.tone(540, 0.045, 'triangle', 0.11, 0, 390);
  }

  public playPorkDrop(): void {
    this.noiseBurst(0.24, 3400, 0.8, 0.22);
    this.tone(180, 0.09, 'sine', 0.12, 0, 110);
  }

  public playTongFlip(): void {
    this.noiseBurst(0.16, 4100, 1.1, 0.18);
    this.tone(360, 0.08, 'triangle', 0.12, 0, 520);
  }

  /** Clear warm chime when a grill item enters the golden flip or pull zone */
  public playGrillReady(isFlip: boolean): void {
    if (isFlip) {
      this.tone(659.25, 0.12, 'triangle', 0.17, 0);
      this.tone(880.0, 0.18, 'sine', 0.19, 0.075);
    } else {
      this.tone(783.99, 0.12, 'triangle', 0.18, 0);
      this.tone(1046.5, 0.22, 'sine', 0.21, 0.08);
    }
  }

  /** Urgent warning double-pulse + sharp sear hiss right before a grill item burns */
  public playGrillBurnWarning(): void {
    this.noiseBurst(0.16, 3600, 1.2, 0.19, 0);
    this.tone(466.16, 0.095, 'sawtooth', 0.095, 0, 415.3);
    this.tone(392.0, 0.13, 'sawtooth', 0.105, 0.11, 329.63);
  }

  /** Low char thud if an item burns past CHAR_LIMIT */
  public playGrillChar(): void {
    this.noiseBurst(0.22, 1600, 0.7, 0.19, 0);
    this.tone(160, 0.2, 'sawtooth', 0.1, 0, 88);
  }

  public playGlazeBaste(): void {
    this.noiseBurst(0.15, 2200, 1.5, 0.13);
    this.tone(520, 0.09, 'sine', 0.09, 0.02, 740);
  }

  public playStokeBellows(): void {
    this.noiseBurst(0.28, 1200, 0.7, 0.22);
    this.tone(140, 0.18, 'triangle', 0.11, 0.02, 220);
  }

  public playBreadCrunch(): void {
    this.noiseBurst(0.13, 2800, 1.2, 0.24);
    this.noiseBurst(0.08, 4600, 1.4, 0.16, 0.04);
  }

  public playKnifeChop(combo = 0): void {
    this.noiseBurst(0.055, 1900 + combo * 160, 2.0, 0.24);
    this.tone(240 + combo * 28, 0.055, 'triangle', 0.16, 0, 130);
  }

  public playSpread(): void {
    this.noiseBurst(0.14, 1500, 1.8, 0.12);
    this.tone(320, 0.1, 'sine', 0.07, 0, 420);
  }

  public playSauceDrizzle(): void {
    this.noiseBurst(0.17, 2900, 2.2, 0.12);
    this.tone(480, 0.12, 'sine', 0.08, 0.02, 690);
  }

  public playWrapPaper(): void {
    this.noiseBurst(0.12, 3200, 0.9, 0.18);
    this.noiseBurst(0.14, 2400, 1.0, 0.16, 0.08);
  }

  public playIceClink(): void {
    this.tone(1980, 0.07, 'sine', 0.13, 0);
    this.tone(2640, 0.08, 'sine', 0.11, 0.04);
    this.tone(2280, 0.07, 'sine', 0.09, 0.09);
  }

  public playLiquidPourTick(pitchRatio = 0.5): void {
    const base = 360 + pitchRatio * 420;
    this.tone(base, 0.07, 'sine', 0.09, 0, base * 1.15);
    this.noiseBurst(0.06, 2200, 1.8, 0.06);
  }

  public playLimeSqueeze(): void {
    this.noiseBurst(0.15, 3800, 1.5, 0.18);
    this.tone(660, 0.09, 'sine', 0.1, 0.02, 920);
  }

  public playSpoonStir(): void {
    this.tone(1620, 0.08, 'sine', 0.12, 0, 1850);
    this.tone(2120, 0.07, 'sine', 0.08, 0.05);
  }

  public playSteamHiss(): void {
    this.noiseBurst(0.28, 3600, 0.9, 0.17);
  }

  public playReadyPing(): void {
    this.tone(587.3, 0.14, 'triangle', 0.15, 0);
    this.tone(880.0, 0.22, 'sine', 0.16, 0.1);
  }

  public playPerfectChime(): void {
    this.duckMusic(0.45, 700);
    this.tone(659.25, 0.14, 'sine', 0.16, 0);
    this.tone(880.0, 0.18, 'sine', 0.16, 0.07);
    this.tone(1318.5, 0.28, 'sine', 0.17, 0.14);
  }

  public playServiceBell(): void {
    this.duckMusic(0.32, 850);
    this.tone(1174.66, 0.55, 'sine', 0.2, 0);
    this.tone(2349.32, 0.38, 'sine', 0.1, 0);
    this.tone(3520.0, 0.22, 'sine', 0.06, 0);
  }

  /** Rising musical chime for consecutive fast serves (Khmer pentatonic scale). */
  public playQuickServeChime(combo: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const idx = Math.min(scale.length - 1, Math.max(0, combo - 1));
    const base = scale[idx];
    this.tone(base, 0.14, 'triangle', 0.14, 0.02);
    this.tone(base * 1.25, 0.19, 'sine', 0.15, 0.075);
    if (combo >= 3) {
      this.tone(base * 1.5, 0.24, 'sine', 0.14, 0.13);
    }
  }

  public playCoinReward(grade: 'S' | 'A' | 'B' | 'C', streak = 0): void {
    this.duckMusic(0.28, 1050);
    const pitchBoost = Math.min(240, streak * 25);
    if (grade === 'S') {
      this.tone(523.25 + pitchBoost * 0.4, 0.13, 'triangle', 0.17, 0);
      this.tone(659.25 + pitchBoost * 0.4, 0.13, 'triangle', 0.17, 0.065);
      this.tone(783.99 + pitchBoost * 0.4, 0.15, 'triangle', 0.17, 0.13);
      this.tone(1046.5 + pitchBoost * 0.5, 0.3, 'sine', 0.2, 0.195);
      for (let i = 0; i < 4; i++) {
        this.tone(1520 + i * 140, 0.1, 'sine', 0.11, 0.22 + i * 0.06, 1980 + i * 140);
      }
    } else if (grade === 'A') {
      this.tone(523.25, 0.13, 'triangle', 0.15, 0);
      this.tone(659.25, 0.15, 'triangle', 0.15, 0.075);
      this.tone(783.99, 0.24, 'sine', 0.17, 0.15);
      for (let i = 0; i < 3; i++) {
        this.tone(1480 + i * 130, 0.1, 'sine', 0.1, 0.2 + i * 0.065, 1920 + i * 130);
      }
    } else if (grade === 'B') {
      this.tone(440, 0.13, 'triangle', 0.13, 0);
      this.tone(523.25, 0.2, 'sine', 0.14, 0.085);
      this.tone(1480, 0.1, 'sine', 0.09, 0.18, 1860);
    } else {
      this.tone(330, 0.17, 'sawtooth', 0.085, 0, 260);
      this.tone(260, 0.22, 'sawtooth', 0.075, 0.11, 210);
    }
  }

  public playCustomerReaction(isPositive: boolean): void {
    if (isPositive) {
      this.tone(587.33, 0.1, 'sine', 0.11, 0.04, 783.99);
      this.tone(880.0, 0.14, 'sine', 0.1, 0.12, 987.77);
    } else {
      this.tone(392.0, 0.13, 'triangle', 0.09, 0.04, 311.13);
    }
  }

  public playDayEnd(): void {
    this.duckMusic(0.24, 1500);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.26, 'triangle', 0.15, idx * 0.11);
    });
  }

  public playTrashToss(): void {
    this.tone(240, 0.16, 'triangle', 0.13, 0, 110);
    this.noiseBurst(0.11, 1400, 1.0, 0.14);
  }

  public playUpgrade(): void {
    this.duckMusic(0.35, 900);
    this.tone(440, 0.12, 'triangle', 0.17, 0);
    this.tone(554.37, 0.12, 'triangle', 0.17, 0.08);
    this.tone(659.25, 0.14, 'triangle', 0.18, 0.16);
    this.tone(880, 0.34, 'sine', 0.2, 0.24);
  }

  /** Warm ascending pentatonic chime when crossing 1★, 2★, or 3★ mid-shift. */
  public playStarMilestone(stars: 1 | 2 | 3): void {
    this.duckMusic(0.42, 750);
    const chords: Record<1 | 2 | 3, number[]> = {
      1: [587.33, 880.0],
      2: [587.33, 783.99, 1046.5],
      3: [587.33, 783.99, 1046.5, 1318.5],
    };
    chords[stars].forEach((freq, idx) => {
      this.tone(freq, 0.16 + idx * 0.04, idx === chords[stars].length - 1 ? 'sine' : 'triangle', 0.16, idx * 0.07);
    });
  }
}

export const soundEngine = new SoundEngine();
