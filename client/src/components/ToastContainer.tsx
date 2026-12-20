import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto animate-toast-in flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#141419]/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl shadow-black/50"
          >
            <span className="mt-0.5 shrink-0">
              {isSuccess ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : isError ? (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              ) : (
                <Info className="h-4 w-4 text-sky-400" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-zinc-100 leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-[11.5px] text-zinc-400 mt-0.5 truncate font-mono">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-zinc-500 hover:text-zinc-200 transition-colors p-0.5 -mr-1"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
