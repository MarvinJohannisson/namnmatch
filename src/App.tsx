import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { BABY_NAMES, BABY_NAME_BY_ID } from './data/names';
import {
  DEFAULT_FIREBASE_CONFIG,
  clearLocalFirebaseConfig,
  decodeConfigFromUrl,
  encodeConfigForUrl,
  loadActiveFirebaseConfig,
  saveLocalFirebaseConfig,
} from './firebaseConfig';
import {
  createCoupleRoom,
  formatFirebaseError,
  joinCoupleRoom,
  recordRoomSwipe,
  removeRoomSwipe,
  subscribeToRoom,
  toggleRoomFavorite,
  updateMemberDisplayName,
} from './services/firebaseSync';
import type {
  BabyName,
  FirebaseWebConfig,
  GenderFilter,
  OriginFilter,
  RoomData,
  SwipeDecision,
  SyncStatus,
} from './types';
import {
  buildUnseenDeck,
  computeMatches,
  normalizeRoomCode,
  shuffleNames,
} from './utils/deck';
import { SwipeCard } from './components/SwipeCard';
import { MatchModal } from './components/MatchModal';
import { FirebaseSetupModal } from './components/FirebaseSetupModal';
import { MatchesView } from './components/MatchesView';
import { LikedView } from './components/LikedView';
import { CoupleView } from './components/CoupleView';

type TabKey = 'swipe' | 'matches' | 'liked' | 'couple';

