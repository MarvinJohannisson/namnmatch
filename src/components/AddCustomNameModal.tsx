import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { BabyName, NameGender } from '../types';
import { toNameSlug } from '../data/names';

interface AddCustomNameModalProps {
  existingNames: BabyName[];
  isConnectedToRoom: boolean;
  onAdd: (name: string, gender: NameGender, meaning: string, autoLike: boolean) => Promise<void>;
  onClose: () => void;
}

export const AddCustomNameModal: React.FC<AddCustomNameModalProps> = ({
  existingNames,
  isConnectedToRoom,
  onAdd,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<NameGender>('unisex');
  const [meaning, setMeaning] = useState('');
  const [autoLike, setAutoLike] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError('Skriv in ett namn med minst 2 bokstäver.');
      return;
    }

    const slug = toNameSlug(cleaned);
    const lower = cleaned.toLowerCase();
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
      await onAdd(cleaned, gender, meaning.trim(), autoLike);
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

        <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          {isConnectedToRoom
            ? 'Namnet dyker direkt upp i din sambos swipe-hög så ni kan se om det blir en match.'
            : 'Lägg till ett eget släktnamn eller favoritnamn. När ni kopplar ett parrum följer det med automatiskt.'}
        </p>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="custom-name-input" className="field-label">
              Namn
            </label>
            <input
              id="custom-name-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Majlis eller Vide"
              maxLength={30}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Kategori</span>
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
            <label htmlFor="custom-meaning-input" className="field-label">
              Kort kommentar eller betydelse (valfritt)
            </label>
            <input
              id="custom-meaning-input"
              type="text"
              className="text-input"
              placeholder="T.ex. Efter mormor eller fint på sommaren"
              maxLength={120}
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={autoLike}
              onChange={(e) => setAutoLike(e.target.checked)}
            />
            <span>Gilla direkt från mig (visas då för din sambo att swipa på)</span>
          </label>

          <button
            id="submit-custom-name-btn"
            type="submit"
            className="btn btn--heart btn--full"
            disabled={submitting || name.trim().length < 2}
          >
            <Plus size={16} />
            {submitting ? 'Lägger till…' : 'Lägg till namn'}
          </button>
        </form>
      </div>
    </div>
  );
};
