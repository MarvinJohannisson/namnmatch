import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  LogOut,
  Plus,
  RotateCcw,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { CustomNameRecord, FirebaseWebConfig, RoomData, SyncStatus } from '../types';
import { GENDER_LABELS } from '../data/names';
import { normalizeRoomCode } from '../utils/deck';

interface CoupleViewProps {
  firebaseConfig: FirebaseWebConfig | null;
  isDefaultRepoConfig: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  roomCode: string | null;
  roomData: RoomData | null;
  currentUid: string | null;
  displayName: string;
  surname: string;
  customNames: CustomNameRecord[];
  mySeenCount: number;
  myLikedCount: number;
  totalNamesCount: number;
  matchCount: number;
  pendingInviteCode: string;
  onDisplayNameChange: (name: string) => void;
  onSaveSurname: (surname: string) => Promise<void>;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onDismissInvite: () => void;
  onLeaveRoom: () => void;
  onReleasePartnerSlot: () => Promise<void>;
  onOpenSetupModal: () => void;
  onOpenAddCustomName: () => void;
  onRemoveCustomName: (nameId: string) => Promise<void>;
  onCopyInviteLink: () => Promise<void>;
  onShareInviteLink: () => Promise<void>;
  onResetMySwipes: () => Promise<void>;
}

