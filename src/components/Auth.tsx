import { useState } from 'react';
import { Leaf, ShieldCheck } from 'lucide-react';
import { firebaseConfigured, googleSignIn } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { readableError } from '../lib/domain';
import { ErrorNotice, Modal } from './Shared';

export default function Auth({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    setError('');
    setBusy(true);
    try {
      await googleSignIn();
      onClose();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={t('authTitle')} onClose={onClose}>
      <div className="auth-content">
        <span className="auth-leaf">
          <Leaf size={34} />
        </span>
        <h2>
          {t('authHeading1')}
          <br />
          {t('authHeading2')}
        </h2>
        <p>{t('authSub')}</p>
        <button className="button google-button" disabled={busy || !firebaseConfigured} onClick={signIn}>
          <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c2-1.8 2.9-4.3 2.9-7.4Z"
            />
            <path
              fill="#34A853"
              d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5a6.1 6.1 0 0 1-9-3.2H3v2.6A10 10 0 0 0 12 22Z"
            />
            <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3a10 10 0 0 0 0 9l3.4-2.6Z" />
            <path
              fill="#EA4335"
              d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.8A10 10 0 0 0 3 7.5l3.4 2.6A6 6 0 0 1 12 6Z"
            />
          </svg>
          {busy ? 'Connecting…' : t('continueGoogle')}
        </button>
        <span className="auth-note">
          <ShieldCheck size={14} />
          {t('googleOnlyNote')}
        </span>
        {!firebaseConfigured && (
          <p className="setup-note">
            Firebase authentication is not configured yet. Add your Firebase keys to sign in with Google.
          </p>
        )}
        <ErrorNotice message={error} />
      </div>
    </Modal>
  );
}
