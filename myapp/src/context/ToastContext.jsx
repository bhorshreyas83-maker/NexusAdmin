import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-500/30 dark:border-emerald-500/40',
    iconColor: 'text-emerald-500',
    bg: 'bg-white dark:bg-slate-900',
  },
  error: {
    icon: AlertCircle,
    border: 'border-rose-500/30 dark:border-rose-500/40',
    iconColor: 'text-rose-500',
    bg: 'bg-white dark:bg-slate-900',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-amber-500/30 dark:border-amber-500/40',
    iconColor: 'text-amber-500',
    bg: 'bg-white dark:bg-slate-900',
  },
  info: {
    icon: Info,
    border: 'border-indigo-500/30 dark:border-indigo-500/40',
    iconColor: 'text-indigo-500',
    bg: 'bg-white dark:bg-slate-900',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, message, type }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (message, title = 'Success') => showToast({ title, message, type: 'success' }),
      error: (message, title = 'Error') => showToast({ title, message, type: 'error', duration: 5000 }),
      warning: (message, title = 'Warning') => showToast({ title, message, type: 'warning' }),
      info: (message, title = 'Info') => showToast({ title, message, type: 'info' }),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const config = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const Icon = config.icon;

          return (
            <div
              key={item.id}
              className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border ${config.border} ${config.bg} p-4 shadow-xl shadow-slate-900/10 dark:shadow-black/40`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconColor}`} />
              <div className="flex-1 min-w-0">
                {item.title && (
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                )}
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5 break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-0.5"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.toast;
}
