import type {
  BabyName,
  GenderFilter,
  OriginFilter,
  SwipeDecision,
} from '../types';

/**
 * Deterministic Fisher-Yates shuffle using mulberry32 PRNG so each user gets
 * a natural, non-alphabetical order that stays stable across renders/sessions
 * without ever repeating an already-swiped name.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleNames(names: BabyName[], seedKey: string): BabyName[] {
  const copy = [...names];
  const rand = mulberry32(hashString(seedKey));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns unseen names matching the active filters.
 * Custom partner suggestions (`origin === 'eget'`) are prioritized near the top
 * and never hidden by the origin filter so partners always see each other's ideas.
 * Guarantees that any name already recorded in `swipes` never appears again.
 */
export function buildUnseenDeck(
  orderedNames: BabyName[],
  swipes: Record<string, SwipeDecision>,
  genderFilter: GenderFilter,
  originFilter: OriginFilter,
): BabyName[] {
  const customUnseen: BabyName[] = [];
  const catalogUnseen: BabyName[] = [];

  for (const item of orderedNames) {
    if (swipes[item.id] !== undefined) continue;
    if (genderFilter !== 'alla' && item.gender !== genderFilter) continue;
    if (item.origin === 'eget') {
      customUnseen.push(item);
      continue;
    }
    if (originFilter !== 'alla' && item.origin !== originFilter) continue;
    catalogUnseen.push(item);
  }

  return [...customUnseen, ...catalogUnseen];
}

/**
 * Returns all names that BOTH partners liked.
 */
export function computeMatches(
  allNames: BabyName[],
  mySwipes: Record<string, SwipeDecision>,
  partnerSwipes: Record<string, SwipeDecision>,
): BabyName[] {
  return allNames.filter(
    (item) => mySwipes[item.id] === 'like' && partnerSwipes[item.id] === 'like',
  );
}

/**
 * Generates a friendly Nordic room code like "SOL-482" or "FJORD-731" (always >= 6 chars).
 */
const ROOM_WORDS = [
  'SOL',
  'NORR',
  'SAGA',
  'LUND',
  'VIK',
  'LYCKA',
  'SKOG',
  'FJORD',
  'MOLN',
  'EK',
  'LIND',
  'GLOD',
];

export function generateRoomCode(): string {
  const word = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${word}-${num}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 16);
}
