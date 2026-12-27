import React from 'react';
import { Heart, Sparkles } from 'lucide-react';
import type { BabyName } from '../types';
import { GENDER_LABELS, ORIGIN_LABELS } from '../data/names';

interface MatchModalProps {
  matchedName: BabyName;
  partnerName?: string;
  onContinue: () => void;
  onViewMatches: () => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  matchedName,
  partnerName,
  onContinue,
  onViewMatches,
}) => {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
      onClick={onContinue}
    >
      <div className="match-modal" onClick={(e) => e.stopPropagation()}>
        <div className="match-eyebrow">
          <Heart size={15} fill="currentColor" />
          <span>Det är en match!</span>
          <Sparkles size={15} />
        </div>
        <h2 id="match-modal-title" className="match-name">
          {matchedName.name}
        </h2>
        <p className="match-meaning">
          Både du och {partnerName || 'din sambo'} gillar{' '}
          <strong>{matchedName.name}</strong> — {matchedName.meaning.toLowerCase()}.
        </p>
        <div className="name-row-meta" style={{ justifyContent: 'center', marginBottom: 20 }}>
          <span className={`origin-badge origin-badge--${matchedName.origin}`}>
            {ORIGIN_LABELS[matchedName.origin]}
          </span>
          <span className="gender-label">{GENDER_LABELS[matchedName.gender]}</span>
        </div>
        <div className="match-actions">
          <button
            id="match-continue-btn"
            type="button"
            className="btn btn--heart btn--full"
            onClick={onContinue}
          >
            Fortsätt swipa
          </button>
          <button
            id="match-view-all-btn"
            type="button"
            className="btn btn--secondary btn--full"
            onClick={onViewMatches}
          >
            Se era matchningar
          </button>
        </div>
      </div>
    </div>
  );
};
