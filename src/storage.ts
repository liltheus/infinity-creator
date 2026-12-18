// Persistência local 100% compatível com os slots da v1 no localStorage.
// Created by Mlos
import { isValidSave, migrateSave, type SaveData } from "./game";

export const THEME_KEY = "infinity-creator-theme";
export const ACTIVE_SLOT_KEY = "infinity-creator-active-slot";
export const PREFS_V2_KEY = "infinity-creator-v2-prefs";

export const slotDataKey = (slot: number) => `infinity-creator-slot-${slot}`;
export const slotUpdatedKey = (slot: number) => `infinity-creator-slot-${slot}-updated`;

export type DiscoveryMode = "quick" | "fullscreen";

export interface V2Prefs {
  muted: boolean;
  discoveryMode: DiscoveryMode;
  dailyDismissedDate: string;
}

const DEFAULT_PREFS: V2Prefs = {
  muted: false,
  discoveryMode: "quick",
  dailyDismissedDate: "",
};

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string): boolean {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function loadSlot(slot: number): SaveData | null {
  const raw = safeGet(slotDataKey(slot));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!isValidSave(parsed)) return null;
    return migrateSave(parsed);
  } catch {
    return null;
  }
}

export function loadSlotUpdated(slot: number): string | null {
  return safeGet(slotUpdatedKey(slot));
}

export function saveSlot(slot: number, data: SaveData): string | null {
  const iso = new Date().toISOString();
  const ok = safeSet(slotDataKey(slot), JSON.stringify(data));
  if (!ok) return null;
  safeSet(slotUpdatedKey(slot), iso);
  return iso;
}

export function clearSlot(slot: number): void {
  safeRemove(slotDataKey(slot));
  safeRemove(slotUpdatedKey(slot));
}

export function loadActiveSlot(): number {
  const n = Number(safeGet(ACTIVE_SLOT_KEY));
  return n >= 1 && n <= 3 ? n : 1;
}

export function saveActiveSlot(slot: number): void {
  safeSet(ACTIVE_SLOT_KEY, String(slot));
}

export function loadTheme(validIds: readonly string[]): string {
  const t = safeGet(THEME_KEY);
  return t && validIds.includes(t) ? t : "vermelho";
}

export function saveTheme(theme: string): void {
  safeSet(THEME_KEY, theme);
}

export function loadV2Prefs(): V2Prefs {
  const raw = safeGet(PREFS_V2_KEY);
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const p = JSON.parse(raw) as Partial<V2Prefs>;
    return {
      muted: Boolean(p.muted),
      discoveryMode: p.discoveryMode === "fullscreen" ? "fullscreen" : "quick",
      dailyDismissedDate: typeof p.dailyDismissedDate === "string" ? p.dailyDismissedDate : "",
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveV2Prefs(prefs: V2Prefs): void {
  safeSet(PREFS_V2_KEY, JSON.stringify(prefs));
}