export const CoupleView: React.FC<CoupleViewProps> = ({
  firebaseConfig,
  isDefaultRepoConfig,
  syncStatus,
  syncError,
  roomCode,
  roomData,
  currentUid,
  displayName,
  surname,
  customNames,
  mySeenCount,
  myLikedCount,
  totalNamesCount,
  matchCount,
  pendingInviteCode,
  onDisplayNameChange,
  onSaveSurname,
  onCreateRoom,
  onJoinRoom,
  onDismissInvite,
  onLeaveRoom,
  onReleasePartnerSlot,
  onOpenSetupModal,
  onOpenAddCustomName,
  onRemoveCustomName,
  onCopyInviteLink,
  onShareInviteLink,
  onResetMySwipes,
}) => {
  const [joinInput, setJoinInput] = useState(pendingInviteCode);
  const [surnameInput, setSurnameInput] = useState(surname);
  const [busy, setBusy] = useState(false);
  const [savingSurname, setSavingSurname] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [releasing, setReleasing] = useState(false);

  // Sync join input whenever a new invite link arrives
  useEffect(() => {
    if (pendingInviteCode) {
      setJoinInput(pendingInviteCode);
    }
  }, [pendingInviteCode]);

  // Keep surname input synced with remote updates
  useEffect(() => {
    setSurnameInput(surname);
  }, [surname]);

  const members = Object.values(roomData?.members ?? {});
  const partner = members.find((m) => m.uid !== currentUid);
  const showFocusedInvite = Boolean(
    firebaseConfig && pendingInviteCode && pendingInviteCode !== roomCode,
  );

  const handleCreate = async () => {
    setBusy(true);
    try {
      await onCreateRoom();
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeRoomCode(showFocusedInvite ? pendingInviteCode : joinInput);
    if (!clean) return;
    setBusy(true);
    try {
      await onJoinRoom(clean);
    } finally {
      setBusy(false);
    }
  };

  const handleSurnameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSurname(true);
    try {
      await onSaveSurname(surnameInput);
    } finally {
      setSavingSurname(false);
    }
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetMySwipes();
      setConfirmReset(false);
    } finally {
      setResetting(false);
    }
  };

  const surnameDirty = surnameInput.trim() !== surname.trim();

  return (
    <section aria-label="Par och synkning">
      <div className="view-header">
        <h2 className="view-title">Tillsammans</h2>
        <p className="view-subtitle">
          Swipa på varsin telefon — varje namn visas bara en gång och matchningar dyker upp direkt.
        </p>
      </div>

      <div className="stats-strip">
        <div className="stat-tile">
          <div className="stat-value">
            {mySeenCount}/{totalNamesCount}
          </div>
          <div className="stat-label">Sedda namn</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{myLikedCount}</div>
          <div className="stat-label">Gillade av dig</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{matchCount}</div>
          <div className="stat-label">Matchningar</div>
        </div>
      </div>

      {syncError && <div className="alert-banner alert-banner--error">{syncError}</div>}

      {!firebaseConfig ? (
        <div className="section-card">
          <h3>Aktivera gratis realtidssynk</h3>
          <p>
            Koppla appen till ett gratis Firebase Spark-projekt så synkas era swipes och matchningar
            automatiskt mellan era telefoner.
          </p>
          <button
            id="open-firebase-setup-btn"
            type="button"
            className="btn btn--heart btn--full"
            onClick={onOpenSetupModal}
          >
            <Settings2 size={16} />
            Koppla Firebase Spark (2 min)
          </button>
        </div>
      ) : showFocusedInvite ? (
        <div className="section-card section-card--invite">
          <div className="invite-eyebrow">Inbjudan till parrum</div>
          <h3>Gå med i {pendingInviteCode}</h3>
          <p>
            Skriv ditt namn nedan så kopplas din telefon direkt ihop med din sambos parrum.
          </p>

          <form onSubmit={handleJoin}>
            <div className="field-group">
              <label htmlFor="invite-display-name-input" className="field-label">
                Ditt namn
              </label>
              <input
                id="invite-display-name-input"
                type="text"
                className="text-input"
                placeholder="T.ex. Emma"
                maxLength={24}
                autoFocus
                value={displayName}
                onChange={(e) => onDisplayNameChange(e.target.value)}
              />
            </div>

            <button
              id="invite-join-btn"
              type="submit"
              className="btn btn--heart btn--full"
              disabled={busy}
              style={{ marginBottom: 8 }}
            >
              <Users size={16} />
              {busy ? 'Ansluter…' : `Gå med i ${pendingInviteCode}`}
            </button>

            <button
              type="button"
              className="btn btn--ghost btn--full btn--sm"
              onClick={onDismissInvite}
            >
              Avbryt inbjudan
            </button>
          </form>
        </div>
      ) : roomCode ? (
        <div className="section-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>Ert parrum</h3>
            <span className="partner-badge">
              {syncStatus === 'connected' ? 'Synkad live' : 'Ansluter…'}
            </span>
          </div>
          <p>Skicka inbjudningslänken till din sambo så öppnas samma parrum direkt på deras mobil.</p>

          <div className="room-code-box">
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                RUMSKOD
              </div>
              <div className="room-code-value">{roomCode}</div>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleCopyCode}
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              {copiedCode ? 'Kopierad' : 'Kopiera kod'}
            </button>
          </div>

          <div className="partner-status-list">
            <div className="partner-status-row">
              <span>
                <strong>{displayName || 'Du'}</strong> (denna telefon)
              </span>
              <span className="partner-badge">{mySeenCount} swipade</span>
            </div>
            <div className="partner-status-row">
              <span>
                <strong>{partner ? partner.displayName : 'Din sambo'}</strong>
              </span>
              {partner ? (
                <span className="partner-badge">
                  {Object.keys(partner.swipes ?? {}).length} swipade
                </span>
              ) : (
                <span className="partner-badge partner-badge--waiting">Väntar på anslutning</span>
              )}
            </div>
          </div>

          <div className="btn-row" style={{ marginBottom: 10 }}>
            <button
              id="share-invite-btn"
              type="button"
              className="btn btn--heart"
              onClick={onShareInviteLink}
            >
              <Share2 size={16} />
              Dela länk
            </button>
            <button
              id="copy-invite-btn"
              type="button"
              className="btn btn--secondary"
              onClick={onCopyInviteLink}
            >
              <Link2 size={16} />
              Kopiera länk
            </button>
          </div>

          {partner && (
            <div style={{ marginBottom: 10 }}>
              {!confirmRelease ? (
                <button
                  id="release-partner-slot-btn"
                  type="button"
                  className="btn btn--secondary btn--full btn--sm"
                  onClick={() => setConfirmRelease(true)}
                >
                  <Users size={14} />
                  Frigör plats för ny enhet (t.ex. iPhone-hemskärm)
                </button>
              ) : (
                <div className="alert-banner alert-banner--info" style={{ marginBottom: 0 }}>
                  <div style={{ marginBottom: 8 }}>
                    Detta kopplar bort den gamla enheten för <strong>{partner.displayName}</strong>{' '}
                    så att din sambo kan gå med i <strong>{roomCode}</strong> från sin hemskärmsapp
                    eller nya webbläsare. Dina egna swipes sparas.
                  </div>
                  <div className="btn-row">
                    <button
                      id="confirm-release-partner-btn"
                      type="button"
                      className="btn btn--heart btn--sm"
                      disabled={releasing}
                      onClick={async () => {
                        setReleasing(true);
                        try {
                          await onReleasePartnerSlot();
                          setConfirmRelease(false);
                        } finally {
                          setReleasing(false);
                        }
                      }}
                    >
                      {releasing ? 'Frigör…' : 'Ja, frigör plats'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      disabled={releasing}
                      onClick={() => setConfirmRelease(false)}
                    >
                      Avbryt
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="btn btn--ghost btn--full btn--sm"
            onClick={onLeaveRoom}
          >
            <LogOut size={14} />
            Lämna parrum på denna telefon
          </button>
        </div>
      ) : (
        <div className="section-card">
          <h3>Skapa eller gå med i parrum</h3>
          <p>
            Välj vad du vill kallas och skapa ett nytt parrum — eller skriv in koden du fått av din
            sambo.
          </p>

          <div className="field-group">
            <label htmlFor="display-name-input" className="field-label">
              Ditt namn
            </label>
            <input
              id="display-name-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Marvin"
              maxLength={24}
              value={displayName}
              onChange={(e) => onDisplayNameChange(e.target.value)}
            />
          </div>

          <button
            id="create-room-btn"
            type="button"
            className="btn btn--heart btn--full"
            disabled={busy}
            onClick={handleCreate}
            style={{ marginBottom: 14 }}
          >
            <Plus size={16} />
            {busy ? 'Skapar parrum…' : 'Skapa nytt parrum'}
          </button>

          <form onSubmit={handleJoin}>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label htmlFor="join-room-code-input" className="field-label">
                Har din sambo redan skapat ett rum?
              </label>
              <div className="btn-row">
                <input
                  id="join-room-code-input"
                  type="text"
                  className="text-input"
                  placeholder="T.ex. SOL-482"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  style={{ flex: 1.5 }}
                />
                <button
                  id="join-room-btn"
                  type="submit"
                  className="btn btn--primary"
                  disabled={busy || !normalizeRoomCode(joinInput)}
                >
                  <Users size={15} />
                  Gå med
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Feature 1: Surname preview */}
      <div className="section-card">
        <h3>Efternamn på korten</h3>
        <p>
          Skriv in ert framtida efternamn så förhandsvisas hela namnet direkt på varje swipe-kort och
          i matchningslistan.
        </p>
        <form onSubmit={handleSurnameSubmit}>
          <div className="btn-row">
            <input
              id="surname-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Johannisson"
              maxLength={40}
              value={surnameInput}
              onChange={(e) => setSurnameInput(e.target.value)}
              style={{ flex: 1.6 }}
            />
            <button
              id="save-surname-btn"
              type="submit"
              className="btn btn--primary"
              disabled={savingSurname || !surnameDirty}
            >
              {savingSurname ? 'Sparar…' : 'Spara'}
            </button>
          </div>
        </form>
      </div>

      {/* Feature 2: Custom name suggestions (only your own are shown so partner never sees which names you added) */}
      {(() => {
        const myCustomNames = customNames.filter(
          (item) => !roomCode || !currentUid || item.addedBy === currentUid,
        );
        return (
          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>Dina egna namnförslag</h3>
              <button
                id="couple-add-custom-btn"
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onOpenAddCustomName}
              >
                <Plus size={14} />
                Lägg till
              </button>
            </div>
            <p>
              Saknar ni ett släktnamn eller favoritnamn? Lägg till det med all kortinfo så smälter det
              in som ett vanligt namn utan att din sambo ser att det är ett eget förslag.
            </p>

            {myCustomNames.length > 0 ? (
              <div className="custom-name-list">
                {myCustomNames.map((item) => (
                  <div key={item.id} className="partner-status-row">
                    <div style={{ minWidth: 0 }}>
                      <strong>{item.name}</strong>{' '}
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.76rem' }}>
                        · {GENDER_LABELS[item.gender]}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="unlike-btn"
                      aria-label={`Ta bort eget namn ${item.name}`}
                      onClick={() => onRemoveCustomName(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} />
                Du har inte lagt till några egna namn ännu.
              </div>
            )}
          </div>
        );
      })()}

      <div className="section-card">
        <h3>Inställningar</h3>
        <div className="btn-row" style={{ flexDirection: 'column' }}>
          {!isDefaultRepoConfig && firebaseConfig && (
            <button
              type="button"
              className="btn btn--secondary btn--full btn--sm"
              onClick={onOpenSetupModal}
            >
              <Settings2 size={14} />
              Ändra Firebase-konfiguration ({firebaseConfig.projectId})
            </button>
          )}
          {!confirmReset ? (
            <button
              id="reset-swipes-btn"
              type="button"
              className="btn btn--ghost btn--full btn--sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={14} />
              Nollställ mina swipes
            </button>
          ) : (
            <div className="alert-banner alert-banner--info" style={{ marginBottom: 0 }}>
              <div style={{ marginBottom: 8 }}>
                {roomCode
                  ? 'Vill du verkligen nollställa alla dina egna swipes (även i ert parrum) och börja om? Din sambos swipes påverkas inte.'
                  : 'Vill du verkligen rensa din swipe-historik och börja om från början?'}
              </div>
              <div className="btn-row">
                <button
                  id="confirm-reset-swipes-btn"
                  type="button"
                  className="btn btn--heart btn--sm"
                  disabled={resetting}
                  onClick={handleConfirmReset}
                >
                  {resetting ? 'Nollställer…' : 'Ja, börja om'}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={resetting}
                  onClick={() => setConfirmReset(false)}
                >
                  Avbryt
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
