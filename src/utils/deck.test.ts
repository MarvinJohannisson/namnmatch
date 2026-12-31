import { describe, expect, it } from 'vitest';
import { BABY_NAMES, buildCustomNameId, customRecordToBabyName } from '../data/names';
import {
  buildSecondChanceDeck,
  buildUnseenDeck,
  computeMatches,
  mergeCustomNamesIntoDeck,
  normalizeRoomCode,
  shuffleNames,
} from './deck';
import {
  decodeConfigFromUrl,
  encodeConfigForUrl,
  parseFirebaseConfigInput,
} from '../firebaseConfig';
import type { CustomNameRecord, SwipeDecision } from '../types';

describe('BABY_NAMES catalog integrity', () => {
  it('contains over 1,500 unique baby names with zero duplicates, colliding variants, or empty meanings', () => {
    expect(BABY_NAMES.length).toBeGreaterThanOrEqual(1500);

    const ids = new Set(BABY_NAMES.map((n) => n.id));
    const names = new Set(BABY_NAMES.map((n) => n.name.toLowerCase()));

    expect(ids.size).toBe(BABY_NAMES.length);
    expect(names.size).toBe(BABY_NAMES.length);

    for (const entry of BABY_NAMES) {
      expect(entry.name.trim().length).toBeGreaterThanOrEqual(2);
      expect(entry.meaning.trim().length).toBeGreaterThanOrEqual(4);
      expect(entry.meaning.toLowerCase()).not.toContain('placeholder');
      expect(entry.meaning.toLowerCase()).not.toContain('skip');
      for (const variant of entry.variants ?? []) {
        expect(names.has(variant.toLowerCase())).toBe(false);
      }
    }
  });

  it('includes Swedish, Nordic, and Sweden-common English names across all genders', () => {
    const origins = new Set(BABY_NAMES.map((n) => n.origin));
    const genders = new Set(BABY_NAMES.map((n) => n.gender));

    expect(origins).toEqual(new Set(['svenskt', 'nordiskt', 'engelskt']));
    expect(genders).toEqual(new Set(['flicka', 'pojke', 'unisex']));
  });
});

