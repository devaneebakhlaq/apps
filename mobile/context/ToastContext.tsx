import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

export type ToastTone = 'emerald' | 'coral' | 'amber';

export type ToastPayload = {
  title: string;
  message: string;
  tone?: ToastTone;
  onPress?: () => void;
};

type ToastContextValue = {
  toast: ToastPayload | null;
  showToast: (payload: ToastPayload) => void;
  hideToast: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (payload: ToastPayload) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast(payload);
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, 4000);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ toast, showToast, hideToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
