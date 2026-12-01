'use client';

import { useToast } from '@/components/ToastProvider';

const icons: Record<string, string> = {
  success: '✓',
  info: 'ℹ',
  warning: '⚠',
};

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
            {icons[toast.type] || icons.info}
          </span>
          <span className="toast-msg">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
