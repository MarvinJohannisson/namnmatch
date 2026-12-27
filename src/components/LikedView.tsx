import React, { useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import type { BabyName, GenderFilter } from '../types';
import { GENDER_LABELS, ORIGIN_LABELS } from '../data/names';

interface LikedViewProps {
  likedNames: BabyName[];
  matchedIds: Set<string>;
}

export const LikedView: React.FC<LikedViewProps> = ({ likedNames, matchedIds }) => {
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('alla');

  const filtered = useMemo(() => {
    const list =
      genderFilter === 'alla'
        ? likedNames
        : likedNames.filter((item) => item.gender === genderFilter);
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  }, [likedNames, genderFilter]);

  return (
    <section aria-label="Dina gillade namn">
      <div className="view-header">
        <h2 className="view-title">Dina gillade namn</h2>
        <p className="view-subtitle">
          Du har gillat {likedNames.length} {likedNames.length === 1 ? 'namn' : 'namn'} hittills.
        </p>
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

          <div className="name-list">
            {filtered.map((item) => {
              const isMatch = matchedIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className={`name-row ${isMatch ? 'name-row--match' : ''}`}
                >
                  <div className="name-row-info">
                    <div className="name-row-top">
                      <span className="name-row-title">{item.name}</span>
                      <span className={`origin-badge origin-badge--${item.origin}`}>
                        {ORIGIN_LABELS[item.origin]}
                      </span>
                      {isMatch && (
                        <span className="partner-badge">Match!</span>
                      )}
                    </div>
                    <p className="name-row-meaning">{item.meaning}</p>
                    <div className="name-row-meta">
                      <span>{GENDER_LABELS[item.gender]}</span>
                      <span>·</span>
                      <span>{item.vibe}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
