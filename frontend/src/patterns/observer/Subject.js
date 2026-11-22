/**
 * Clase base Subject del Patrón Observer (Desacoplamiento 1-a-N).
 * Permite registrar observadores concretos y notificarles cambios de estado relevantes
 * sin acoplar los controladores ni los componentes visuales entre sí.
 */
export class Subject {
  constructor() {
    this.observers = new Set();
  }

  /**
   * Suscribe un observador que implemente update(event).
   */
  subscribe(observer) {
    if (!observer || typeof observer.update !== 'function') {
      throw new Error('El observador debe implementar un método update(event).');
    }
    this.observers.add(observer);
    return () => this.unsubscribe(observer);
  }

  /**
   * Elimina un observador suscripto.
   */
  unsubscribe(observer) {
    this.observers.delete(observer);
  }

  /**
   * Notifica a todos los observadores suscriptos sobre un evento de dominio.
   */
  notify(event) {
    const enrichedEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...event,
    };

    this.observers.forEach((observer) => {
      try {
        observer.update(enrichedEvent);
      } catch (err) {
        console.error(`[Subject] Error notificando al observador ${observer.name}:`, err);
      }
    });

    return enrichedEvent;
  }
}

export const DOMAIN_EVENTS = {
  REMITO_ESTADO_CAMBIADO: 'REMITO_ESTADO_CAMBIADO',
  REMITO_CREADO: 'REMITO_CREADO',
  PRESTAMO_CREADO: 'PRESTAMO_CREADO',
  PRESTAMO_DEVUELTO: 'PRESTAMO_DEVUELTO',
  PRESTAMO_VENCIDO_ALERTA: 'PRESTAMO_VENCIDO_ALERTA',
  EJEMPLAR_DISPONIBILIDAD_CAMBIADA: 'EJEMPLAR_DISPONIBILIDAD_CAMBIADA',
  RESERVA_ACTUALIZADA: 'RESERVA_ACTUALIZADA',
  SEDE_ESTADO_CAMBIADO: 'SEDE_ESTADO_CAMBIADO',
  SOCIO_ESTADO_CAMBIADO: 'SOCIO_ESTADO_CAMBIADO',
  SISTEMA_INFO: 'SISTEMA_INFO',
};

/**
 * Subject concreto singleton de la red de bibliotecas.
 */
export const bibliotecaEventBus = new Subject();
