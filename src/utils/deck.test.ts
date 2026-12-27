import { describe, expect, it } from 'vitest';
import { BABY_NAMES } from '../data/names';
import {
  buildUnseenDeck,
  computeMatches,
  normalizeRoomCode,
  shuffleNames,
} from './deck';
import {
  decodeConfigFromUrl,
  encodeConfigForUrl,
  parseFirebaseConfigInput,
} from '../firebaseConfig';
import type { SwipeDecision } from '../types';

describe('BABY_NAMES catalog integrity', () => {
  it('contains over 220 unique baby names with zero duplicate IDs or names', () => {
    expect(BABY_NAMES.length).toBeGreaterThan(220);

    const ids = new Set(BABY_NAMES.map((n) => n.id));
    const names = new Set(BABY_NAMES.map((n) => n.name.toLowerCase()));

    expect(ids.size).toBe(BABY_NAMES.length);
    expect(names.size).toBe(BABY_NAMES.length);
  });

  it('includes Swedish, Nordic, and Sweden-common English names across all genders', () => {
    const origins = new Set(BABY_NAMES.map((n) => n.origin));
    const genders = new Set(BABY_NAMES.map((n) => n.gender));

    expect(origins).toEqual(new Set(['svenskt', 'nordiskt', 'engelskt']));
    expect(genders).toEqual(new Set(['flicka', 'pojke', 'unisex']));
  });
});

describe('Deck & strict no-repeat guarantee', () => {
  it('never shows an already-swiped name again regardless of filters', () => {
    const ordered = shuffleNames(BABY_NAMES, 'test-seed-1');
    const swipes: Record<string, SwipeDecision> = {};

    // Swipe through the first 50 names alternating like and pass
    for (let i = 0; i < 50; i++) {
      const deck = buildUnseenDeck(ordered, swipes, 'alla', 'alla');
      const current = deck[0];
      expect(current).toBeDefined();
      expect(swipes[current.id]).toBeUndefined();
      swipes[current.id] = i % 2 === 0 ? 'like' : 'pass';
    }

    const remainingAll = buildUnseenDeck(ordered, swipes, 'alla', 'alla');
    expect(remainingAll.length).toBe(BABY_NAMES.length - 50);

    for (const seenId of Object.keys(swipes)) {
      expect(remainingAll.some((item) => item.id === seenId)).toBe(false);
    }

    // Switching filters must still exclude swiped names
    const remainingGirls = buildUnseenDeck(ordered, swipes, 'flicka', 'svenskt');
    for (const item of remainingGirls) {
      expect(swipes[item.id]).toBeUndefined();
      expect(item.gender).toBe('flicka');
      expect(item.origin).toBe('svenskt');
    }
  });

  it('computes mutual matches only when both partners liked the name', () => {
    const mySwipes: Record<string, SwipeDecision> = {
      astrid: 'like',
      freja: 'like',
      hugo: 'pass',
      liam: 'like',
    };
    const partnerSwipes: Record<string, SwipeDecision> = {
      astrid: 'like',
      freja: 'pass',
      hugo: 'like',
      liam: 'like',
    };

    const matches = computeMatches(BABY_NAMES, mySwipes, partnerSwipes);
    expect(matches.map((m) => m.id).sort()).toEqual(['astrid', 'liam']);
  });

  it('normalizes room codes consistently', () => {
    expect(normalizeRoomCode(' sol-482 ')).toBe('SOL-482');
    expect(normalizeRoomCode('fjord 99!')).toBe('FJORD99');
  });
});

describe('Firebase config parsing & URL codec', () => {
  it('parses JavaScript snippet copied directly from Firebase Console', () => {
    const snippet = `
      const firebaseConfig = {
        apiKey: "AIzaSyTestKey123456",
        authDomain: "namnmatch-demo.firebaseapp.com",
        projectId: "namnmatch-demo",
        storageBucket: "namnmatch-demo.firebasestorage.app",
        messagingSenderId: "987654321",
        appId: "1:987654321:web:abcdef123456"
      };
    `;
    const parsed = parseFirebaseConfigInput(snippet);
    expect(parsed).toEqual({
      apiKey: 'AIzaSyTestKey123456',
      authDomain: 'namnmatch-demo.firebaseapp.com',
      projectId: 'namnmatch-demo',
      storageBucket: 'namnmatch-demo.firebasestorage.app',
      messagingSenderId: '987654321',
      appId: '1:987654321:web:abcdef123456',
    });

    const encoded = encodeConfigForUrl(parsed!);
    expect(decodeConfigFromUrl(encoded)).toEqual(parsed);
  });
});
