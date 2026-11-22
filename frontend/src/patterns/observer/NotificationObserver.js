import { Observer } from './Observer';

/**
 * Observador Concreto 1: Centro de Notificaciones / Toast en tiempo real.
 * Escucha eventos del Subject (bibliotecaEventBus) y mantiene:
 * - cola de toasts activos
 * - historial de notificaciones con contador de no leídas
 */
export class NotificationObserver extends Observer {
  constructor() {
    super('NotificationObserver');
    this.notifications = [];
    this.activeToasts = [];
    this.listeners = new Set();
  }

  update(event) {
    const notification = {
      id: event.id,
      type: event.type,
      severity: event.severity || 'info', // 'success' | 'warning' | 'error' | 'info'
      title: event.title || 'Actualización del sistema',
      message: event.message || '',
      timestamp: event.timestamp,
      read: false,
      metadata: event.payload || {},
    };

    this.notifications = [notification, ...this.notifications].slice(0, 40);
    this.activeToasts = [notification, ...this.activeToasts].slice(0, 4);
    this._emit();

    // Auto-descartar toast después de 5 segundos
    setTimeout(() => {
      this.dismissToast(notification.id);
    }, 5000);
  }

  dismissToast(id) {
    const next = this.activeToasts.filter((t) => t.id !== id);
    if (next.length !== this.activeToasts.length) {
      this.activeToasts = next;
      this._emit();
    }
  }

  markAllAsRead() {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    this._emit();
  }

  clearHistory() {
    this.notifications = [];
    this._emit();
  }

  getSnapshot() {
    return {
      notifications: this.notifications,
      activeToasts: this.activeToasts,
      unreadCount: this.notifications.filter((n) => !n.read).length,
    };
  }

  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _emit() {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snapshot));
  }
}

export const notificationObserver = new NotificationObserver();
