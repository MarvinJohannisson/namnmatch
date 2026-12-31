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
 * Weaves custom names into the shuffled built-in catalog at fixed slot indices
 * so custom suggestions appear naturally during normal swiping without hijacking
 * index 0 or signaling that they were added by a partner.
 */
export function mergeCustomNamesIntoDeck(
  shuffledBuiltIn: BabyName[],
  customNames: BabyName[],
  slotIndices: Record<string, number>,
): BabyName[] {
  if (customNames.length === 0) return shuffledBuiltIn;

  const bySlot = new Map<number, BabyName[]>();
  const len = shuffledBuiltIn.length;

  for (const item of customNames) {
    const rawSlot = slotIndices[item.id];
    const slot =
      typeof rawSlot === 'number' && Number.isFinite(rawSlot)
        ? Math.max(0, Math.min(len, Math.floor(rawSlot)))
        : Math.min(len, 4 + (hashString(item.id) % 8));
    const bucket = bySlot.get(slot);
    if (bucket) {
      bucket.push(item);
    } else {
      bySlot.set(slot, [item]);
    }
  }

  const merged: BabyName[] = [];
  for (let i = 0; i <= len; i++) {
    const bucket = bySlot.get(i);
    if (bucket) {
      merged.push(...bucket);
    }
    if (i < len) {
      merged.push(shuffledBuiltIn[i]);
    }
  }
  return merged;
}

/**
 * Returns unseen names matching the active gender and origin filters.
 * Custom suggestions follow the exact same filter rules as built-in names
 * so they remain completely indistinguishable to the partner.
 * Guarantees that any name already recorded in `swipes` never appears again.
 */
export function buildUnseenDeck(
  orderedNames: BabyName[],
  swipes: Record<string, SwipeDecision>,
  genderFilter: GenderFilter,
  originFilter: OriginFilter,
): BabyName[] {
  const unseen: BabyName[] = [];

  for (const item of orderedNames) {
    if (swipes[item.id] !== undefined) continue;
    if (genderFilter !== 'alla' && item.gender !== genderFilter) continue;
    if (originFilter !== 'alla' && item.origin !== originFilter) continue;
    unseen.push(item);
  }

  return unseen;
}

/**
 * Returns names that the partner liked (`partnerSwipes[id] === 'like'`)
 * which the current user has NOT liked yet (`mySwipes[id] !== 'like'`)
 * and has not already reviewed in the current Second Chance pass.
 */
export function buildSecondChanceDeck(
  orderedNames: BabyName[],
  mySwipes: Record<string, SwipeDecision>,
  partnerSwipes: Record<string, SwipeDecision>,
  reviewedIds: Record<string, boolean>,
  genderFilter: GenderFilter,
  originFilter: OriginFilter,
): BabyName[] {
  const deck: BabyName[] = [];

  for (const item of orderedNames) {
    if (partnerSwipes[item.id] !== 'like') continue;
    if (mySwipes[item.id] === 'like') continue;
    if (reviewedIds[item.id]) continue;
    if (genderFilter !== 'alla' && item.gender !== genderFilter) continue;
    if (originFilter !== 'alla' && item.origin !== originFilter) continue;
    deck.push(item);
  }

  return deck;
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
