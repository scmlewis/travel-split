import { createContext, useContext, useState, useCallback, useRef, useMemo, useEffect } from "react";
import type { ReactNode } from "react";
import { CheckIcon, XIcon, InfoIcon } from "../components/Icons";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
  timestamp: number;
  actionLabel?: string;
  onAction?: () => void;
}

const ToastContext = createContext<{
  addToast: (
    message: string,
    type?: Toast["type"],
    action?: () => void,
    actionLabel?: string,
  ) => {
    id: string;
    startLongPress: () => void;
    endLongPress: () => void;
    handleClick: () => void;
  };
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const longPressTimers = useRef<Map<string, number>>(new Map());
  const dismissTimers = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = dismissTimers.current;
    const lpTimers = longPressTimers.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
      lpTimers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = longPressTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      longPressTimers.current.delete(id);
    }
    const dt = dismissTimers.current.get(id);
    if (dt) {
      clearTimeout(dt);
      dismissTimers.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    (message: string, type: Toast["type"] = "success", action?: () => void, actionLabel?: string) => {
      const id = Math.random().toString(36).slice(2);
      const toast: Toast = { id, message, type, timestamp: Date.now(), onAction: action, actionLabel };
      setToasts((prev) => [...prev, toast]);

      const startLongPress = () => {
        if (longPressTimers.current.has(id)) return;
        const timer = window.setTimeout(() => {
          setToasts((prev) =>
            prev.map((t) => (t.id === id ? { ...t, type: "info", message: `${t.message} (Press to keep)` } : t)),
          );
          longPressTimers.current.delete(id);
        }, 3000);
        longPressTimers.current.set(id, timer);
      };

      const endLongPress = () => {
        const timer = longPressTimers.current.get(id);
        if (timer) {
          window.clearTimeout(timer);
          longPressTimers.current.delete(id);
        }
        if (action) {
          action();
        }
      };

      const handleClick = () => removeToast(id);

      const duration = action && actionLabel ? 5000 : 3000;
      const dismissTimer = window.setTimeout(() => {
        removeToast(id);
      }, duration);
      dismissTimers.current.set(id, dismissTimer);

      return { id, startLongPress, endLongPress, handleClick };
    },
    [removeToast],
  );

  const contextValue = useMemo(() => ({ addToast }), [addToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div className="fixed top-20 right-4 z-[120] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]">
        {toasts.map((toast) => {
          const colors = {
            success: "bg-emerald-600 dark:bg-emerald-500",
            error: "bg-red-600 dark:bg-red-500",
            info: "bg-neutral-800 dark:bg-neutral-700",
          };
          const icons = {
            success: <CheckIcon className="w-4 h-4 shrink-0" />,
            error: <XIcon className="w-4 h-4 shrink-0" />,
            info: <InfoIcon className="w-4 h-4 shrink-0" />,
          };
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-lg shadow-lg text-white text-sm font-medium ${colors[toast.type]} animate-slideInRight cursor-pointer`}
              onClick={() => removeToast(toast.id)}
            >
              {icons[toast.type]}
              <span className="truncate">{toast.message}</span>
              {toast.onAction && toast.actionLabel && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toast.onAction?.();
                    removeToast(toast.id);
                  }}
                  className="ml-1 px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 text-xs font-semibold shrink-0 transition-colors"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return { addToast: ctx.addToast };
}
