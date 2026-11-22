import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useNotificationObserver } from '../../controllers/useObserverSubscriptions';

function SeverityIcon({ severity }) {
  if (severity === 'success') return <CheckCircle2 size={18} color="#16a34a" />;
  if (severity === 'warning') return <AlertTriangle size={18} color="#d97706" />;
  if (severity === 'error') return <XCircle size={18} color="#dc2626" />;
  return <Info size={18} color="#0284c7" />;
}

/**
 * Componente conectado al Observador Concreto 1 (NotificationObserver).
 * Renderiza notificaciones Toast en tiempo real sin acoplamiento con los módulos emisores.
 */
export function ToastContainer() {
  const { activeToasts, dismissToast } = useNotificationObserver();

  if (activeToasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {activeToasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.severity}`}>
          <SeverityIcon severity={toast.severity} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{toast.title}</div>
            {toast.message && (
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 2 }}>
                {toast.message}
              </div>
            )}
          </div>
          <button
            className="btn-ghost"
            style={{ border: 'none', padding: 2, cursor: 'pointer', borderRadius: 4 }}
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
