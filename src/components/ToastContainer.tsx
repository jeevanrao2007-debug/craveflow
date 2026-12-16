import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useStore } from '../store/useStore';

export const ToastContainer = () => {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[100] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;
        const accent =
          toast.type === 'error'
            ? 'border-red-500/40 text-red-300'
            : toast.type === 'info'
            ? 'border-white/20 text-primary-fixed'
            : 'border-primary/40 text-primary-fixed';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#1a0d0a]/95 backdrop-blur-xl border shadow-2xl ${accent}`}
          >
            <Icon size={18} className="shrink-0 text-primary" />
            <span className="text-sm font-medium text-white flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-white/50 hover:text-white p-1"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
