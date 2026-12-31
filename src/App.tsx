import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Flame,
  Heart,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  BABY_NAMES,
  buildCustomNameId,
  customRecordToBabyName,
} from './data/names';
import {
  DEFAULT_FIREBASE_CONFIG,
  clearLocalFirebaseConfig,
  decodeConfigFromUrl,
  encodeConfigForUrl,
  loadActiveFirebaseConfig,
  saveLocalFirebaseConfig,
} from './firebaseConfig';
import {
  addRoomCustomName,
  createCoupleRoom,
  formatFirebaseError,
  joinCoupleRoom,
  recordRoomSwipe,
  releasePartnerSlot,
  removeRoomCustomName,
  removeRoomSwipe,
  resetRoomMemberSwipes,
  subscribeToRoom,
  subscribeToRoomCustomNames,
  toggleRoomFavorite,
  updateRoomSurname,
} from './services/firebaseSync';
import { registerPwaUpdates } from './services/pwaUpdate';
import type {
  BabyName,
  CustomNameInput,
  CustomNameRecord,
  FirebaseWebConfig,
  GenderFilter,
  OriginFilter,
  RoomData,
  SwipeDecision,
  SyncStatus,
} from './types';
import {
  buildSecondChanceDeck,
  buildUnseenDeck,
  computeMatches,
  hashString,
  mergeCustomNamesIntoDeck,
  normalizeRoomCode,
  shuffleNames,
} from './utils/deck';
import { SwipeCard } from './components/SwipeCard';
import { MatchModal } from './components/MatchModal';
import { FirebaseSetupModal } from './components/FirebaseSetupModal';
import { AddCustomNameModal } from './components/AddCustomNameModal';
import { MatchesView } from './components/MatchesView';
import { LikedView } from './components/LikedView';
import { CoupleView } from './components/CoupleView';

type TabKey = 'swipe' | 'matches' | 'liked' | 'couple';
type SwipeMode = 'normal' | 'second_chance';

