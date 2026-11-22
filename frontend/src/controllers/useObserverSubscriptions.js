import { useEffect, useState } from 'react';
import {
  notificationObserver,
  traceabilityMonitorObserver,
} from '../patterns/observer';

/**
 * Hook que conecta componentes visuales con el Observador Concreto 1 (Notificaciones / Toasts).
 */
export function useNotificationObserver() {
  const [snapshot, setSnapshot] = useState(() => notificationObserver.getSnapshot());

  useEffect(() => {
    const unsubscribe = notificationObserver.onChange(setSnapshot);
    return unsubscribe;
  }, []);

  return {
    ...snapshot,
    dismissToast: (id) => notificationObserver.dismissToast(id),
    markAllAsRead: () => notificationObserver.markAllAsRead(),
    clearHistory: () => notificationObserver.clearHistory(),
  };
}

/**
 * Hook que conecta el Dashboard / Monitor con el Observador Concreto 2 (Monitor de Trazabilidad).
 */
export function useTraceabilityMonitorObserver() {
  const [snapshot, setSnapshot] = useState(() =>
    traceabilityMonitorObserver.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = traceabilityMonitorObserver.onChange(setSnapshot);
    return unsubscribe;
  }, []);

  return snapshot;
}
