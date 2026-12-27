import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import type { BabyName, SwipeDecision } from '../types';
import { GENDER_LABELS, ORIGIN_LABELS } from '../data/names';
import {
  getNamePopularity,
  LAST_70Y_LABELS,
  RECENT_10Y_LABELS,
  type PopularityLevel,
} from '../data/popularity';

interface SwipeCardProps {
  currentName: BabyName;
  nextName?: BabyName;
  surname?: string;
  programmaticSwipe: SwipeDecision | null;
  onSwipeComplete: (name: BabyName, decision: SwipeDecision) => void;
}

const SWIPE_THRESHOLD = 95;
const FLICK_VELOCITY_THRESHOLD = 0.45; // px per ms
const FLICK_MIN_DISTANCE = 34;

const SEGMENTS: PopularityLevel[] = [1, 2, 3, 4, 5];

const PopularityMeters: React.FC<{ item: BabyName }> = ({ item }) => {
  const popularity = getNamePopularity(item);
  if (!popularity) return null;

  return (
    <div className="popularity-strip" aria-label="Vanlighet i Sverige">
      <div className="popularity-meter">
        <div className="popularity-head">
          <span className="popularity-label">Senaste 10 åren</span>
          <span className="popularity-value">{RECENT_10Y_LABELS[popularity.recent10y]}</span>
        </div>
        <div
          className="popularity-bars"
          role="img"
          aria-label={`Senaste 10 åren: ${RECENT_10Y_LABELS[popularity.recent10y]} (${popularity.recent10y} av 5)`}
        >
          {SEGMENTS.map((step) => (
            <span
              key={step}
              className={`popularity-seg ${
                step <= popularity.recent10y ? 'popularity-seg--recent' : ''
              }`}
            />
          ))}
        </div>
      </div>

      <div className="popularity-meter">
        <div className="popularity-head">
          <span className="popularity-label">Senaste 70 åren</span>
          <span className="popularity-value">{LAST_70Y_LABELS[popularity.last70y]}</span>
        </div>
        <div
          className="popularity-bars"
          role="img"
          aria-label={`Senaste 70 åren: ${LAST_70Y_LABELS[popularity.last70y]} (${popularity.last70y} av 5)`}
        >
          {SEGMENTS.map((step) => (
            <span
              key={step}
              className={`popularity-seg ${
                step <= popularity.last70y ? 'popularity-seg--historic' : ''
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const SwipeCard: React.FC<SwipeCardProps> = ({
  currentName,
  nextName,
  surname,
  programmaticSwipe,
  onSwipeComplete,
}) => {
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyOut, setFlyOut] = useState<SwipeDecision | null>(null);

  const startPoint = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastMove = useRef<{ x: number; time: number } | null>(null);
  const prevMove = useRef<{ x: number; time: number } | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const commitTimeoutRef = useRef<number | null>(null);
  const swipedNameIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (commitTimeoutRef.current !== null) {
        window.clearTimeout(commitTimeoutRef.current);
      }
    };
  }, []);

  const triggerSwipe = (decision: SwipeDecision) => {
    if (swipedNameIdRef.current === currentName.id) return;
    swipedNameIdRef.current = currentName.id;
    setIsDragging(false);
    setFlyOut(decision);
    commitTimeoutRef.current = window.setTimeout(() => {
      onSwipeComplete(currentName, decision);
    }, 220);
  };

  useEffect(() => {
    if (programmaticSwipe && swipedNameIdRef.current !== currentName.id) {
      triggerSwipe(programmaticSwipe);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programmaticSwipe, currentName.id]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flyOut) return;
    const now = performance.now();
    pointerIdRef.current = e.pointerId;
    startPoint.current = { x: e.clientX, y: e.clientY, time: now };
    lastMove.current = { x: e.clientX, time: now };
    prevMove.current = { x: e.clientX, time: now };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPoint.current || pointerIdRef.current !== e.pointerId) return;
    const now = performance.now();
    if (lastMove.current && now - lastMove.current.time > 8) {
      prevMove.current = lastMove.current;
      lastMove.current = { x: e.clientX, time: now };
    }
    const dx = e.clientX - startPoint.current.x;
    const dy = (e.clientY - startPoint.current.y) * 0.24;
    setDrag({ x: dx, y: dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);

    const now = performance.now();
    const refPoint = prevMove.current ?? startPoint.current;
    const dt = refPoint ? Math.max(now - refPoint.time, 1) : 1000;
    const vx = refPoint ? (e.clientX - refPoint.x) / dt : 0;

    startPoint.current = null;
    lastMove.current = null;
    prevMove.current = null;
    pointerIdRef.current = null;

    const isRightSwipe =
      drag.x >= SWIPE_THRESHOLD ||
      (vx >= FLICK_VELOCITY_THRESHOLD && drag.x >= FLICK_MIN_DISTANCE);
    const isLeftSwipe =
      drag.x <= -SWIPE_THRESHOLD ||
      (vx <= -FLICK_VELOCITY_THRESHOLD && drag.x <= -FLICK_MIN_DISTANCE);

    if (isRightSwipe) {
      triggerSwipe('like');
    } else if (isLeftSwipe) {
      triggerSwipe('pass');
    } else {
      setDrag({ x: 0, y: 0 });
    }
  };

  const progress = Math.min(Math.abs(drag.x) / SWIPE_THRESHOLD, 1);
  const likeOpacity = flyOut === 'like' ? 1 : drag.x > 16 ? progress : 0;
  const passOpacity = flyOut === 'pass' ? 1 : drag.x < -16 ? progress : 0;

  let transformStyle = `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.045}deg)`;
  let opacityStyle = 1;

  if (flyOut === 'like') {
    transformStyle = 'translate3d(440px, -24px, 0) rotate(22deg)';
    opacityStyle = 0;
  } else if (flyOut === 'pass') {
    transformStyle = 'translate3d(-440px, -24px, 0) rotate(-22deg)';
    opacityStyle = 0;
  }

  const backScale = 0.945 + (flyOut ? 0.055 : progress * 0.045);
  const backTranslateY = 14 - (flyOut ? 14 : progress * 10);
  const cleanSurname = surname?.trim() || '';

  return (
    <div className="card-stack" aria-live="polite">
      {nextName && (
        <div
          className={`name-card name-card--back name-card--${nextName.origin}`}
          style={{
            transform: `scale(${backScale}) translateY(${backTranslateY}px)`,
            opacity: flyOut ? 1 : 0.72 + progress * 0.25,
          }}
          aria-hidden="true"
        >
          <div className="card-top">
            <span className={`origin-badge origin-badge--${nextName.origin}`}>
              {ORIGIN_LABELS[nextName.origin]}
            </span>
            <span className="gender-label">{GENDER_LABELS[nextName.gender]}</span>
          </div>
          <div className="card-center">
            <p className="card-name">{nextName.name}</p>
            {cleanSurname && <p className="card-surname">{cleanSurname}</p>}
            {nextName.variants && nextName.variants.length > 0 && (
              <p className="card-variants">Även stavat {nextName.variants.join(', ')}</p>
            )}
            <p className="card-meaning">{nextName.meaning}</p>
          </div>
          <div className="card-footer-stack">
            <PopularityMeters item={nextName} />
            <div className="card-bottom">
              <span className="card-detail-item">
                <Sparkles size={14} />
                {nextName.vibe}
              </span>
              {nextName.namnsdag && (
                <span className="card-detail-item">
                  <Calendar size={14} />
                  Namnsdag {nextName.namnsdag}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <div
        id="active-name-card"
        className={`name-card name-card--active name-card--${currentName.origin} ${
          !isDragging ? 'name-card--animating' : ''
        }`}
        style={{
          transform: transformStyle,
          opacity: opacityStyle,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="region"
        aria-label={`Namnkort: ${currentName.name}`}
      >
        <div
          className="swipe-stamp swipe-stamp--like"
          style={{ opacity: likeOpacity }}
          aria-hidden="true"
        >
          Gilla
        </div>
        <div
          className="swipe-stamp swipe-stamp--pass"
          style={{ opacity: passOpacity }}
          aria-hidden="true"
        >
          Nej tack
        </div>

        <div className="card-top">
          <span className={`origin-badge origin-badge--${currentName.origin}`}>
            {ORIGIN_LABELS[currentName.origin]}
          </span>
          <span className="gender-label">{GENDER_LABELS[currentName.gender]}</span>
        </div>

        <div className="card-center">
          <h2 className="card-name">{currentName.name}</h2>
          {cleanSurname && <p className="card-surname">{cleanSurname}</p>}
          {currentName.variants && currentName.variants.length > 0 && (
            <p className="card-variants">Även stavat {currentName.variants.join(', ')}</p>
          )}
          <p className="card-meaning">{currentName.meaning}</p>
        </div>

        <div className="card-footer-stack">
          <PopularityMeters item={currentName} />
          <div className="card-bottom">
            <span className="card-detail-item">
              <Sparkles size={14} />
              {currentName.vibe}
            </span>
            {currentName.namnsdag ? (
              <span className="card-detail-item">
                <Calendar size={14} />
                Namnsdag {currentName.namnsdag}
              </span>
            ) : (
              <span className="card-detail-item">Swipa höger för att gilla</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
