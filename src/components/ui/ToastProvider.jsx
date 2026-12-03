import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastContext } from '../../context/ToastContext';

let nextToastId = 0;

export default function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback((type, message) => {
    const id = ++nextToastId;
    setItems((current) => [...current, { id, type, message }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), 3000));
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (message) => addToast('success', message),
    error: (message) => addToast('error', message),
    info: (message) => addToast('info', message),
  }), [addToast]);

  const value = useMemo(() => ({ items, dismiss, toast }), [items, dismiss, toast]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
