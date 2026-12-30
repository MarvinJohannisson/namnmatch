import React, { useMemo, useState } from 'react';
import { Heart, Plus, X } from 'lucide-react';
import type { BabyName, GenderFilter } from '../types';
import { GENDER_LABELS, ORIGIN_LABELS } from '../data/names';
import { PopularityMeters } from './PopularityMeters';

interface LikedViewProps {
  likedNames: BabyName[];
  matchedIds: Set<string>;
  surname?: string;
  onUnlike: (name: BabyName) => void;
  onOpenAddCustomName: () => void;
}

export const LikedView: React.FC<LikedViewProps> = ({
  likedNames,
  matchedIds,
  surname,
  onUnlike,
  onOpenAddCustomName,
}) => {
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('alla');
  const cleanSurname = surname?.trim() || '';

  const filtered = useMemo(() => {
    const list =
      genderFilter === 'alla'
        ? likedNames
        : likedNames.filter((item) => item.gender === genderFilter);
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  }, [likedNames, genderFilter]);

  return (
    <section aria-label="Dina gillade namn">
      <div className="view-header view-header--split">
        <div>
          <h2 className="view-title">Dina gillade</h2>
          <p className="view-subtitle">
            {likedNames.length} {likedNames.length === 1 ? 'gillat namn' : 'gillade namn'} hittills.
          </p>
        </div>
        <button
          id="liked-add-custom-btn"
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={onOpenAddCustomName}
        >
          <Plus size={15} />
          Eget namn
        </button>
      </div>

      {likedNames.length === 0 ? (
        <div className="empty-card">
          <div className="empty-icon">
            <Heart size={26} />
          </div>
          <h2>Inga gillade namn ännu</h2>
          <p>
            Swipa höger (eller tryck på hjärtat) på namn du tycker om så samlas din lista här.
          </p>
        </div>
      ) : (
        <>
          <div className="filter-row" style={{ marginBottom: 14 }}>
            {(
              [
                ['alla', `Alla (${likedNames.length})`],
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

          {filtered.length === 0 ? (
            <div className="inline-empty">
              <p>Du har inte gillat några namn i den här kategorin än.</p>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setGenderFilter('alla')}
              >
                Visa alla ({likedNames.length})
              </button>
            </div>
          ) : (
            <div className="name-list">
              {filtered.map((item) => {
                const isMatch = matchedIds.has(item.id);
                return (
                  <article
                    key={item.id}
                    className={`name-row name-row--with-meters ${isMatch ? 'name-row--match' : ''}`}
                  >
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
                          {isMatch && <span className="partner-badge">Match!</span>}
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
                        </div>
                      </div>
                      <button
                        type="button"
                        className="unlike-btn"
                        aria-label={`Ta bort ${item.name} från gillade`}
                        title="Ta bort från gillade"
                        onClick={() => onUnlike(item)}
                      >
                        <X size={16} />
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
