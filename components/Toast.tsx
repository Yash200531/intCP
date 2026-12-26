'use client';

import { useToast } from '@/components/ToastProvider';
import LatticeLoader from '@/components/reactbits/LatticeLoader';

export default function Toast() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.type}`}
          role="alert"
          onClick={() => dismissToast(toast.id)}
        >
          <span className="toast-icon" aria-hidden="true">
            {toast.type === 'success' ? (
              <LatticeLoader status="done" size={18} />
            ) : toast.type === 'warning' ? (
              <LatticeLoader status="error" size={18} />
            ) : (
              'ℹ'
            )}
          </span>
          <span className="toast-msg">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
