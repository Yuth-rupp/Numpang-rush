import type { GameMode, LanguageCode, SaveData, SaveSlotId, SaveSlotRecord, SaveStore } from '../types/game';
import { SAVE_STORAGE_KEY, defaultSave, sanitizeSaveData } from './culinaryCatalog';

export const SAVE_STORE_KEY = 'num_pang_rush_slots_v3';
export const GLOBAL_PREFS_KEY = 'num_pang_rush_global_prefs_v1';
export const DEFAULT_CART_NAME = 'Phnom Penh Cart';
export const DEFAULT_SIGN_NAME = 'NUM PANG RUSH';
const SAVE_CODE_PREFIX = 'NPR3:';

export type GlobalPrefs = Pick<
  SaveData,
  'muted' | 'volume' | 'ambienceVolume' | 'musicVolume' | 'language' | 'reducedMotion'
>;

function slotKey(id: SaveSlotId): '1' | '2' | '3' {
  return String(id) as '1' | '2' | '3';
}

export function sanitizeCartName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_CART_NAME;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  const clipped = Array.from(cleaned).slice(0, 22).join('').trim();
  return clipped || DEFAULT_CART_NAME;
}

export function formatCartSignName(raw?: string | null): string {
  if (typeof raw !== 'string') return DEFAULT_SIGN_NAME;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return DEFAULT_SIGN_NAME;
  return Array.from(cleaned).slice(0, 22).join('');
}

export function extractGlobalPrefs(data: SaveData): GlobalPrefs {
  return {
    muted: Boolean(data.muted),
    volume: typeof data.volume === 'number' && Number.isFinite(data.volume) ? data.volume : 0.75,
    ambienceVolume:
      typeof data.ambienceVolume === 'number' && Number.isFinite(data.ambienceVolume)
        ? data.ambienceVolume
        : 0.45,
    musicVolume:
      typeof data.musicVolume === 'number' && Number.isFinite(data.musicVolume)
        ? data.musicVolume
        : 0.35,
    language: data.language === 'km' ? 'km' : 'en',
    reducedMotion: Boolean(data.reducedMotion),
  };
}

export function loadGlobalPrefs(): Partial<GlobalPrefs> | null {
  try {
    const raw = localStorage.getItem(GLOBAL_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GlobalPrefs>;
    if (!parsed || typeof parsed !== 'object') return null;
    const out: Partial<GlobalPrefs> = {};
    if (typeof parsed.muted === 'boolean') out.muted = parsed.muted;
    if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
      out.volume = Math.max(0, Math.min(1, parsed.volume));
    }
    if (typeof parsed.ambienceVolume === 'number' && Number.isFinite(parsed.ambienceVolume)) {
      out.ambienceVolume = Math.max(0, Math.min(1, parsed.ambienceVolume));
    }
    if (typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)) {
      out.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
    }
    if (parsed.language === 'en' || parsed.language === 'km') {
      out.language = parsed.language;
    }
    if (typeof parsed.reducedMotion === 'boolean') {
      out.reducedMotion = parsed.reducedMotion;
    }
    return out;
  } catch {
    return null;
  }
}

