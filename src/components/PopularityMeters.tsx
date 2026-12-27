import React from 'react';
import type { BabyName, PopularityLevel } from '../types';
import {
  getNamePopularity,
  LAST_70Y_LABELS,
  RECENT_10Y_LABELS,
  RECENT_2Y_LABELS,
} from '../data/popularity';

const SEGMENTS: PopularityLevel[] = [1, 2, 3, 4, 5];

interface PopularityMetersProps {
  item: BabyName;
  compact?: boolean;
}

export const PopularityMeters: React.FC<PopularityMetersProps> = ({ item, compact = false }) => {
  const popularity = getNamePopularity(item);

  const rows: {
    label: string;
    ariaPeriod: string;
    level: PopularityLevel;
    text: string;
    toneClass: string;
  }[] = [
    {
      label: 'Senaste 2 år',
      ariaPeriod: 'Senaste 2 åren',
      level: popularity.recent2y,
      text: RECENT_2Y_LABELS[popularity.recent2y],
      toneClass: 'popularity-seg--recent2y',
    },
    {
      label: 'Senaste 10 år',
      ariaPeriod: 'Senaste 10 åren',
      level: popularity.recent10y,
      text: RECENT_10Y_LABELS[popularity.recent10y],
      toneClass: 'popularity-seg--recent10y',
    },
    {
      label: 'Senaste 70 år',
      ariaPeriod: 'Senaste 70 åren',
      level: popularity.last70y,
      text: LAST_70Y_LABELS[popularity.last70y],
      toneClass: 'popularity-seg--historic',
    },
  ];

  return (
    <div
      className={`popularity-strip ${compact ? 'popularity-strip--compact' : ''}`}
      aria-label="Vanlighet i Sverige"
    >
      {rows.map((row) => (
        <div key={row.label} className="popularity-row">
          <span className="popularity-label">{row.label}</span>
          <div
            className="popularity-bars"
            role="img"
            aria-label={`${row.ariaPeriod}: ${row.text} (${row.level} av 5)`}
          >
            {SEGMENTS.map((step) => (
              <span
                key={step}
                className={`popularity-seg ${step <= row.level ? row.toneClass : ''}`}
              />
            ))}
          </div>
          <span className="popularity-value">{row.text}</span>
        </div>
      ))}
    </div>
  );
};
