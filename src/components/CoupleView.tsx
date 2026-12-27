import React, { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  LogOut,
  Plus,
  RotateCcw,
  Settings2,
  Share2,
  Users,
} from 'lucide-react';
import type { FirebaseWebConfig, RoomData, SyncStatus } from '../types';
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
  mySeenCount: number;
  myLikedCount: number;
  totalNamesCount: number;
  matchCount: number;
  initialJoinCode: string;
  onDisplayNameChange: (name: string) => void;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onLeaveRoom: () => void;
  onOpenSetupModal: () => void;
  onCopyInviteLink: () => Promise<void>;
  onShareInviteLink: () => Promise<void>;
  onResetLocalProgress: () => void;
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
  mySeenCount,
  myLikedCount,
  totalNamesCount,
  matchCount,
  initialJoinCode,
  onDisplayNameChange,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onOpenSetupModal,
  onCopyInviteLink,
  onShareInviteLink,
  onResetLocalProgress,
}) => {
  const [joinInput, setJoinInput] = useState(initialJoinCode);
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const members = Object.values(roomData?.members ?? {});
  const partner = members.find((m) => m.uid !== currentUid);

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
    const clean = normalizeRoomCode(joinInput);
    if (!clean) return;
    setBusy(true);
    try {
      await onJoinRoom(clean);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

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
            För att era två telefoner ska synka automatiskt i realtid kopplar du appen till ett
            gratis Firebase Spark-projekt (inget betalkort krävs). Dina swipes sparas redan lokalt
            och följer med automatiskt när ni kopplar ihop er.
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
            <div className="field-group">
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
              type="button"
              className="btn btn--ghost btn--full btn--sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={14} />
              Nollställ mina swipes lokalt
            </button>
          ) : (
            <div className="alert-banner alert-banner--info" style={{ marginBottom: 0 }}>
              <div style={{ marginBottom: 8 }}>
                Vill du verkligen rensa din lokala swipe-historik och börja om från början?
              </div>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn--heart btn--sm"
                  onClick={() => {
                    onResetLocalProgress();
                    setConfirmReset(false);
                  }}
                >
                  Ja, börja om
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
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
