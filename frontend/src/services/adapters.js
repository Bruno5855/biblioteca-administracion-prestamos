/**
 * Adaptadores de payloads REST para garantizar contratos estables en la aplicación.
 */
export const DataAdapters = {
  sede(raw) {
    return {
      id: Number(raw.id),
      nombre: raw.nombre ?? '',
      direccion: raw.direccion ?? '',
      contacto: raw.contacto ?? '',
      horarios: raw.horarios ?? '',
      activa: Boolean(raw.activa),
    };
  },

  socio(raw) {
    return {
      id: Number(raw.id),
      dni: String(raw.dni ?? ''),
      nombre: raw.nombre ?? '',
      apellido: raw.apellido ?? '',
      correo: raw.correo ?? '',
      activo: Boolean(raw.activo),
      fecha_alta: raw.fecha_alta ?? new Date().toISOString(),
    };
  },

  libro(raw) {
    return {
      id: Number(raw.id),
      isbn: String(raw.isbn ?? ''),
      titulo: raw.titulo ?? '',
      autor: raw.autor ?? '',
      editorial: raw.editorial ?? '',
      edicion: raw.edicion ?? '',
      activo: raw.activo !== undefined ? Boolean(raw.activo) : true,
    };
  },

  ejemplar(raw) {
    return {
      id: Number(raw.id),
      codigo: String(raw.codigo ?? ''),
      condicion: raw.condicion ?? 'Bueno',
      activo: raw.activo !== undefined ? Boolean(raw.activo) : true,
      disponible: raw.disponible !== undefined ? Boolean(raw.disponible) : true,
      libro_id: Number(raw.libro_id),
      sede_propietaria_id: Number(raw.sede_propietaria_id),
      sede_actual_id:
        raw.sede_actual_id !== null && raw.sede_actual_id !== undefined
          ? Number(raw.sede_actual_id)
          : null,
    };
  },

  reserva(raw) {
    return {
      id: Number(raw.id),
      estado: raw.estado ?? 'ACTIVA',
      creado: raw.creado ?? new Date().toISOString(),
      inicio_disponibilidad: raw.inicio_disponibilidad ?? null,
      fecha_limite_retiro: raw.fecha_limite_retiro ?? null,
      socio_id: Number(raw.socio_id),
      libro_id: Number(raw.libro_id),
      creador_id: Number(raw.creador_id ?? 1),
      sede_retiro_id: Number(raw.sede_retiro_id),
      ejemplar_id: raw.ejemplar_id ? Number(raw.ejemplar_id) : null,
    };
  },

  solicitudPrestamo(raw) {
    return {
      id: Number(raw.id),
      tipo: raw.tipo ?? 'LOCAL',
      estado: raw.estado ?? 'APROBADA',
      creada: raw.creada ?? new Date().toISOString(),
      inicio_disponibilidad: raw.inicio_disponibilidad ?? null,
      socio_id: Number(raw.socio_id),
      libro_id: Number(raw.libro_id),
      creador_id: Number(raw.creador_id ?? 1),
      ejemplar_id: raw.ejemplar_id ? Number(raw.ejemplar_id) : null,
      reserva_id: raw.reserva_id ? Number(raw.reserva_id) : null,
      origen_id: Number(raw.origen_id),
      retiro_id: Number(raw.retiro_id),
    };
  },

  prestamo(raw) {
    return {
      id: Number(raw.id),
      vence_fecha: raw.vence_fecha,
      socio_id: raw.socio_id != null ? Number(raw.socio_id) : null,
      ejemplar_id: raw.ejemplar_id != null ? Number(raw.ejemplar_id) : null,
      fecha_devolucion: raw.fecha_devolucion ?? null,
      condicion_devolucion: raw.condicion_devolucion ?? null,
      observaciones_devolucion: raw.observaciones_devolucion ?? '',
      solicitud_id: Number(raw.solicitud_id),
      responsable_entrega_id: Number(raw.responsable_entrega_id ?? 1),
      responsable_devolucion_id: raw.responsable_devolucion_id
        ? Number(raw.responsable_devolucion_id)
        : null,
    };
  },

  remito(raw) {
    return {
      id: Number(raw.id),
      numero: String(raw.numero ?? ''),
      origen_id: Number(raw.origen_id),
      destino_id: Number(raw.destino_id),
      creador_id: Number(raw.creador_id ?? 1),
      estado_actual: raw.estado_actual ?? 'Creado',
      tipo: raw.tipo ?? (String(raw.numero ?? '').toUpperCase().startsWith('RET-') ? 'RETORNO' : 'IDA'),
      detalles: Array.isArray(raw.detalles) ? raw.detalles : [],
      cambios_estado: Array.isArray(raw.cambios_estado) ? raw.cambios_estado : [],
    };
  },
};