export function saveGlobalPrefs(prefs: GlobalPrefs): void {
  try {
    localStorage.setItem(GLOBAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors in private sandboxes
  }
}

export function applyGlobalPrefs(
  data: SaveData,
  overridePrefs?: Partial<GlobalPrefs> | null
): SaveData {
  const prefs = overridePrefs ?? loadGlobalPrefs();
  if (!prefs) return data;
  return {
    ...data,
    ...(prefs.muted !== undefined ? { muted: prefs.muted } : {}),
    ...(prefs.volume !== undefined ? { volume: prefs.volume } : {}),
    ...(prefs.ambienceVolume !== undefined ? { ambienceVolume: prefs.ambienceVolume } : {}),
    ...(prefs.musicVolume !== undefined ? { musicVolume: prefs.musicVolume } : {}),
    ...(prefs.language !== undefined ? { language: prefs.language } : {}),
    ...(prefs.reducedMotion !== undefined ? { reducedMotion: prefs.reducedMotion } : {}),
  };
}

export function createEmptyStore(): SaveStore {
  return {
    version: 3,
    activeSlotId: null,
    slots: { '1': null, '2': null, '3': null },
  };
}

export function getSlotTotalStars(data: SaveData): number {
  if (!data.levelStars) return 0;
  return Object.values(data.levelStars).reduce<number>((sum, v) => sum + (v || 0), 0);
}

export function getActiveSlot(store: SaveStore): SaveSlotRecord | null {
  if (!store.activeSlotId) return null;
  return store.slots[slotKey(store.activeSlotId)] || null;
}

export function getFirstEmptySlotId(store: SaveStore): SaveSlotId | null {
  for (const id of [1, 2, 3] as SaveSlotId[]) {
    if (!store.slots[slotKey(id)]) return id;
  }
  return null;
}

export function persistSaveStore(store: SaveStore): void {
  try {
    localStorage.setItem(SAVE_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in private sandboxes
  }
}

export function loadSaveStore(): SaveStore {
  try {
    const rawStore = localStorage.getItem(SAVE_STORE_KEY);
    if (rawStore) {
      const parsed = JSON.parse(rawStore) as Partial<SaveStore>;
      if (parsed && typeof parsed === 'object' && parsed.slots && typeof parsed.slots === 'object') {
        const cleanSlot = (id: SaveSlotId): SaveSlotRecord | null => {
          const entry = parsed.slots?.[slotKey(id)];
          if (!entry || typeof entry !== 'object' || !entry.data) return null;
          return {
            id,
            name: sanitizeCartName(entry.name),
            savedAt:
              typeof entry.savedAt === 'number' && Number.isFinite(entry.savedAt)
                ? entry.savedAt
                : Date.now(),
            data: sanitizeSaveData(entry.data),
          };
        };
        const slots = {
          '1': cleanSlot(1),
          '2': cleanSlot(2),
          '3': cleanSlot(3),
        };
        const rawActive = parsed.activeSlotId;
        const activeSlotId: SaveSlotId | null =
          rawActive === 1 || rawActive === 2 || rawActive === 3
            ? slots[slotKey(rawActive)]
              ? rawActive
              : null
            : null;
        const fallbackActive =
          activeSlotId ||
          (slots['1'] ? 1 : slots['2'] ? 2 : slots['3'] ? 3 : null);
        return { version: 3, activeSlotId: fallbackActive, slots };
      }
    }
  } catch {
    // Fall through to legacy migration
  }

  // Automatic zero-loss migration from legacy single-slot key
  try {
    const legacyRaw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (legacyRaw) {
      const legacyData = sanitizeSaveData(JSON.parse(legacyRaw));
      const migrated: SaveStore = {
        version: 3,
        activeSlotId: 1,
        slots: {
          '1': {
            id: 1,
            name: DEFAULT_CART_NAME,
            savedAt: Date.now(),
            data: legacyData,
          },
          '2': null,
          '3': null,
        },
      };
      persistSaveStore(migrated);
      return migrated;
    }
  } catch {
    // Return empty store if legacy data is unreadable
  }

  return createEmptyStore();
}

export function saveDataToSlot(
  store: SaveStore,
  slotId: SaveSlotId,
  data: SaveData,
  explicitName?: string
): SaveStore {
  const key = slotKey(slotId);
  const existing = store.slots[key];
  const record: SaveSlotRecord = {
    id: slotId,
    name: sanitizeCartName(explicitName ?? existing?.name ?? DEFAULT_CART_NAME),
    savedAt: Date.now(),
    data,
  };
  const next: SaveStore = {
    ...store,
    activeSlotId: slotId,
    slots: { ...store.slots, [key]: record },
  };
  persistSaveStore(next);
  return next;
}

export function createNewSlot(
  store: SaveStore,
  slotId: SaveSlotId,
  name: string,
  mode: GameMode,
  language: LanguageCode,
  audioPrefs?: Pick<SaveData, 'muted' | 'volume' | 'ambienceVolume' | 'musicVolume' | 'reducedMotion'>
): SaveStore {
  const fresh: SaveData = {
    ...defaultSave(),
    mode,
    language,
    ...(audioPrefs || {}),
  };
  return saveDataToSlot(store, slotId, fresh, name);
}

export function renameSlot(store: SaveStore, slotId: SaveSlotId, newName: string): SaveStore {
  const key = slotKey(slotId);
  const existing = store.slots[key];
  if (!existing) return store;
  const next: SaveStore = {
    ...store,
    slots: {
      ...store.slots,
      [key]: { ...existing, name: sanitizeCartName(newName), savedAt: Date.now() },
    },
  };
  persistSaveStore(next);
  return next;
}

export function deleteSlot(store: SaveStore, slotId: SaveSlotId): SaveStore {
  const key = slotKey(slotId);
  const nextSlots = { ...store.slots, [key]: null };
  let nextActive: SaveSlotId | null = store.activeSlotId;
  if (nextActive === slotId) {
    nextActive = nextSlots['1'] ? 1 : nextSlots['2'] ? 2 : nextSlots['3'] ? 3 : null;
  }
  const next: SaveStore = {
    ...store,
    activeSlotId: nextActive,
    slots: nextSlots,
  };
  persistSaveStore(next);
  return next;
}

export function formatSaveTimestamp(ts: number, lang: LanguageCode): string {
  try {
    return new Intl.DateTimeFormat(lang === 'km' ? 'km-KH' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeSaveCode(slot: SaveSlotRecord): string {
  const payload = {
    v: 3,
    name: sanitizeCartName(slot.name),
    savedAt: slot.savedAt,
    data: slot.data,
  };
  return `${SAVE_CODE_PREFIX}${utf8ToBase64(JSON.stringify(payload))}`;
}

export function decodeSaveCode(
  rawCode: string
): { ok: true; name: string; data: SaveData } | { ok: false; error: string } {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste a save code first.' };
  }
  if (!trimmed.startsWith(SAVE_CODE_PREFIX)) {
    return { ok: false, error: 'Invalid code format (must start with NPR3:).' };
  }
  try {
    const jsonStr = base64ToUtf8(trimmed.slice(SAVE_CODE_PREFIX.length));
    const parsed = JSON.parse(jsonStr) as { v?: number; name?: unknown; data?: unknown };
    if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
      return { ok: false, error: 'Save code is missing cart data.' };
    }
    const cleanData = sanitizeSaveData(parsed.data);
    return {
      ok: true,
      name: sanitizeCartName(parsed.name),
      data: cleanData,
    };
  } catch {
    return { ok: false, error: 'Could not read that save code. Check that nothing was cut off.' };
  }
}
