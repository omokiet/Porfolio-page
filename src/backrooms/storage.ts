export const USER_INFO_SAFE_KEY_HIGH_SCORE = 'backrooms_snake_best';
const TAPES_STORAGE_KEY = 'backrooms_collected_tapes';

export function readHighScore(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function writeHighScore(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function readCollectedTapes(): string[] {
  try {
    const raw = window.localStorage.getItem(TAPES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeCollectedTapes(tapes: readonly string[]): void {
  try {
    window.localStorage.setItem(TAPES_STORAGE_KEY, JSON.stringify(tapes));
  } catch {
    // Ignore storage errors in private browsing
  }
}
