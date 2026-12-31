import React, { useMemo, useState } from 'react';
import { Calendar, Heart, Sparkles, Star, Users } from 'lucide-react';
import type { BabyName, GenderFilter } from '../types';
import { GENDER_LABELS, ORIGIN_LABELS } from '../data/names';
import { PopularityMeters } from './PopularityMeters';

interface MatchesViewProps {
  matches: BabyName[];
  favorites: Record<string, boolean>;
  surname?: string;
  partnerName?: string;
  isConnectedToRoom: boolean;
  partnerUnmatchedLikesCount: number;
  secondChanceRemainingCount: number;
  onToggleFavorite: (nameId: string) => void;
  onOpenCoupleTab: () => void;
  onStartSecondChance: () => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  favorites,
  surname,
  partnerName,
  isConnectedToRoom,
  partnerUnmatchedLikesCount,
  secondChanceRemainingCount,
  onToggleFavorite,
  onOpenCoupleTab,
  onStartSecondChance,
}) => {
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('alla');
  const cleanSurname = surname?.trim() || '';
  const partnerLabel = partnerName || 'din sambo';
  const partnerPossessive = /[sxzSXZ]$/.test(partnerLabel) ? partnerLabel : `${partnerLabel}s`;

  const sortedMatches = useMemo(() => {
    const filtered =
      genderFilter === 'alla'
        ? matches
        : matches.filter((item) => item.gender === genderFilter);
    return [...filtered].sort((a, b) => {
      const aFav = favorites[a.id] ? 1 : 0;
      const bFav = favorites[b.id] ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      return a.name.localeCompare(b.name, 'sv');
    });
  }, [matches, favorites, genderFilter]);

  const secondChanceCard =
    isConnectedToRoom && partnerUnmatchedLikesCount > 0 ? (
      <div className="second-chance-card">
        <div className="second-chance-card-copy">
          <div className="second-chance-eyebrow">
            <Sparkles size={13} />
            Andra chansen
          </div>
          <p className="second-chance-text">
            Vill ni hitta fler matchningar? Swipa igen på bara de{' '}
            <strong>{partnerUnmatchedLikesCount} namn</strong> som {partnerLabel} swipade ja på.
          </p>
        </div>
        <button
          id="matches-second-chance-btn"
          type="button"
          className="btn btn--heart btn--sm btn--full"
          onClick={onStartSecondChance}
        >
          <Sparkles size={15} />
          {secondChanceRemainingCount > 0 && secondChanceRemainingCount < partnerUnmatchedLikesCount
            ? `Fortsätt Andra chansen (${secondChanceRemainingCount} kvar)`
            : `Swipa på ${partnerPossessive} gillade (${partnerUnmatchedLikesCount})`}
        </button>
      </div>
    ) : null;

  return (
    <section aria-label="Era matchningar">
      <div className="view-header">
        <h2 className="view-title">Era matchningar</h2>
        <p className="view-subtitle">
          {isConnectedToRoom
            ? `Namn som både du och ${partnerLabel} har gillat.`
            : 'Koppla ihop era telefoner i ett parrum så dyker era gemensamma namn upp här i realtid.'}
        </p>
      </div>

      {!isConnectedToRoom ? (
        <div className="empty-card">
          <div className="empty-icon" style={{ background: 'var(--accent-heart-soft)', color: 'var(--accent-heart)' }}>
            <Users size={26} />
          </div>
          <h2>Koppla ihop era telefoner</h2>
          <p>
            Starta ett parrum och skicka länken till din sambo så matchas era gillade namn automatiskt.
          </p>
          <button
            id="matches-connect-btn"
            type="button"
            className="btn btn--heart"
            onClick={onOpenCoupleTab}
          >
            Skapa eller gå med i parrum
          </button>
        </div>
      ) : matches.length === 0 ? (
        <>
          {secondChanceCard}
          <div className="empty-card">
            <div className="empty-icon" style={{ background: 'var(--accent-heart-soft)', color: 'var(--accent-heart)' }}>
              <Heart size={26} />
            </div>
            <h2>Inga matchningar än</h2>
            <p>
              Fortsätt swipa på varsin telefon! Så fort ni båda gillar samma namn plingar det till här.
            </p>
          </div>
        </>
      ) : (
        <>
          {secondChanceCard}
          <div className="filter-row" style={{ marginBottom: 14 }}>
            {(
              [
                ['alla', `Alla (${matches.length})`],
                ['flicka', 'Flicknamn'],
                ['pojke', 'Pojknamn'],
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

          {sortedMatches.length === 0 ? (
            <div className="inline-empty">
              <p>Inga matchningar i den här kategorin än.</p>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setGenderFilter('alla')}
              >
                Visa alla ({matches.length})
              </button>
            </div>
          ) : (
            <div className="name-list">
              {sortedMatches.map((item) => {
                const isFav = Boolean(favorites[item.id]);
                return (
                  <article key={item.id} className="name-row name-row--match name-row--with-meters">
                    <div className="name-row-match-top">
                      <div className="name-row-info">
                        <div className="name-row-top">
                          <span className="name-row-title">
                            {item.name}
                            {cleanSurname && (
                              <span className="name-row-surname"> {cleanSurname}</span>
                            )}
                          </span>
                          <span className={`origin-badge origin-badge--${item.origin}`}>
                            {ORIGIN_LABELS[item.origin]}
                          </span>
                        </div>
                        <p className="name-row-meaning">{item.meaning}</p>
                        <div className="name-row-meta">
                          <span>{GENDER_LABELS[item.gender]}</span>
                          <span>·</span>
                          <span>{item.vibe}</span>
                          {item.variants && item.variants.length > 0 && (
                            <>
                              <span>·</span>
                              <span>Alt: {item.variants.join(', ')}</span>
                            </>
                          )}
                          {item.namnsdag && (
                            <>
                              <span>·</span>
                              <span className="card-detail-item">
                                <Calendar size={12} /> {item.namnsdag}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`star-btn ${isFav ? 'star-btn--active' : ''}`}
                        aria-label={isFav ? `Ta bort stjärna för ${item.name}` : `Stjärnmarkera ${item.name}`}
                        onClick={() => onToggleFavorite(item.id)}
                      >
                        <Star size={18} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <PopularityMeters item={item} compact />
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
};
