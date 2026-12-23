import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), 4000);
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    info: (msg) => addToast(msg, 'info'),
  };

  const styles = {
    success: 'border-[#6D9B80]/40 bg-white text-[#17221D]',
    error: 'border-[#E99578]/70 bg-white text-[#17221D]',
    info: 'border-[#E5E9E3] bg-white text-[#17221D]',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#6D9B80] shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-[#E99578] shrink-0" />,
    info: <Info className="w-4 h-4 text-[#6D9B80] shrink-0" />,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-soft text-sm font-medium ${styles[item.type]}`}
          >
            {icons[item.type]}
            <span className="flex-1 text-[#17221D]">{item.message}</span>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="text-[#78827B] hover:text-[#17221D] transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
