/**
 * Interfaz / clase base Observer del Patrón Observer (1-a-N).
 * Equivalente conceptual en frontend a IObservador del backend.
 */
export class Observer {
  constructor(name = 'Observer') {
    this.name = name;
  }

  /**
   * Método invocado automáticamente por el Subject cuando ocurre un evento de dominio.
   * @param {Object} event - Evento emitido por el Subject.
   */
  // eslint-disable-next-line no-unused-vars
  update(event) {
    throw new Error(`El observador "${this.name}" debe implementar el método update(event).`);
  }
}
