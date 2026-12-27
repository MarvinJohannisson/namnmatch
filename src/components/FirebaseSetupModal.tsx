import React, { useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import type { FirebaseWebConfig } from '../types';
import { parseFirebaseConfigInput } from '../firebaseConfig';

interface FirebaseSetupModalProps {
  currentConfig: FirebaseWebConfig | null;
  onSave: (config: FirebaseWebConfig) => void;
  onClear?: () => void;
  onClose: () => void;
}

export const FirebaseSetupModal: React.FC<FirebaseSetupModalProps> = ({
  currentConfig,
  onSave,
  onClear,
  onClose,
}) => {
  const [rawInput, setRawInput] = useState(
    currentConfig ? JSON.stringify(currentConfig, null, 2) : '',
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFirebaseConfigInput(rawInput);
    if (!parsed) {
      setError(
        'Kunde inte tolka konfigurationen. Klistra in hela firebaseConfig-objektet från Firebase Console (inklusive apiKey, authDomain, projectId och appId).',
      );
      return;
    }
    setError(null);
    onSave(parsed);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebase-setup-title"
      onClick={onClose}
    >
      <div className="sheet-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h2 id="firebase-setup-title">Koppla gratis realtidssynk</h2>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Stäng"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <ol className="step-list">
          <li>
            Öppna{' '}
            <a
              href="https://console.firebase.google.com/?utm_source=antigravity"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-heart)', fontWeight: 600 }}
            >
              Firebase Console <ExternalLink size={12} style={{ display: 'inline' }} />
            </a>{' '}
            och skapa ett gratis <strong>Spark</strong>-projekt (inget betalkort krävs).
          </li>
          <li>
            Aktivera <strong>Authentication → Sign-in method → Anonymous</strong>.
          </li>
          <li>
            Skapa en <strong>Firestore Database</strong> (t.ex. region <code>eur3</code> eller{' '}
            <code>europe-north1</code>) och klistra in reglerna från <code>firestore.rules</code>{' '}
            under fliken <strong>Rules</strong>.
          </li>
          <li>
            Gå till <strong>Project Settings → Your apps → Web (&lt;/&gt;)</strong> och kopiera{' '}
            <code>firebaseConfig</code> hit nedan (eller klistra in i{' '}
            <code>src/firebaseConfig.ts</code> i ditt repo).
          </li>
        </ol>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="firebase-config-textarea" className="field-label">
              Klistra in firebaseConfig (JSON eller JS-kod)
            </label>
            <textarea
              id="firebase-config-textarea"
              className="text-area"
              placeholder={`const firebaseConfig = {\n  apiKey: "AIza...",\n  authDomain: "namnmatch.firebaseapp.com",\n  projectId: "namnmatch",\n  appId: "1:...:web:..."\n};`}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </div>

          <div className="btn-row">
            <button id="save-firebase-config-btn" type="submit" className="btn btn--primary">
              <Check size={16} />
              Spara och anslut
            </button>
            {currentConfig && onClear && (
              <button type="button" className="btn btn--ghost" onClick={onClear}>
                Koppla från
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
