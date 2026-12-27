import type { FirebaseWebConfig } from './types';

/**
 * VALFRITT (rekommenderas för permanent koppling):
 * Klistra in din Firebase Web-konfiguration från Firebase Console (Spark-planen, gratis utan kort)
 * nedan och committa till repot så är båda era telefoner automatiskt uppkopplade direkt på GitHub Pages!
 *
 * Exempel:
 * export const DEFAULT_FIREBASE_CONFIG: FirebaseWebConfig | null = {
 *   apiKey: 'AIza...',
 *   authDomain: 'ditt-projekt.firebaseapp.com',
 *   projectId: 'ditt-projekt',
 *   storageBucket: 'ditt-projekt.firebasestorage.app',
 *   messagingSenderId: '123456789',
 *   appId: '1:123456789:web:abcdef',
 * };
 */
export const DEFAULT_FIREBASE_CONFIG: FirebaseWebConfig | null = {
  apiKey: 'AIzaSyDXiPjadiEilj7IPdNWodfVx8Idkmffwz0',
  authDomain: 'namnmatch-app-71d9c.firebaseapp.com',
  projectId: 'namnmatch-app-71d9c',
  storageBucket: 'namnmatch-app-71d9c.firebasestorage.app',
  messagingSenderId: '995652625705',
  appId: '1:995652625705:web:a435da7f1c416566eec338',
};

const STORAGE_KEY = 'namnmatch_firebase_config_v1';

export function isValidFirebaseConfig(value: unknown): value is FirebaseWebConfig {
  if (!value || typeof value !== 'object') return false;
  const cfg = value as Record<string, unknown>;
  return (
    typeof cfg.apiKey === 'string' &&
    cfg.apiKey.trim().length > 5 &&
    typeof cfg.authDomain === 'string' &&
    cfg.authDomain.trim().length > 3 &&
    typeof cfg.projectId === 'string' &&
    cfg.projectId.trim().length > 2 &&
    typeof cfg.appId === 'string' &&
    cfg.appId.trim().length > 5
  );
}

/**
 * Parses either raw JSON or the JavaScript `const firebaseConfig = { ... };`
 * snippet copied straight from Firebase Console.
 */
export function parseFirebaseConfigInput(rawInput: string): FirebaseWebConfig | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Try direct JSON first
  try {
    const parsed = JSON.parse(trimmed);
    if (isValidFirebaseConfig(parsed)) {
      return pickConfigFields(parsed);
    }
  } catch {
    // Fall through to JS object literal extraction
  }

  // Extract key: "value" or key: 'value' pairs from Firebase Console JS snippet
  const fields: Record<string, string> = {};
  const keys = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ] as const;

  for (const key of keys) {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
    const match = trimmed.match(regex);
    if (match?.[1]) {
      fields[key] = match[1].trim();
    }
  }

  return isValidFirebaseConfig(fields) ? pickConfigFields(fields) : null;
}

function pickConfigFields(cfg: FirebaseWebConfig): FirebaseWebConfig {
  return {
    apiKey: cfg.apiKey.trim(),
    authDomain: cfg.authDomain.trim(),
    projectId: cfg.projectId.trim(),
    ...(cfg.storageBucket ? { storageBucket: cfg.storageBucket.trim() } : {}),
    ...(cfg.messagingSenderId ? { messagingSenderId: cfg.messagingSenderId.trim() } : {}),
    appId: cfg.appId.trim(),
  };
}

export function loadActiveFirebaseConfig(): FirebaseWebConfig | null {
  if (DEFAULT_FIREBASE_CONFIG && isValidFirebaseConfig(DEFAULT_FIREBASE_CONFIG)) {
    return pickConfigFields(DEFAULT_FIREBASE_CONFIG);
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    return isValidFirebaseConfig(parsed) ? pickConfigFields(parsed) : null;
  } catch {
    return null;
  }
}

export function saveLocalFirebaseConfig(config: FirebaseWebConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pickConfigFields(config)));
}

export function clearLocalFirebaseConfig(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Compact base64url encoder/decoder so an invite link can optionally carry
 * the Firebase Spark web config to the partner's phone on the first tap.
 */
export function encodeConfigForUrl(config: FirebaseWebConfig): string {
  const json = JSON.stringify(pickConfigFields(config));
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function decodeConfigFromUrl(encoded: string): FirebaseWebConfig | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const json = decodeURIComponent(escape(atob(padded + '='.repeat(padLength))));
    const parsed = JSON.parse(json);
    return isValidFirebaseConfig(parsed) ? pickConfigFields(parsed) : null;
  } catch {
    return null;
  }
}
