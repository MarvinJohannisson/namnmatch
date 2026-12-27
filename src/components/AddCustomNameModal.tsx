import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type {
  BabyName,
  CustomNameInput,
  NameGender,
  NameOrigin,
  PopularityLevel,
} from '../types';
import { toNameSlug, VIBE_OPTIONS } from '../data/names';
import { LAST_70Y_LABELS, RECENT_10Y_LABELS, RECENT_2Y_LABELS } from '../data/popularity';

interface AddCustomNameModalProps {
  existingNames: BabyName[];
  isConnectedToRoom: boolean;
  onAdd: (input: CustomNameInput, autoLike: boolean) => Promise<void>;
  onClose: () => void;
}

const LEVELS: PopularityLevel[] = [1, 2, 3, 4, 5];

export const AddCustomNameModal: React.FC<AddCustomNameModalProps> = ({
  existingNames,
  isConnectedToRoom,
  onAdd,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<NameGender | null>(null);
  const [origin, setOrigin] = useState<NameOrigin | null>(null);
  const [meaning, setMeaning] = useState('');
  const [vibe, setVibe] = useState<string | null>(null);
  const [recent2y, setRecent2y] = useState<PopularityLevel | null>(null);
  const [recent10y, setRecent10y] = useState<PopularityLevel | null>(null);
  const [last70y, setLast70y] = useState<PopularityLevel | null>(null);
  const [namnsdag, setNamnsdag] = useState('');
  const [autoLike, setAutoLike] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cleanedName = name.trim();
  const cleanedMeaning = meaning.trim();
  const cleanedNamnsdag = namnsdag.trim();

  const isFormComplete =
    cleanedName.length >= 2 &&
    gender !== null &&
    origin !== null &&
    cleanedMeaning.length >= 4 &&
    vibe !== null &&
    recent2y !== null &&
    recent10y !== null &&
    last70y !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cleanedName.length < 2) {
      setError('Skriv in ett namn med minst 2 bokstäver.');
      return;
    }
    if (!gender) {
      setError('Välj kategori (Flicknamn, Pojknamn eller Könsneutralt).');
      return;
    }
    if (!origin) {
      setError('Välj ursprung så kortet ser ut precis som övriga namn.');
      return;
    }
    if (cleanedMeaning.length < 4) {
      setError('Skriv en kort betydelse eller beskrivning (minst 4 tecken).');
      return;
    }
    if (!vibe) {
      setError('Välj en stil/känsla för namnet.');
      return;
    }
    if (!recent2y || !recent10y || !last70y) {
      setError('Fyll i alla tre vanlighetsmätare (2 år, 10 år och 70 år).');
      return;
    }

    const slug = toNameSlug(cleanedName);
    const lower = cleanedName.toLowerCase();
    const duplicate = existingNames.find(
      (item) =>
        item.id === slug ||
        item.id === `custom-${slug}` ||
        item.name.toLowerCase() === lower ||
        item.variants?.some((v) => v.toLowerCase() === lower),
    );
    if (duplicate) {
      setError(`"${duplicate.name}" finns redan med i namnlistan.`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onAdd(
        {
          name: cleanedName,
          gender,
          origin,
          meaning: cleanedMeaning,
          vibe,
          recent2y,
          recent10y,
          last70y,
          ...(cleanedNamnsdag ? { namnsdag: cleanedNamnsdag } : {}),
        },
        autoLike,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte lägga till namnet.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-custom-name-title"
      onClick={onClose}
    >
      <div className="sheet-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h2 id="add-custom-name-title">Lägg till eget namn</h2>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Stäng"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          {isConnectedToRoom
            ? 'Namnet smälter in som ett helt vanligt namnkort — din sambo ser inte att det är ett eget förslag. Fyll i all kortinfo nedan.'
            : 'Fyll i all kortinfo så smälter namnet in bland övriga kort när ni kopplar ihop ett parrum.'}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="custom-name-input" className="field-label">
              Namn *
            </label>
            <input
              id="custom-name-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Majlis eller Elodie"
              maxLength={30}
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Kategori *</span>
            <div className="filter-row">
              {(
                [
                  ['flicka', 'Flicknamn'],
                  ['pojke', 'Pojknamn'],
                  ['unisex', 'Könsneutralt'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${gender === key ? 'filter-pill--active' : ''}`}
                  onClick={() => setGender(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Ursprung *</span>
            <div className="filter-row">
              {(
                [
                  ['svenskt', 'Svenskt'],
                  ['nordiskt', 'Nordiskt'],
                  ['engelskt', 'Internationellt'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${origin === key ? 'filter-pill--active' : ''}`}
                  onClick={() => setOrigin(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="custom-meaning-input" className="field-label">
              Betydelse / beskrivning *
            </label>
            <input
              id="custom-meaning-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Fransk blomma, mjukt"
              minLength={4}
              maxLength={120}
              required
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Känsla / stil *</span>
            <div className="filter-row filter-row--wrap">
              {VIBE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`filter-pill filter-pill--sub ${vibe === option ? 'filter-pill--active' : ''}`}
                  onClick={() => setVibe(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <div className="popularity-picker-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Vanlighet — Senaste 2 åren *
              </span>
              <span className="popularity-picker-value">
                {recent2y ? RECENT_2Y_LABELS[recent2y] : 'Välj 1–5'}
              </span>
            </div>
            <div className="popularity-picker" role="group" aria-label="Vanlighet senaste 2 åren">
              {LEVELS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={`popularity-picker-btn ${
                    recent2y !== null && step <= recent2y ? 'popularity-picker-btn--recent' : ''
                  } ${recent2y === step ? 'popularity-picker-btn--selected' : ''}`}
                  aria-label={`${step} av 5 — ${RECENT_2Y_LABELS[step]}`}
                  aria-pressed={recent2y === step}
                  onClick={() => setRecent2y(step)}
                >
                  <span className="popularity-picker-bar" />
                  <span className="popularity-picker-num">{step}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <div className="popularity-picker-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Vanlighet — Senaste 10 åren *
              </span>
              <span className="popularity-picker-value">
                {recent10y ? RECENT_10Y_LABELS[recent10y] : 'Välj 1–5'}
              </span>
            </div>
            <div className="popularity-picker" role="group" aria-label="Vanlighet senaste 10 åren">
              {LEVELS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={`popularity-picker-btn ${
                    recent10y !== null && step <= recent10y ? 'popularity-picker-btn--recent10y' : ''
                  } ${recent10y === step ? 'popularity-picker-btn--selected' : ''}`}
                  aria-label={`${step} av 5 — ${RECENT_10Y_LABELS[step]}`}
                  aria-pressed={recent10y === step}
                  onClick={() => setRecent10y(step)}
                >
                  <span className="popularity-picker-bar" />
                  <span className="popularity-picker-num">{step}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <div className="popularity-picker-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Vanlighet — Senaste 70 åren *
              </span>
              <span className="popularity-picker-value">
                {last70y ? LAST_70Y_LABELS[last70y] : 'Välj 1–5'}
              </span>
            </div>
            <div className="popularity-picker" role="group" aria-label="Vanlighet senaste 70 åren">
              {LEVELS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={`popularity-picker-btn ${
                    last70y !== null && step <= last70y ? 'popularity-picker-btn--historic' : ''
                  } ${last70y === step ? 'popularity-picker-btn--selected' : ''}`}
                  aria-label={`${step} av 5 — ${LAST_70Y_LABELS[step]}`}
                  aria-pressed={last70y === step}
                  onClick={() => setLast70y(step)}
                >
                  <span className="popularity-picker-bar" />
                  <span className="popularity-picker-num">{step}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="custom-namnsdag-input" className="field-label">
              Namnsdag (valfritt)
            </label>
            <input
              id="custom-namnsdag-input"
              type="text"
              className="text-input"
              placeholder="T.ex. 12 maj"
              maxLength={25}
              value={namnsdag}
              onChange={(e) => setNamnsdag(e.target.value)}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={autoLike}
              onChange={(e) => setAutoLike(e.target.checked)}
            />
            <span>Gilla direkt från mig (blandas in obemärkt i din sambos hög)</span>
          </label>

          {error && <div className="alert-banner alert-banner--error">{error}</div>}

          <button
            id="submit-custom-name-btn"
            type="submit"
            className="btn btn--heart btn--full"
            disabled={submitting || !isFormComplete}
          >
            <Plus size={16} />
            {submitting ? 'Lägger till…' : 'Lägg till namn'}
          </button>
        </form>
      </div>
    </div>
  );
};
