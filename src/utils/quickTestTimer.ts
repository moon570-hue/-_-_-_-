export const QUICK_TEST_DURATION_MS = 5 * 60 * 1000;
export const QUICK_TEST_STORAGE_KEY = 'math_bridge_quick_test_v1';

export interface QuickTestSession {
  endTimestamp: number;
  answers: Record<string, number>;
  currentIdx: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

function sanitizeAnswers(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0) {
      result[k] = v;
    }
  }
  return result;
}

export function loadQuickTestSession(storage?: StorageLike): QuickTestSession | null {
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(QUICK_TEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuickTestSession>;
    if (typeof parsed.endTimestamp !== 'number' || !Number.isFinite(parsed.endTimestamp)) {
      return null;
    }
    const currentIdx =
      typeof parsed.currentIdx === 'number' &&
      Number.isInteger(parsed.currentIdx) &&
      parsed.currentIdx >= 0
        ? parsed.currentIdx
        : 0;
    return {
      endTimestamp: parsed.endTimestamp,
      answers: sanitizeAnswers(parsed.answers),
      currentIdx,
    };
  } catch {
    return null;
  }
}

export function saveQuickTestSession(session: QuickTestSession, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(QUICK_TEST_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function createQuickTestSession(
  now = Date.now(),
  storage?: StorageLike
): QuickTestSession {
  const session: QuickTestSession = {
    endTimestamp: now + QUICK_TEST_DURATION_MS,
    answers: {},
    currentIdx: 0,
  };
  saveQuickTestSession(session, storage);
  return session;
}

export function ensureQuickTestSession(
  now = Date.now(),
  storage?: StorageLike
): QuickTestSession {
  const existing = loadQuickTestSession(storage);
  if (existing) {
    return existing;
  }
  return createQuickTestSession(now, storage);
}

export function updateQuickTestProgress(
  answers: Record<string, number>,
  currentIdx: number,
  now = Date.now(),
  storage?: StorageLike
): QuickTestSession {
  const existing = ensureQuickTestSession(now, storage);
  const updated: QuickTestSession = {
    endTimestamp: existing.endTimestamp,
    answers: sanitizeAnswers(answers),
    currentIdx: Math.max(0, Math.floor(currentIdx)),
  };
  saveQuickTestSession(updated, storage);
  return updated;
}

export function clearQuickTestSession(storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(QUICK_TEST_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getRemainingSeconds(endTimestamp: number, now = Date.now()): number {
  const diffMs = endTimestamp - now;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / 1000);
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
