import { Observer } from './Observer';
import { DOMAIN_EVENTS } from './Subject';

/**
 * Observador Concreto 2: Monitor de Trazabilidad y Dashboard en tiempo real.
 * Escucha cambios de estado relevantes (remitos, disponibilidad de ejemplares,
 * préstamos y alertas de vencimiento) para actualizar automáticamente la consola
 * de trazabilidad en el Dashboard sin acoplamiento con los módulos emisores.
 */
export class TraceabilityMonitorObserver extends Observer {
  constructor() {
    super('TraceabilityMonitorObserver');
    this.eventsLog = [];
    this.metrics = {
      remitosTransicionados: 0,
      cambiosDisponibilidad: 0,
      prestamosRegistrados: 0,
      devolucionesRegistradas: 0,
      alertasVencimiento: 0,
    };
    this.listeners = new Set();
  }

  update(event) {
    const entry = {
      id: event.id,
      type: event.type,
      title: event.title,
      message: event.message,
      severity: event.severity || 'info',
      timestamp: event.timestamp,
      entityRef: event.entityRef || null,
      payload: event.payload || {},
    };

    this.eventsLog = [entry, ...this.eventsLog].slice(0, 50);

    switch (event.type) {
      case DOMAIN_EVENTS.REMITO_ESTADO_CAMBIADO:
      case DOMAIN_EVENTS.REMITO_CREADO:
        this.metrics = {
          ...this.metrics,
          remitosTransicionados: this.metrics.remitosTransicionados + 1,
        };
        break;
      case DOMAIN_EVENTS.EJEMPLAR_DISPONIBILIDAD_CAMBIADA:
        this.metrics = {
          ...this.metrics,
          cambiosDisponibilidad: this.metrics.cambiosDisponibilidad + 1,
        };
        break;
      case DOMAIN_EVENTS.PRESTAMO_CREADO:
        this.metrics = {
          ...this.metrics,
          prestamosRegistrados: this.metrics.prestamosRegistrados + 1,
        };
        break;
      case DOMAIN_EVENTS.PRESTAMO_DEVUELTO:
        this.metrics = {
          ...this.metrics,
          devolucionesRegistradas: this.metrics.devolucionesRegistradas + 1,
        };
        break;
      case DOMAIN_EVENTS.PRESTAMO_VENCIDO_ALERTA:
        this.metrics = {
          ...this.metrics,
          alertasVencimiento: this.metrics.alertasVencimiento + 1,
        };
        break;
      default:
        break;
    }

    this._emit();
  }

  getSnapshot() {
    return {
      eventsLog: this.eventsLog,
      metrics: this.metrics,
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

export const traceabilityMonitorObserver = new TraceabilityMonitorObserver();