describe('Deck, custom names & strict no-repeat guarantee', () => {
  it('never shows an already-swiped name again regardless of filters', () => {
    const ordered = shuffleNames(BABY_NAMES, 'test-seed-1');
    const swipes: Record<string, SwipeDecision> = {};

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

    const remainingGirls = buildUnseenDeck(ordered, swipes, 'flicka', 'svenskt');
    for (const item of remainingGirls) {
      expect(swipes[item.id]).toBeUndefined();
      expect(item.gender).toBe('flicka');
      expect(item.origin).toBe('svenskt');
    }
  });

  it('blends custom suggestions seamlessly into the deck with real origin, vibe, and strict filter matching', () => {
    const customRec: CustomNameRecord = {
      id: buildCustomNameId('Majlis'),
      name: 'Majlis',
      gender: 'flicka',
      origin: 'svenskt',
      meaning: 'Klassiskt svenskt 1900-talsnamn',
      vibe: 'Vintage',
      recent10y: 2,
      last70y: 3,
      addedBy: 'uid-partner',
      createdAt: Date.now(),
    };
    const customCard = customRecordToBabyName(customRec);
    expect(customCard.origin).toBe('svenskt');
    expect(customCard.vibe).toBe('Vintage');
    expect(customCard.meaning).toBe('Klassiskt svenskt 1900-talsnamn');

    const shuffled = shuffleNames(BABY_NAMES, 'test-seed-2');
    const merged = mergeCustomNamesIntoDeck(shuffled, [customCard], { [customCard.id]: 5 });

    // Never hijacks index 0
    expect(merged[0]?.id).not.toBe('custom-majlis');
    expect(merged[5]?.id).toBe('custom-majlis');

    // Respects origin filter just like built-in names
    const nordicOnly = buildUnseenDeck(merged, {}, 'flicka', 'nordiskt');
    expect(nordicOnly.some((item) => item.id === 'custom-majlis')).toBe(false);

    const swedishGirls = buildUnseenDeck(merged, {}, 'flicka', 'svenskt');
    expect(swedishGirls.some((item) => item.id === 'custom-majlis')).toBe(true);

    // Once swiped, it must never appear again
    const deckAfterSwipe = buildUnseenDeck(merged, { 'custom-majlis': 'like' }, 'flicka', 'svenskt');
    expect(deckAfterSwipe.some((item) => item.id === 'custom-majlis')).toBe(false);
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

  it('builds a Second Chance deck containing only partner-liked names not yet liked or reviewed', () => {
    const mySwipes: Record<string, SwipeDecision> = {
      astrid: 'like', // already matched — must be excluded
      hugo: 'pass',   // partner liked, I passed — must be included
      freja: 'pass',  // partner also passed — must be excluded
    };
    const partnerSwipes: Record<string, SwipeDecision> = {
      astrid: 'like',
      hugo: 'like',
      freja: 'pass',
      liam: 'like',   // partner liked, I haven't swiped yet — included
    };

    const initial = buildSecondChanceDeck(BABY_NAMES, mySwipes, partnerSwipes, {}, 'alla', 'alla');
    expect(initial.map((n) => n.id).sort()).toEqual(['hugo', 'liam']);

    // Respects gender & origin filters
    const onlySwedishBoys = buildSecondChanceDeck(
      BABY_NAMES,
      mySwipes,
      partnerSwipes,
      {},
      'pojke',
      'svenskt',
    );
    expect(onlySwedishBoys.map((n) => n.id)).toEqual(['hugo']);

    // Once reviewed (passed again) in Second Chance mode, it disappears from this pass
    const afterReview = buildSecondChanceDeck(
      BABY_NAMES,
      mySwipes,
      partnerSwipes,
      { hugo: true },
      'alla',
      'alla',
    );
    expect(afterReview.map((n) => n.id)).toEqual(['liam']);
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

describe('Swedish popularity meters (2y, 10y & 70y)', () => {
  it('returns valid 1..5 scores for built-in, custom, and legacy custom names across all 3 scales', async () => {
    const { getNamePopularity } = await import('../data/popularity');

    for (const entry of BABY_NAMES) {
      const pop = getNamePopularity(entry);
      expect(pop.recent2y).toBeGreaterThanOrEqual(1);
      expect(pop.recent2y).toBeLessThanOrEqual(5);
      expect(pop.recent10y).toBeGreaterThanOrEqual(1);
      expect(pop.recent10y).toBeLessThanOrEqual(5);
      expect(pop.last70y).toBeGreaterThanOrEqual(1);
      expect(pop.last70y).toBeLessThanOrEqual(5);
    }

    const alma = BABY_NAMES.find((n) => n.id === 'alma')!;
    const bonnie = BABY_NAMES.find((n) => n.id === 'bonnie')!;
    const linnea = BABY_NAMES.find((n) => n.id === 'linnea')!;
    const anders = BABY_NAMES.find((n) => n.id === 'anders')!;
    const freydis = BABY_NAMES.find((n) => n.id === 'freydis')!;

    expect(getNamePopularity(alma).recent2y).toBe(5);
    expect(getNamePopularity(alma).recent10y).toBe(5);
    // Bonnie is rising in the last 2 years compared to its 10-year average
    expect(getNamePopularity(bonnie).recent2y).toBeGreaterThan(getNamePopularity(bonnie).recent10y);
    // Linnea cooled slightly in the last 2 years compared to its 10-year and 70-year levels
    expect(getNamePopularity(linnea).recent2y).toBeLessThan(getNamePopularity(linnea).recent10y);
    expect(getNamePopularity(anders).recent2y).toBe(1);
    expect(getNamePopularity(anders).last70y).toBe(5);
    expect(getNamePopularity(freydis)).toEqual({ recent2y: 1, recent10y: 1, last70y: 1 });

    const customWithScores = customRecordToBabyName({
      id: 'custom-elodie',
      name: 'Elodie',
      gender: 'flicka',
      origin: 'engelskt',
      meaning: 'Fransk skönhet och blomster',
      vibe: 'Modernt',
      recent2y: 4,
      recent10y: 3,
      last70y: 1,
      addedBy: 'u1',
      createdAt: Date.now(),
    });
    expect(getNamePopularity(customWithScores)).toEqual({
      recent2y: 4,
      recent10y: 3,
      last70y: 1,
    });

    // Legacy custom record saved before this update still gets natural fallback metadata & all 3 meters
    const legacyCustom = customRecordToBabyName({
      id: 'custom-elodie',
      name: 'Elodie',
      gender: 'flicka',
      meaning: '',
      addedBy: 'u1',
      createdAt: Date.now(),
    });
    expect(legacyCustom.origin).toBe('engelskt');
    expect(legacyCustom.vibe).not.toContain('Eget');
    expect(legacyCustom.meaning).not.toContain('Eget');
    const legacyPop = getNamePopularity(legacyCustom);
    expect(legacyPop.recent2y).toBeGreaterThanOrEqual(1);
    expect(legacyPop.recent10y).toBeGreaterThanOrEqual(1);
    expect(legacyPop.last70y).toBeGreaterThanOrEqual(1);
  });
});
