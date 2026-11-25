import { APP_CONFIG } from '../config/appConfig';

/**
 * Experto en la Información (GRASP) para Préstamos, Vencimientos, Multas y Devoluciones.
 * Replica y extiende Prestamo.esta_vencido(fecha) del backend.
 */
export const PrestamoExpert = {
  /**
   * Verifica si un préstamo activo está vencido respecto a una fecha de referencia.
   */
  estaVencido(prestamo, fechaReferencia = new Date()) {
    if (!prestamo || prestamo.fecha_devolucion) return false;
    const hoy = new Date(fechaReferencia);
    hoy.setHours(0, 0, 0, 0);
    const vence = new Date(`${prestamo.vence_fecha}T00:00:00`);
    return vence < hoy;
  },

  /**
   * Verifica si un préstamo activo vence en los próximos `diasUmbral` días (incluye hoy).
   */
  estaPorVencer(prestamo, diasUmbral = 3, fechaReferencia = new Date()) {
    if (!prestamo || prestamo.fecha_devolucion) return false;
    if (this.estaVencido(prestamo, fechaReferencia)) return false;

    const hoy = new Date(fechaReferencia);
    hoy.setHours(0, 0, 0, 0);
    const vence = new Date(`${prestamo.vence_fecha}T00:00:00`);
    const diffDias = Math.ceil((vence - hoy) / (1000 * 60 * 60 * 24));
    return diffDias >= 0 && diffDias <= diasUmbral;
  },

  /**
   * Calcula los días de atraso de un préstamo (activo vencido o devuelto fuera de término).
   */
  diasAtraso(prestamo, fechaReferencia = new Date()) {
    if (!prestamo || !prestamo.vence_fecha) return 0;
    const vence = new Date(`${prestamo.vence_fecha}T00:00:00`);
    const comparacion = prestamo.fecha_devolucion
      ? new Date(prestamo.fecha_devolucion)
      : new Date(fechaReferencia);
    comparacion.setHours(0, 0, 0, 0);

    if (comparacion <= vence) return 0;
    return Math.floor((comparacion - vence) / (1000 * 60 * 60 * 24));
  },

  /**
   * Calcula la multa acumulada según los días de atraso.
   */
  calcularMulta(prestamo, fechaReferencia = new Date()) {
    const dias = this.diasAtraso(prestamo, fechaReferencia);
    return dias * APP_CONFIG.MULTA_POR_DIA;
  },

  /**
   * Determina el estado visual de un préstamo.
   */
  obtenerEstadoPrestamo(prestamo, fechaReferencia = new Date()) {
    if (prestamo.fecha_devolucion) return 'DEVUELTO';
    if (this.estaVencido(prestamo, fechaReferencia)) return 'VENCIDO';
    if (this.estaPorVencer(prestamo, 3, fechaReferencia)) return 'POR_VENCER';
    return 'ACTIVO';
  },

  /**
   * Validación preventiva de negocio antes de registrar una solicitud/préstamo.
   */
  validarSolicitudPrestamo({ tipo, socio, ejemplar, sedeOrigen, sedeRetiro, venceFecha }) {
    const errores = [];

    if (!socio) {
      errores.push('Debe seleccionar un socio.');
    } else if (!socio.activo) {
      errores.push(
        `No se puede prestar material al socio "${socio.nombre} ${socio.apellido}" (DNI ${socio.dni}) porque se encuentra INHABILITADO.`
      );
    }

    if (!sedeOrigen) {
      errores.push('Debe seleccionar la sede de origen.');
    } else if (!sedeOrigen.activa) {
      errores.push(
        `Bloqueado: La sede de origen "${sedeOrigen.nombre}" está dada de baja y no puede iniciar préstamos.`
      );
    }

    if (!sedeRetiro) {
      errores.push('Debe seleccionar la sede de retiro/destino.');
    } else if (!sedeRetiro.activa) {
      errores.push(
        `Bloqueado: La sede de destino "${sedeRetiro.nombre}" está dada de baja y no puede recibir préstamos.`
      );
    }

    if (tipo === 'INTERBIBLIOTECARIO' && sedeOrigen && sedeRetiro && sedeOrigen.id === sedeRetiro.id) {
      errores.push(
        'En un préstamo interbibliotecario, la sede de origen y la sede de destino deben ser diferentes.'
      );
    }

    if (!ejemplar) {
      errores.push('Debe seleccionar un ejemplar físico.');
    } else {
      if (!ejemplar.activo) {
        errores.push(`El ejemplar "${ejemplar.codigo}" está dado de baja del inventario.`);
      }
      if (!ejemplar.disponible) {
        errores.push(
          `El ejemplar "${ejemplar.codigo}" NO está disponible actualmente (prestado o en tránsito).`
        );
      }
      if (sedeOrigen) {
        const sedeDelEjemplar = ejemplar.sede_actual_id ?? ejemplar.sede_propietaria_id;
        if (sedeDelEjemplar !== sedeOrigen.id) {
          errores.push(
            `El ejemplar "${ejemplar.codigo}" no pertenece ni se encuentra físicamente en la sede de origen seleccionada ("${sedeOrigen.nombre}").`
          );
        }
      }
    }

    if (tipo === 'INTERBIBLIOTECARIO' && sedeOrigen && sedeRetiro && sedeOrigen.id === sedeRetiro.id) {
      errores.push(
        'La sede de origen y retiro deben ser diferentes para una solicitud interbibliotecaria.'
      );
    }

    if (tipo === 'LOCAL' && !venceFecha) {
      errores.push('Debe indicar una fecha de vencimiento.');
    } else if (venceFecha) {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const vence = new Date(`${venceFecha}T00:00:00`);
      if (vence < hoy) {
        errores.push('La fecha de vencimiento no puede ser anterior a hoy.');
      }
    }

    return {
      valido: errores.length === 0,
      errores,
    };
  },

  validarDevolucion({ prestamo, condicionDevolucion }) {
    const errores = [];
    if (!prestamo) {
      errores.push('Debe seleccionar un préstamo activo.');
    } else if (prestamo.fecha_devolucion) {
      errores.push('Este préstamo ya fue devuelto anteriormente.');
    }
    if (!condicionDevolucion || !condicionDevolucion.trim()) {
      errores.push('Debe evaluar e indicar la condición física del material devuelto.');
    }
    return {
      valido: errores.length === 0,
      errores,
    };
  },
};