const SWIPES_STORAGE_KEY = 'namnmatch_swipes_v1';
const ROOM_STORAGE_KEY = 'namnmatch_room_code_v1';
const NAME_STORAGE_KEY = 'namnmatch_display_name_v1';
const SEED_STORAGE_KEY = 'namnmatch_deck_seed_v1';
const SEEN_MATCHES_KEY = 'namnmatch_seen_matches_v1';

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
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('alla');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('alla');

  const [deckSeed] = useState<string>(() => getOrCreateDeckSeed());
  const orderedNames = useMemo(() => shuffleNames(BABY_NAMES, deckSeed), [deckSeed]);

  const [localSwipes, setLocalSwipes] = useState<Record<string, SwipeDecision>>(() =>
    loadJsonStorage<Record<string, SwipeDecision>>(SWIPES_STORAGE_KEY, {}),
  );
  const [lastSwipe, setLastSwipe] = useState<{ nameId: string; decision: SwipeDecision } | null>(
    null,
  );
  const [programmaticSwipe, setProgrammaticSwipe] = useState<SwipeDecision | null>(null);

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
  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [pendingInviteCode, setPendingInviteCode] = useState<string>('');
  const [roomData, setRoomData] = useState<RoomData | null>(null);
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadActiveFirebaseConfig() ? 'ready_no_room' : 'unconfigured',
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showSetupModal, setShowSetupModal] = useState(false);
  const [celebratingMatch, setCelebratingMatch] = useState<BabyName | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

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

  // Persist local swipes & display name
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

  // Subscribe to Firestore couple room in real time when configured & joined
  useEffect(() => {
    if (!firebaseConfig) {
      setSyncStatus('unconfigured');
      setRoomData(null);
      return;
    }

    if (!roomCode) {
      setSyncStatus('ready_no_room');
      setRoomData(null);
      return;
    }

    setSyncStatus('connecting');
    setSyncError(null);

    const unsubscribe = subscribeToRoom(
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

        // Keep local swipes synchronized with server swipes for this user
        const remoteSwipes = data.members?.[uid]?.swipes;
        if (remoteSwipes) {
          setLocalSwipes((prev) => ({ ...prev, ...remoteSwipes }));
        }
      },
      (errMessage) => {
        setSyncStatus('error');
        setSyncError(errMessage);
      },
    );

    return unsubscribe;
  }, [firebaseConfig, roomCode]);

  // Compute active swipes, partner swipes, unseen deck, and mutual matches
  const mySwipes = useMemo<Record<string, SwipeDecision>>(() => {
    const remote = currentUid ? roomData?.members?.[currentUid]?.swipes : undefined;
    return remote ? { ...localSwipes, ...remote } : localSwipes;
  }, [localSwipes, roomData, currentUid]);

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

  const matches = useMemo(
    () => computeMatches(BABY_NAMES, mySwipes, partnerSwipes),
    [mySwipes, partnerSwipes],
  );

  const matchedIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches]);

  const likedNames = useMemo(
    () => BABY_NAMES.filter((item) => mySwipes[item.id] === 'like'),
    [mySwipes],
  );

  // Detect brand-new mutual matches in real time and celebrate them once
  useEffect(() => {
    if (!roomCode || matches.length === 0) return;
    const seenKey = `${SEEN_MATCHES_KEY}_${roomCode}`;
    const seenIds = new Set<string>(loadJsonStorage<string[]>(seenKey, []));
    const newlyMatched = matches.find((m) => !seenIds.has(m.id));
    if (newlyMatched) {
      matches.forEach((m) => seenIds.add(m.id));
      try {
        localStorage.setItem(seenKey, JSON.stringify(Array.from(seenIds)));
      } catch {
        // Ignore
      }
      setCelebratingMatch(newlyMatched);
    }
  }, [matches, roomCode]);

  const handleSwipeComplete = useCallback(
    (name: BabyName, decision: SwipeDecision) => {
      setProgrammaticSwipe(null);
      setLastSwipe({ nameId: name.id, decision });

      setLocalSwipes((prev) => ({
        ...prev,
        [name.id]: decision,
      }));

      if (firebaseConfig && roomCode) {
        recordRoomSwipe(firebaseConfig, roomCode, name.id, decision).catch((err) => {
          setSyncError(formatFirebaseError(err));
        });
      }
    },
    [firebaseConfig, roomCode],
  );

  const handleUndoLast = useCallback(() => {
    if (!lastSwipe) return;
    const { nameId } = lastSwipe;
    setLastSwipe(null);

    setLocalSwipes((prev) => {
      const next = { ...prev };
      delete next[nameId];
      return next;
    });

    if (firebaseConfig && roomCode) {
      removeRoomSwipe(firebaseConfig, roomCode, nameId).catch((err) => {
        setSyncError(formatFirebaseError(err));
      });
    }

    const undoneName = BABY_NAME_BY_ID[nameId]?.name;
    if (undoneName) {
      showToast(`Ångrade ${undoneName}`);
    }
  }, [lastSwipe, firebaseConfig, roomCode, showToast]);

  // Keyboard shortcuts for desktop swiping
  useEffect(() => {
    if (activeTab !== 'swipe' || showSetupModal || celebratingMatch || unseenDeck.length === 0) {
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
  }, [activeTab, showSetupModal, celebratingMatch, unseenDeck.length]);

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
        localSwipes,
      );
      setCurrentUid(uid);
      setRoomCode(createdCode);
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
        localSwipes,
      );
      setCurrentUid(uid);
      setRoomCode(joinedCode);
      setPendingInviteCode('');
      localStorage.setItem(ROOM_STORAGE_KEY, joinedCode);
      showToast(`Ansluten till ${joinedCode}!`);
    } catch (err) {
      setSyncError(formatFirebaseError(err));
    }
  };

  const handleLeaveRoom = () => {
    setRoomCode(null);
    setRoomData(null);
    localStorage.removeItem(ROOM_STORAGE_KEY);
    showToast('Lämnade parrummet');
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

  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value);
    if (firebaseConfig && roomCode && value.trim()) {
      updateMemberDisplayName(firebaseConfig, roomCode, value).catch(() => {
        // Ignore transient name update errors
      });
    }
  };

  const handleResetLocalProgress = () => {
    setLocalSwipes({});
    setLastSwipe(null);
    localStorage.removeItem(SWIPES_STORAGE_KEY);
    showToast('Lokal historik rensad');
  };

  const totalSeenCount = Object.keys(mySwipes).length;
  const currentCard = unseenDeck[0];
  const nextCard = unseenDeck[1];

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

      <main className="app-main">
        {activeTab === 'swipe' && (
          <>
            <div className="filter-bar">
              <div className="filter-row" role="group" aria-label="Filtrera på kön">
                {(
                  [
                    ['alla', 'Alla'],
                    ['flicka', 'Flicknamn'],
                    ['pojke', 'Pojknamn'],
                    ['unisex', 'Könsneutrala'],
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

              <div className="filter-row" role="group" aria-label="Filtrera på ursprung">
                {(
                  [
                    ['alla', 'Alla'],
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

              <div className="deck-meta-row">
                <span>
                  {unseenDeck.length} kvar i filtret
                </span>
                <span>
                  {totalSeenCount} av {BABY_NAMES.length} sedda
                </span>
              </div>
            </div>

            <div className="swipe-stage">
              {currentCard ? (
                <>
                  <SwipeCard
                    key={currentCard.id}
                    currentName={currentCard}
                    nextName={nextCard}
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
              ) : (
                <div className="empty-card">
                  <div className="empty-icon">
                    <CheckCircle2 size={28} />
                  </div>
                  <h2>
                    {totalSeenCount >= BABY_NAMES.length
                      ? 'Alla namn klara!'
                      : 'Inga fler namn i detta filter'}
                  </h2>
                  <p>
                    {totalSeenCount >= BABY_NAMES.length
                      ? 'Ni har gått igenom hela namnlistan. Kika in era matchningar för att välja er favorit!'
                      : 'Byt filter ovan för att se fler namn — redan swipade namn visas aldrig igen.'}
                  </p>
                  <div className="btn-row" style={{ width: '100%' }}>
                    {(genderFilter !== 'alla' || originFilter !== 'alla') && (
                      <button
                        type="button"
                        className="btn btn--secondary"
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
                      className="btn btn--heart"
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
            partnerName={partnerMember?.displayName}
            isConnectedToRoom={Boolean(roomCode && firebaseConfig)}
            onToggleFavorite={handleToggleFavorite}
            onOpenCoupleTab={() => setActiveTab('couple')}
          />
        )}

        {activeTab === 'liked' && (
          <LikedView likedNames={likedNames} matchedIds={matchedIds} />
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
            mySeenCount={totalSeenCount}
            myLikedCount={likedNames.length}
            totalNamesCount={BABY_NAMES.length}
            matchCount={matches.length}
            initialJoinCode={pendingInviteCode}
            onDisplayNameChange={handleDisplayNameChange}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onLeaveRoom={handleLeaveRoom}
            onOpenSetupModal={() => setShowSetupModal(true)}
            onCopyInviteLink={handleCopyInviteLink}
            onShareInviteLink={handleShareInviteLink}
            onResetLocalProgress={handleResetLocalProgress}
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

      {celebratingMatch && (
        <MatchModal
          matchedName={celebratingMatch}
          partnerName={partnerMember?.displayName}
          onContinue={() => setCelebratingMatch(null)}
          onViewMatches={() => {
            setCelebratingMatch(null);
            setActiveTab('matches');
          }}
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