const SWIPES_STORAGE_KEY = 'namnmatch_swipes_v1';
const ROOM_STORAGE_KEY = 'namnmatch_room_code_v1';
const NAME_STORAGE_KEY = 'namnmatch_display_name_v1';
const SURNAME_STORAGE_KEY = 'namnmatch_surname_v1';
const CUSTOM_NAMES_STORAGE_KEY = 'namnmatch_custom_names_v1';
const CUSTOM_SLOTS_STORAGE_KEY = 'namnmatch_custom_slots_v1';
const SEED_STORAGE_KEY = 'namnmatch_deck_seed_v1';
const SEEN_MATCHES_KEY = 'namnmatch_seen_matches_v1';
const SECOND_CHANCE_REVIEWED_KEY = 'namnmatch_second_chance_v1';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getOrCreateDeckSeed(): string {
  try {
    const existing = localStorage.getItem(SEED_STORAGE_KEY);
    if (existing) return existing;
    const created = `seed-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SEED_STORAGE_KEY, created);
    return created;
  } catch {
    return 'namnmatch-default-seed';
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('swipe');
  const [swipeMode, setSwipeMode] = useState<SwipeMode>('normal');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('alla');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('alla');
  const [showOriginFilter, setShowOriginFilter] = useState(false);

  const [deckSeed] = useState<string>(() => getOrCreateDeckSeed());

  const [localSwipes, setLocalSwipes] = useState<Record<string, SwipeDecision>>(() =>
    loadJsonStorage<Record<string, SwipeDecision>>(SWIPES_STORAGE_KEY, {}),
  );
  // Optimistic layer ensures instant 0ms feedback on Swipe, Undo, Unlike, and Reset even while synced
  const [optimisticSwipes, setOptimisticSwipes] = useState<
    Record<string, SwipeDecision | null>
  >({});
  const [lastSwipe, setLastSwipe] = useState<{
    nameId: string;
    decision: SwipeDecision;
    previousDecision?: SwipeDecision;
    wasSecondChance: boolean;
  } | null>(null);
  const [programmaticSwipe, setProgrammaticSwipe] = useState<SwipeDecision | null>(null);

  const [localSurname, setLocalSurname] = useState<string>(() => {
    try {
      return localStorage.getItem(SURNAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [localCustomNames, setLocalCustomNames] = useState<Record<string, CustomNameRecord>>(() =>
    loadJsonStorage<Record<string, CustomNameRecord>>(CUSTOM_NAMES_STORAGE_KEY, {}),
  );
  const [customSlotIndices, setCustomSlotIndices] = useState<Record<string, number>>(() =>
    loadJsonStorage<Record<string, number>>(CUSTOM_SLOTS_STORAGE_KEY, {}),
  );

  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseWebConfig | null>(() =>
    loadActiveFirebaseConfig(),
  );
  const [roomCode, setRoomCode] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ROOM_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [secondChanceReviewed, setSecondChanceReviewed] = useState<Record<string, boolean>>(() => {
    try {
      const savedRoom = localStorage.getItem(ROOM_STORAGE_KEY);
      if (!savedRoom) return {};
      return loadJsonStorage<Record<string, boolean>>(
        `${SECOND_CHANCE_REVIEWED_KEY}_${savedRoom}`,
        {},
      );
    } catch {
      return {};
    }
  });
  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [pendingInviteCode, setPendingInviteCode] = useState<string>('');
  const [roomData, setRoomData] = useState<RoomData | null>(null);
  const [roomCustomNames, setRoomCustomNames] = useState<Record<string, CustomNameRecord>>({});
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadActiveFirebaseConfig() ? 'ready_no_room' : 'unconfigured',
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [matchQueue, setMatchQueue] = useState<BabyName[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    return registerPwaUpdates(() => setUpdateAvailable(true));
  }, []);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Sync Second Chance reviewed state when switching rooms
  useEffect(() => {
    if (!roomCode) {
      setSwipeMode('normal');
      setSecondChanceReviewed({});
      return;
    }
    setSecondChanceReviewed(
      loadJsonStorage<Record<string, boolean>>(`${SECOND_CHANCE_REVIEWED_KEY}_${roomCode}`, {}),
    );
  }, [roomCode]);

  // Bug #2 fix: cancel any pending programmatic swipe if filters, tab, or mode change mid-animation
  useEffect(() => {
    setProgrammaticSwipe(null);
  }, [genderFilter, originFilter, activeTab, swipeMode]);

  // Parse incoming invite URL parameters (?room=SOL-482&cfg=...) once on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const incomingRoom = normalizeRoomCode(params.get('room') || '');
    const incomingCfg = params.get('cfg');

    if (incomingCfg) {
      const decoded = decodeConfigFromUrl(incomingCfg);
      if (decoded) {
        saveLocalFirebaseConfig(decoded);
        setFirebaseConfig(decoded);
      }
    }

    if (incomingRoom) {
      setPendingInviteCode(incomingRoom);
      setActiveTab('couple');
      showToast(`Inbjudan till parrum ${incomingRoom} hittad`);
    }

    if (incomingRoom || incomingCfg) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, [showToast]);

  // Persist local state
  useEffect(() => {
    try {
      localStorage.setItem(SWIPES_STORAGE_KEY, JSON.stringify(localSwipes));
    } catch {
      // Ignore storage quota errors
    }
  }, [localSwipes]);

  useEffect(() => {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, displayName);
    } catch {
      // Ignore
    }
  }, [displayName]);

  useEffect(() => {
    try {
      localStorage.setItem(SURNAME_STORAGE_KEY, localSurname);
    } catch {
      // Ignore
    }
  }, [localSurname]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_NAMES_STORAGE_KEY, JSON.stringify(localCustomNames));
    } catch {
      // Ignore
    }
  }, [localCustomNames]);

  // Subscribe to Firestore couple room + customNames subcollection in real time
  useEffect(() => {
    if (!firebaseConfig) {
      setSyncStatus('unconfigured');
      setRoomData(null);
      setRoomCustomNames({});
      return;
    }

    if (!roomCode) {
      setSyncStatus('ready_no_room');
      setRoomData(null);
      setRoomCustomNames({});
      return;
    }

    setSyncStatus('connecting');
    setSyncError(null);

    const unsubscribeRoom = subscribeToRoom(
      firebaseConfig,
      roomCode,
      (data, uid) => {
        setCurrentUid(uid);
        if (!data) {
          setRoomData(null);
          setSyncStatus('error');
          setSyncError(`Parrummet ${roomCode} hittades inte längre.`);
          return;
        }
        setRoomData(data);
        setSyncStatus('connected');
        setSyncError(null);

        const remoteSwipes = data.members?.[uid]?.swipes ?? {};
        // Reconcile optimistic overrides once server catches up
        setOptimisticSwipes((prev) => {
          const next = { ...prev };
          let changed = false;
          for (const [id, expected] of Object.entries(prev)) {
            const actual = remoteSwipes[id] ?? null;
            if (actual === expected) {
              delete next[id];
              changed = true;
            }
          }
          return changed ? next : prev;
        });

        setLocalSwipes(remoteSwipes);
      },
      (errMessage) => {
        setSyncStatus('error');
        setSyncError(errMessage);
      },
    );

    const unsubscribeCustomNames = subscribeToRoomCustomNames(
      firebaseConfig,
      roomCode,
      (records) => setRoomCustomNames(records),
      (errMessage) => setSyncError(errMessage),
    );

    return () => {
      unsubscribeRoom();
      unsubscribeCustomNames();
    };
  }, [firebaseConfig, roomCode]);

  // Combine built-in catalog + custom names (from Firestore room subcollection if connected, else local)
  const activeCustomRecords = useMemo<CustomNameRecord[]>(() => {
    const map = roomCode && roomData ? roomCustomNames : localCustomNames;
    return Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  }, [roomCode, roomData, roomCustomNames, localCustomNames]);

  const shuffledBuiltIn = useMemo(() => shuffleNames(BABY_NAMES, deckSeed), [deckSeed]);

  const customBabyNames = useMemo<BabyName[]>(
    () => activeCustomRecords.map(customRecordToBabyName),
    [activeCustomRecords],
  );

  const allNames = useMemo<BabyName[]>(
    () => [...customBabyNames, ...BABY_NAMES],
    [customBabyNames],
  );

  const nameById = useMemo<Record<string, BabyName>>(
    () => Object.fromEntries(allNames.map((entry) => [entry.id, entry])),
    [allNames],
  );

  const activeSurname = useMemo(() => {
    if (roomCode && roomData && typeof roomData.surname === 'string') {
      return roomData.surname;
    }
    return localSurname;
  }, [roomCode, roomData, localSurname]);

  // Layer base swipes + optimistic overrides for instant 0ms UI updates on Swipe / Undo / Reset
  const mySwipes = useMemo<Record<string, SwipeDecision>>(() => {
    const base =
      roomCode && currentUid && roomData?.members?.[currentUid]
        ? { ...(roomData.members[currentUid].swipes ?? {}) }
        : { ...localSwipes };

    for (const [id, override] of Object.entries(optimisticSwipes)) {
      if (override === null) {
        delete base[id];
      } else {
        base[id] = override;
      }
    }
    return base;
  }, [localSwipes, roomCode, roomData, currentUid, optimisticSwipes]);

  // Assign each newly discovered custom name a fixed, natural-feeling slot 3–11 unseen cards ahead
  useEffect(() => {
    const missing = customBabyNames.filter((item) => customSlotIndices[item.id] === undefined);
    if (missing.length === 0) return;

    const unseenIndices: number[] = [];
    for (let i = 0; i < shuffledBuiltIn.length; i++) {
      if (mySwipes[shuffledBuiltIn[i].id] === undefined) {
        unseenIndices.push(i);
      }
    }

    setCustomSlotIndices((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const item of missing) {
        if (next[item.id] !== undefined) continue;
        const offset = 3 + (hashString(`${deckSeed}:${item.id}`) % 9);
        next[item.id] =
          unseenIndices.length > 0
            ? unseenIndices[Math.min(offset, unseenIndices.length - 1)]
            : shuffledBuiltIn.length;
        changed = true;
      }
      if (changed) {
        try {
          localStorage.setItem(CUSTOM_SLOTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      }
      return prev;
    });
  }, [customBabyNames, customSlotIndices, deckSeed, mySwipes, shuffledBuiltIn]);

  const orderedNames = useMemo(
    () => mergeCustomNamesIntoDeck(shuffledBuiltIn, customBabyNames, customSlotIndices),
    [shuffledBuiltIn, customBabyNames, customSlotIndices],
  );

  const partnerMember = useMemo(() => {
    if (!roomData || !currentUid) return null;
    return Object.values(roomData.members ?? {}).find((m) => m.uid !== currentUid) ?? null;
  }, [roomData, currentUid]);

  const partnerSwipes = useMemo<Record<string, SwipeDecision>>(
    () => partnerMember?.swipes ?? {},
    [partnerMember],
  );

  const unseenDeck = useMemo(
    () => buildUnseenDeck(orderedNames, mySwipes, genderFilter, originFilter),
    [orderedNames, mySwipes, genderFilter, originFilter],
  );

  const secondChanceDeck = useMemo(
    () =>
      buildSecondChanceDeck(
        orderedNames,
        mySwipes,
        partnerSwipes,
        secondChanceReviewed,
        genderFilter,
        originFilter,
      ),
    [orderedNames, mySwipes, partnerSwipes, secondChanceReviewed, genderFilter, originFilter],
  );

  const partnerUnmatchedLikesCount = useMemo(
    () =>
      allNames.filter(
        (item) => partnerSwipes[item.id] === 'like' && mySwipes[item.id] !== 'like',
      ).length,
    [allNames, partnerSwipes, mySwipes],
  );

  const secondChanceRemainingCount = useMemo(
    () =>
      buildSecondChanceDeck(
        orderedNames,
        mySwipes,
        partnerSwipes,
        secondChanceReviewed,
        'alla',
        'alla',
      ).length,
    [orderedNames, mySwipes, partnerSwipes, secondChanceReviewed],
  );

  const isSecondChance = swipeMode === 'second_chance' && Boolean(roomCode && partnerMember);
  const activeDeck = isSecondChance ? secondChanceDeck : unseenDeck;

  const persistSecondChanceReviewed = useCallback(
    (updater: (prev: Record<string, boolean>) => Record<string, boolean>) => {
      setSecondChanceReviewed((prev) => {
        const next = updater(prev);
        if (roomCode) {
          try {
            localStorage.setItem(
              `${SECOND_CHANCE_REVIEWED_KEY}_${roomCode}`,
              JSON.stringify(next),
            );
          } catch {
            // Ignore storage quota errors
          }
        }
        return next;
      });
    },
    [roomCode],
  );

  const handleStartSecondChance = useCallback(() => {
    if (secondChanceRemainingCount === 0 && partnerUnmatchedLikesCount > 0) {
      persistSecondChanceReviewed(() => ({}));
    }
    setGenderFilter('alla');
    setOriginFilter('alla');
    setSwipeMode('second_chance');
    setActiveTab('swipe');
  }, [secondChanceRemainingCount, partnerUnmatchedLikesCount, persistSecondChanceReviewed]);

  const handleRestartSecondChance = useCallback(() => {
    persistSecondChanceReviewed(() => ({}));
    setGenderFilter('alla');
    setOriginFilter('alla');
    showToast('Började om Andra chansen');
  }, [persistSecondChanceReviewed, showToast]);

  const matches = useMemo(
    () => computeMatches(allNames, mySwipes, partnerSwipes),
    [allNames, mySwipes, partnerSwipes],
  );

  const matchedIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches]);

  const likedNames = useMemo(
    () => allNames.filter((item) => mySwipes[item.id] === 'like'),
    [allNames, mySwipes],
  );

  // Bug #5 fix: queue EVERY unseen mutual match so multiple matches while away are all celebrated
  useEffect(() => {
    if (!roomCode || matches.length === 0) return;
    const seenKey = `${SEEN_MATCHES_KEY}_${roomCode}`;
    const seenIds = new Set<string>(loadJsonStorage<string[]>(seenKey, []));
    const brandNew = matches.filter((m) => !seenIds.has(m.id));
    if (brandNew.length > 0) {
      brandNew.forEach((m) => seenIds.add(m.id));
      try {
        localStorage.setItem(seenKey, JSON.stringify(Array.from(seenIds)));
      } catch {
        // Ignore
      }
      setMatchQueue((prev) => {
        const queuedIds = new Set(prev.map((item) => item.id));
        const toAppend = brandNew.filter((item) => !queuedIds.has(item.id));
        return toAppend.length > 0 ? [...prev, ...toAppend] : prev;
      });
    }
  }, [matches, roomCode]);

  const handleSwipeComplete = useCallback(
    (name: BabyName, decision: SwipeDecision) => {
      const previousDecision = mySwipes[name.id];
      setProgrammaticSwipe(null);
      setLastSwipe({
        nameId: name.id,
        decision,
        previousDecision,
        wasSecondChance: isSecondChance,
      });

      if (isSecondChance) {
        persistSecondChanceReviewed((prev) => ({ ...prev, [name.id]: true }));
      }

      // Skip redundant Firestore write if already recorded with the same decision (e.g. pass -> pass in Second Chance)
      if (previousDecision === decision) {
        return;
      }

      setLocalSwipes((prev) => ({ ...prev, [name.id]: decision }));
      setOptimisticSwipes((prev) => ({ ...prev, [name.id]: decision }));

      if (firebaseConfig && roomCode) {
        recordRoomSwipe(firebaseConfig, roomCode, name.id, decision).catch((err) => {
          setOptimisticSwipes((prev) => {
            const next = { ...prev };
            delete next[name.id];
            return next;
          });
          setSyncError(formatFirebaseError(err));
        });
      }
    },
    [firebaseConfig, roomCode, mySwipes, isSecondChance, persistSecondChanceReviewed],
  );

  // Bug #3 fix: optimistic undo updates UI immediately even before Firestore round-trip completes
  const handleUndoLast = useCallback(() => {
    if (!lastSwipe) return;
    const { nameId, decision, previousDecision, wasSecondChance } = lastSwipe;
    setLastSwipe(null);

    if (wasSecondChance) {
      persistSecondChanceReviewed((prev) => {
        const next = { ...prev };
        delete next[nameId];
        return next;
      });
    }

    // Allow re-celebrating if this name had just matched
    if (roomCode) {
      const seenKey = `${SEEN_MATCHES_KEY}_${roomCode}`;
      const seen = loadJsonStorage<string[]>(seenKey, []).filter((id) => id !== nameId);
      try {
        localStorage.setItem(seenKey, JSON.stringify(seen));
      } catch {
        // Ignore
      }
    }

    if (previousDecision !== undefined) {
      if (previousDecision !== decision) {
        setLocalSwipes((prev) => ({ ...prev, [nameId]: previousDecision }));
        setOptimisticSwipes((prev) => ({ ...prev, [nameId]: previousDecision }));
        if (firebaseConfig && roomCode) {
          recordRoomSwipe(firebaseConfig, roomCode, nameId, previousDecision).catch((err) => {
            setOptimisticSwipes((prev) => {
              const next = { ...prev };
              delete next[nameId];
              return next;
            });
            setSyncError(formatFirebaseError(err));
          });
        }
      }
    } else {
      setLocalSwipes((prev) => {
        const next = { ...prev };
        delete next[nameId];
        return next;
      });
      setOptimisticSwipes((prev) => ({ ...prev, [nameId]: null }));

      if (firebaseConfig && roomCode) {
        removeRoomSwipe(firebaseConfig, roomCode, nameId).catch((err) => {
          setOptimisticSwipes((prev) => {
            const next = { ...prev };
            delete next[nameId];
            return next;
          });
          setSyncError(formatFirebaseError(err));
        });
      }
    }

    const undoneName = nameById[nameId]?.name;
    if (undoneName) {
      showToast(`Ångrade ${undoneName}`);
    }
  }, [lastSwipe, firebaseConfig, roomCode, nameById, showToast, persistSecondChanceReviewed]);

  const handleUnlikeName = useCallback(
    (item: BabyName) => {
      setLocalSwipes((prev) => ({ ...prev, [item.id]: 'pass' }));
      setOptimisticSwipes((prev) => ({ ...prev, [item.id]: 'pass' }));
      if (firebaseConfig && roomCode) {
        recordRoomSwipe(firebaseConfig, roomCode, item.id, 'pass').catch((err) => {
          setOptimisticSwipes((prev) => {
            const next = { ...prev };
            delete next[item.id];
            return next;
          });
          setSyncError(formatFirebaseError(err));
        });
      }
      showToast(`Tog bort ${item.name} från gillade`);
    },
    [firebaseConfig, roomCode, showToast],
  );

  const activeCelebration = matchQueue[0] ?? null;

  // Keyboard shortcuts for desktop swiping
  useEffect(() => {
    if (
      activeTab !== 'swipe' ||
      showSetupModal ||
      showAddCustomModal ||
      activeCelebration ||
      activeDeck.length === 0
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setProgrammaticSwipe('like');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setProgrammaticSwipe('pass');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, showSetupModal, showAddCustomModal, activeCelebration, activeDeck.length]);

  const handleSaveFirebaseConfig = (config: FirebaseWebConfig) => {
    saveLocalFirebaseConfig(config);
    setFirebaseConfig(config);
    setShowSetupModal(false);
    setSyncError(null);
    showToast('Firebase Spark kopplad!');
  };

  const handleClearFirebaseConfig = () => {
    clearLocalFirebaseConfig();
    setFirebaseConfig(DEFAULT_FIREBASE_CONFIG);
    setRoomCode(null);
    setRoomData(null);
    setOptimisticSwipes({});
    localStorage.removeItem(ROOM_STORAGE_KEY);
    setShowSetupModal(false);
    showToast('Frånkopplad från Firebase');
  };

  const handleCreateRoom = async () => {
    if (!firebaseConfig) {
      setShowSetupModal(true);
      return;
    }
    setSyncError(null);
    try {
      const { roomCode: createdCode, uid } = await createCoupleRoom(
        firebaseConfig,
        displayName || 'Partner 1',
        mySwipes,
        localSurname,
        localCustomNames,
      );
      setCurrentUid(uid);
      setRoomCode(createdCode);
      setOptimisticSwipes({});
      localStorage.setItem(ROOM_STORAGE_KEY, createdCode);
      showToast(`Parrum ${createdCode} skapat!`);
    } catch (err) {
      setSyncError(formatFirebaseError(err));
    }
  };

  const handleJoinRoom = async (code: string) => {
    if (!firebaseConfig) {
      setShowSetupModal(true);
      return;
    }
    setSyncError(null);
    try {
      const { roomCode: joinedCode, uid } = await joinCoupleRoom(
        firebaseConfig,
        code,
        displayName || 'Partner 2',
        mySwipes,
      );
      setCurrentUid(uid);
      setRoomCode(joinedCode);
      setPendingInviteCode('');
      setOptimisticSwipes({});
      localStorage.setItem(ROOM_STORAGE_KEY, joinedCode);
      showToast(`Ansluten till ${joinedCode}!`);
    } catch (err) {
      setSyncError(formatFirebaseError(err));
    }
  };

  const handleLeaveRoom = () => {
    setRoomCode(null);
    setRoomData(null);
    setOptimisticSwipes({});
    localStorage.removeItem(ROOM_STORAGE_KEY);
    showToast('Lämnade parrummet');
  };

  const handleReleasePartnerSlot = async () => {
    if (!firebaseConfig || !roomCode) return;
    setSyncError(null);
    try {
      await releasePartnerSlot(firebaseConfig, roomCode);
      showToast('Plats frigjord — din sambo kan nu gå med igen!');
    } catch (err) {
      setSyncError(formatFirebaseError(err));
    }
  };

  const buildInviteUrl = (): string => {
    const base = `${window.location.origin}${window.location.pathname}`;
    if (!roomCode) return base;
    const params = new URLSearchParams();
    params.set('room', roomCode);
    if (firebaseConfig && !DEFAULT_FIREBASE_CONFIG) {
      params.set('cfg', encodeConfigForUrl(firebaseConfig));
    }
    return `${base}?${params.toString()}`;
  };

  const handleCopyInviteLink = async () => {
    const url = buildInviteUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast('Inbjudningslänk kopierad!');
    } catch {
      showToast('Kunde inte kopiera automatiskt');
    }
  };

  const handleShareInviteLink = async () => {
    const url = buildInviteUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Namnmatch — Swipa barnnamn med mig',
          text: `Gå med i vårt parrum (${roomCode}) i Namnmatch så ser vi vilka barnnamn vi matchar på!`,
          url,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall back to copy
      }
    }
    await handleCopyInviteLink();
  };

  const handleToggleFavorite = (nameId: string) => {
    if (!firebaseConfig || !roomCode) return;
    const nextValue = !roomData?.favorites?.[nameId];
    toggleRoomFavorite(firebaseConfig, roomCode, nameId, nextValue).catch((err) => {
      setSyncError(formatFirebaseError(err));
    });
  };

  const handleSaveSurname = async (nextSurname: string) => {
    const trimmed = nextSurname.trim().slice(0, 40);
    setLocalSurname(trimmed);
    if (firebaseConfig && roomCode) {
      try {
        await updateRoomSurname(firebaseConfig, roomCode, trimmed);
      } catch (err) {
        setSyncError(formatFirebaseError(err));
        return;
      }
    }
    showToast(trimmed ? `Efternamn "${trimmed}" sparat` : 'Efternamn borttaget');
  };

  const handleAddCustomName = async (input: CustomNameInput, autoLike: boolean) => {
    if (firebaseConfig && roomCode) {
      const record = await addRoomCustomName(firebaseConfig, roomCode, input, autoLike);
      if (autoLike) {
        setOptimisticSwipes((prev) => ({ ...prev, [record.id]: 'like' }));
      }
      showToast(`Lade till "${record.name}"!`);
      return;
    }

    const cleanName = input.name.trim().slice(0, 30);
    const cleanNamnsdag = input.namnsdag?.trim().slice(0, 25);
    const id = buildCustomNameId(cleanName);
    const record: CustomNameRecord = {
      id,
      name: cleanName,
      gender: input.gender,
      origin: input.origin,
      meaning: input.meaning.trim().slice(0, 120),
      vibe: input.vibe.trim().slice(0, 30),
      recent2y: input.recent2y,
      recent10y: input.recent10y,
      last70y: input.last70y,
      ...(cleanNamnsdag ? { namnsdag: cleanNamnsdag } : {}),
      addedBy: currentUid || 'local',
      createdAt: Date.now(),
    };
    setLocalCustomNames((prev) => ({ ...prev, [id]: record }));
    if (autoLike) {
      setLocalSwipes((prev) => ({ ...prev, [id]: 'like' }));
    }
    showToast(`Lade till "${cleanName}"!`);
  };

  const handleRemoveCustomName = async (nameId: string) => {
    if (firebaseConfig && roomCode) {
      try {
        await removeRoomCustomName(firebaseConfig, roomCode, nameId);
        showToast('Tog bort eget namnförslag');
      } catch (err) {
        setSyncError(formatFirebaseError(err));
      }
      return;
    }
    setLocalCustomNames((prev) => {
      const next = { ...prev };
      delete next[nameId];
      return next;
    });
    showToast('Tog bort eget namnförslag');
  };

  // Bug #1 fix: reset BOTH local and Firestore member swipes when connected to a room
  const handleResetMySwipes = async () => {
    const prevIds = Object.keys(mySwipes);
    const clearedOverrides: Record<string, null> = {};
    for (const id of prevIds) {
      clearedOverrides[id] = null;
    }

    setLocalSwipes({});
    setLastSwipe(null);
    setMatchQueue([]);
    setSwipeMode('normal');
    setSecondChanceReviewed({});
    localStorage.removeItem(SWIPES_STORAGE_KEY);
    if (roomCode) {
      localStorage.removeItem(`${SEEN_MATCHES_KEY}_${roomCode}`);
      localStorage.removeItem(`${SECOND_CHANCE_REVIEWED_KEY}_${roomCode}`);
    }

    if (firebaseConfig && roomCode) {
      setOptimisticSwipes(clearedOverrides);
      try {
        await resetRoomMemberSwipes(firebaseConfig, roomCode);
        setOptimisticSwipes({});
      } catch (err) {
        setOptimisticSwipes({});
        setSyncError(formatFirebaseError(err));
        return;
      }
    }
    showToast('Dina swipes är nollställda');
  };

  const totalSeenCount = Object.keys(mySwipes).length;
  const currentCard = activeDeck[0];
  const nextCard = activeDeck[1];
  const partnerLabel = partnerMember?.displayName || 'din sambo';
  const partnerPossessive = /[sxzSXZ]$/.test(partnerLabel) ? partnerLabel : `${partnerLabel}s`;

  return (
    <div className="app-shell">
      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      <header className="app-header">
        <div className="brand-mark">
          <div className="brand-icon" aria-hidden="true">
            <Heart size={18} fill="currentColor" />
          </div>
          <h1 className="brand-title">Namnmatch</h1>
        </div>

        <button
          id="header-sync-chip"
          type="button"
          className={`sync-chip ${
            syncStatus === 'connected'
              ? 'sync-chip--live'
              : syncStatus === 'unconfigured'
                ? 'sync-chip--setup'
                : ''
          }`}
          onClick={() => setActiveTab('couple')}
        >
          <span className="sync-dot" aria-hidden="true" />
          {syncStatus === 'connected'
            ? roomCode
            : firebaseConfig
              ? 'Koppla parrum'
              : 'Koppla synk'}
        </button>
      </header>

      {updateAvailable && (
        <button
          id="update-bar"
          type="button"
          className="update-bar"
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={15} />
          <span>Ny version tillgänglig — tryck för att uppdatera</span>
        </button>
      )}

      <main className="app-main">
        {activeTab === 'swipe' && (
          <>
            <div className="filter-bar">
              {isSecondChance && (
                <div className="second-chance-banner" role="status">
                  <span className="second-chance-banner-text">
                    <Sparkles size={14} />
                    Andra chansen · {partnerPossessive} gillade
                  </span>
                  <button
                    id="exit-second-chance-btn"
                    type="button"
                    className="second-chance-exit-btn"
                    onClick={() => setSwipeMode('normal')}
                  >
                    <X size={13} />
                    Tillbaka
                  </button>
                </div>
              )}

              <div className="filter-toolbar">
                <div className="filter-row" role="group" aria-label="Filtrera på kön">
                  {(
                    [
                      ['alla', 'Alla'],
                      ['flicka', 'Flicka'],
                      ['pojke', 'Pojke'],
                      ['unisex', 'Unisex'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`filter-pill ${genderFilter === key ? 'filter-pill--active' : ''}`}
                      onClick={() => setGenderFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  id="toggle-origin-filter-btn"
                  type="button"
                  className={`filter-toggle-btn ${
                    showOriginFilter || originFilter !== 'alla' ? 'filter-toggle-btn--active' : ''
                  }`}
                  aria-expanded={showOriginFilter}
                  aria-label="Filtrera på ursprung"
                  onClick={() => setShowOriginFilter((prev) => !prev)}
                >
                  <SlidersHorizontal size={15} />
                  {originFilter !== 'alla' && <span className="filter-active-dot" />}
                </button>
              </div>

              {showOriginFilter && (
                <div className="filter-row" role="group" aria-label="Filtrera på ursprung">
                  {(
                    [
                      ['alla', 'Alla ursprung'],
                      ['svenskt', 'Svenska'],
                      ['nordiskt', 'Nordiska'],
                      ['engelskt', 'Internationella'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`filter-pill filter-pill--sub ${
                        originFilter === key ? 'filter-pill--active' : ''
                      }`}
                      onClick={() => setOriginFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className="deck-meta-row">
                {isSecondChance ? (
                  <>
                    <span>{secondChanceDeck.length} kvar av {partnerPossessive} gillade</span>
                    <span>{matches.length} matchningar</span>
                  </>
                ) : (
                  <>
                    <span>{unseenDeck.length} kvar i filtret</span>
                    {partnerMember && partnerUnmatchedLikesCount > 0 ? (
                      <button
                        id="swipe-second-chance-chip"
                        type="button"
                        className="second-chance-chip"
                        onClick={handleStartSecondChance}
                      >
                        <Sparkles size={12} />
                        Andra chansen ({secondChanceRemainingCount || partnerUnmatchedLikesCount})
                      </button>
                    ) : (
                      <span>
                        {totalSeenCount} av {allNames.length} sedda
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="swipe-stage">
              {currentCard ? (
                <>
                  <SwipeCard
                    key={`${swipeMode}-${currentCard.id}`}
                    currentName={currentCard}
                    nextName={nextCard}
                    surname={activeSurname}
                    programmaticSwipe={programmaticSwipe}
                    onSwipeComplete={handleSwipeComplete}
                  />

                  <div className="action-bar">
                    <button
                      id="swipe-pass-btn"
                      type="button"
                      className="action-btn action-btn--pass"
                      aria-label={`Hoppa över ${currentCard.name}`}
                      disabled={programmaticSwipe !== null}
                      onClick={() => setProgrammaticSwipe('pass')}
                    >
                      <X size={28} strokeWidth={2.4} />
                    </button>

                    <button
                      id="swipe-undo-btn"
                      type="button"
                      className="action-btn action-btn--undo"
                      aria-label="Ångra senaste swipe"
                      disabled={!lastSwipe || programmaticSwipe !== null}
                      onClick={handleUndoLast}
                      title="Ångra senaste"
                    >
                      <RotateCcw size={18} />
                    </button>

                    <button
                      id="swipe-like-btn"
                      type="button"
                      className="action-btn action-btn--like"
                      aria-label={`Gilla ${currentCard.name}`}
                      disabled={programmaticSwipe !== null}
                      onClick={() => setProgrammaticSwipe('like')}
                    >
                      <Heart size={30} fill="currentColor" />
                    </button>
                  </div>
                </>
              ) : isSecondChance ? (
                <div className="empty-card">
                  <div className="empty-icon">
                    <Sparkles size={28} />
                  </div>
                  <h2>
                    {secondChanceRemainingCount > 0
                      ? 'Inga fler i detta filter'
                      : `Alla ${partnerPossessive} gillade klara!`}
                  </h2>
                  <p>
                    {secondChanceRemainingCount > 0
                      ? `Det finns ${secondChanceRemainingCount} namn kvar bland ${partnerPossessive} gillade i andra kategorier.`
                      : partnerUnmatchedLikesCount > 0
                        ? `Du har nu kollat igenom alla namn som ${partnerLabel} gillade. Vill du titta på era matchningar eller gå igenom de ${partnerUnmatchedLikesCount} kvarvarande en gång till?`
                        : `Ni har matchat på vartenda namn som ${partnerLabel} gillade!`}
                  </p>
                  <div className="btn-row" style={{ width: '100%', flexDirection: 'column' }}>
                    {secondChanceRemainingCount > 0 && (
                      <button
                        type="button"
                        className="btn btn--heart btn--full"
                        onClick={() => {
                          setGenderFilter('alla');
                          setOriginFilter('alla');
                        }}
                      >
                        Visa alla {partnerPossessive} gillade ({secondChanceRemainingCount})
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--heart btn--full"
                      onClick={() => setActiveTab('matches')}
                    >
                      <Sparkles size={16} />
                      Se matchningar ({matches.length})
                    </button>
                    {secondChanceRemainingCount === 0 && partnerUnmatchedLikesCount > 0 && (
                      <button
                        id="restart-second-chance-btn"
                        type="button"
                        className="btn btn--secondary btn--full"
                        onClick={handleRestartSecondChance}
                      >
                        <RotateCcw size={15} />
                        Swipa igen på resterande ({partnerUnmatchedLikesCount})
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--ghost btn--full"
                      onClick={() => setSwipeMode('normal')}
                    >
                      Tillbaka till alla namn
                    </button>
                  </div>
                </div>
              ) : (
                <div className="empty-card">
                  <div className="empty-icon">
                    <CheckCircle2 size={28} />
                  </div>
                  <h2>
                    {totalSeenCount >= allNames.length
                      ? 'Alla namn klara!'
                      : 'Inga fler namn i detta filter'}
                  </h2>
                  <p>
                    {totalSeenCount >= allNames.length
                      ? partnerMember && partnerUnmatchedLikesCount > 0
                        ? `Ni har gått igenom hela listan! Testa Andra chansen för att swipa igen på bara de ${partnerUnmatchedLikesCount} namn ${partnerLabel} gillade.`
                        : 'Ni har gått igenom hela namnlistan. Kika in era matchningar eller lägg till egna namnförslag!'
                      : 'Byt filter ovan för att se fler namn — redan swipade namn visas aldrig igen.'}
                  </p>
                  <div className="btn-row" style={{ width: '100%', flexDirection: 'column' }}>
                    {partnerMember && partnerUnmatchedLikesCount > 0 && (
                      <button
                        id="empty-second-chance-btn"
                        type="button"
                        className="btn btn--heart btn--full"
                        onClick={handleStartSecondChance}
                      >
                        <Sparkles size={16} />
                        Andra chansen: {partnerPossessive} gillade ({partnerUnmatchedLikesCount})
                      </button>
                    )}
                    {(genderFilter !== 'alla' || originFilter !== 'alla') && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--full"
                        onClick={() => {
                          setGenderFilter('alla');
                          setOriginFilter('alla');
                        }}
                      >
                        Visa alla namn
                      </button>
                    )}
                    <button
                      type="button"
                      className={`btn ${
                        partnerMember && partnerUnmatchedLikesCount > 0
                          ? 'btn--secondary'
                          : 'btn--heart'
                      } btn--full`}
                      onClick={() => setActiveTab('matches')}
                    >
                      <Sparkles size={16} />
                      Se matchningar ({matches.length})
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'matches' && (
          <MatchesView
            matches={matches}
            favorites={roomData?.favorites ?? {}}
            surname={activeSurname}
            partnerName={partnerMember?.displayName}
            isConnectedToRoom={Boolean(roomCode && firebaseConfig)}
            partnerUnmatchedLikesCount={partnerUnmatchedLikesCount}
            secondChanceRemainingCount={secondChanceRemainingCount}
            onToggleFavorite={handleToggleFavorite}
            onOpenCoupleTab={() => setActiveTab('couple')}
            onStartSecondChance={handleStartSecondChance}
          />
        )}

        {activeTab === 'liked' && (
          <LikedView
            likedNames={likedNames}
            matchedIds={matchedIds}
            surname={activeSurname}
            onUnlike={handleUnlikeName}
            onOpenAddCustomName={() => setShowAddCustomModal(true)}
          />
        )}

        {activeTab === 'couple' && (
          <CoupleView
            firebaseConfig={firebaseConfig}
            isDefaultRepoConfig={Boolean(DEFAULT_FIREBASE_CONFIG)}
            syncStatus={syncStatus}
            syncError={syncError}
            roomCode={roomCode}
            roomData={roomData}
            currentUid={currentUid}
            displayName={displayName}
            surname={activeSurname}
            customNames={activeCustomRecords}
            mySeenCount={totalSeenCount}
            myLikedCount={likedNames.length}
            totalNamesCount={allNames.length}
            matchCount={matches.length}
            pendingInviteCode={pendingInviteCode}
            onDisplayNameChange={setDisplayName}
            onSaveSurname={handleSaveSurname}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onDismissInvite={() => setPendingInviteCode('')}
            onLeaveRoom={handleLeaveRoom}
            onReleasePartnerSlot={handleReleasePartnerSlot}
            onOpenSetupModal={() => setShowSetupModal(true)}
            onOpenAddCustomName={() => setShowAddCustomModal(true)}
            onRemoveCustomName={handleRemoveCustomName}
            onCopyInviteLink={handleCopyInviteLink}
            onShareInviteLink={handleShareInviteLink}
            onResetMySwipes={handleResetMySwipes}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Huvudnavigering">
        <button
          id="nav-swipe"
          type="button"
          className={`nav-item ${activeTab === 'swipe' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveTab('swipe')}
        >
          <Flame size={21} />
          <span>Swipa</span>
        </button>

        <button
          id="nav-matches"
          type="button"
          className={`nav-item ${activeTab === 'matches' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveTab('matches')}
        >
          <Heart size={21} fill={activeTab === 'matches' ? 'currentColor' : 'none'} />
          {matches.length > 0 && <span className="nav-badge">{matches.length}</span>}
          <span>Matchningar</span>
        </button>

        <button
          id="nav-liked"
          type="button"
          className={`nav-item ${activeTab === 'liked' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveTab('liked')}
        >
          <Bookmark size={21} />
          <span>Gillade</span>
        </button>

        <button
          id="nav-couple"
          type="button"
          className={`nav-item ${activeTab === 'couple' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveTab('couple')}
        >
          <Users size={21} />
          <span>Tillsammans</span>
        </button>
      </nav>

      {activeCelebration && (
        <MatchModal
          matchedName={activeCelebration}
          remainingCount={matchQueue.length - 1}
          surname={activeSurname}
          partnerName={partnerMember?.displayName}
          onContinue={() => setMatchQueue((prev) => prev.slice(1))}
          onViewMatches={() => {
            setMatchQueue([]);
            setActiveTab('matches');
          }}
        />
      )}

      {showAddCustomModal && (
        <AddCustomNameModal
          existingNames={allNames}
          isConnectedToRoom={Boolean(roomCode && firebaseConfig)}
          onAdd={handleAddCustomName}
          onClose={() => setShowAddCustomModal(false)}
        />
      )}

      {showSetupModal && (
        <FirebaseSetupModal
          currentConfig={firebaseConfig}
          onSave={handleSaveFirebaseConfig}
          onClear={!DEFAULT_FIREBASE_CONFIG ? handleClearFirebaseConfig : undefined}
          onClose={() => setShowSetupModal(false)}
        />
      )}
    </div>
  );
};

export default App;
