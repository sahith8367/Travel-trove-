import { useEffect } from 'react';
import { Lock } from 'lucide-react';

export default function InviteRequiredModal({ groupName, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-req-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 id="invite-req-title" className="text-lg font-bold text-slate-900">
          Invitation Required
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          You need an invitation to join <strong className="text-slate-800">{groupName}</strong>. Ask the group admin to send you an invitation first.
        </p>
        <button onClick={onClose} className="btn-primary mt-5 w-full">
          OK
        </button>
      </div>
    </div>
  );
}
