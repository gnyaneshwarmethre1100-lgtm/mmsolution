import { useState } from 'react';
import { auth } from '../lib/firebase';
import { GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth';
import toast from 'react-hot-toast';

export function DeleteOurWorkConfirmModal({
  isOpen,
  onClose,
  onConfirmDelete,
  photoTitle,
  language,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<void> | void;
  photoTitle: string;
  photoUrl?: string;
  bottleSpec?: string;
  language: 'en' | 'kn';
}) {
  const [busy, setBusy] = useState(false);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-[120] grid place-items-center">
      <div role="dialog" aria-modal="true" className="bg-white rounded-2xl p-8 space-y-4">
        <h2>Delete “{photoTitle}”?</h2>
        <button onClick={onClose}>Cancel</button>
        <button
          disabled={busy}
          className="ml-5 bg-red-700 text-white rounded-xl p-3"
          onClick={async () => {
            setBusy(true);
            try {
              if (!auth.currentUser) throw Error();
              await reauthenticateWithPopup(auth.currentUser, new GoogleAuthProvider());
              await onConfirmDelete();
            } catch {
              toast.error('Could not verify or delete photo');
            } finally {
              setBusy(false);
            }
          }}
        >
          {language === 'en' ? 'Verify and delete' : 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಳಿಸಿ'}
        </button>
      </div>
    </div>
  );
}
