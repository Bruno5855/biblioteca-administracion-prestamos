import { APP_CONFIG } from '../config/appConfig';
import { ApiError, apiClient } from './apiClient';
import { DataAdapters } from './adapters';

<<<<<<< HEAD
const operadorId = APP_CONFIG.OPERADOR_ID;
=======
/**
 * Capa de Servicios (GRASP: Indirección y Fabricación Pura).
 * Abstrae completamente el origen de datos:
 * - Si APP_CONFIG.USE_MOCK_DATA === true: opera sobre el store mock persistido en localStorage.
 * - Si APP_CONFIG.USE_MOCK_DATA === false: consume los endpoints REST del backend FastAPI,
 *   con fallback automático si algún endpoint aún no está implementado en el backend.
 */
function loadMockStore() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage parse error
  }
  const initial = createInitialMockData();
  saveMockStore(initial);
  return initial;
}

function saveMockStore(data) {
  try {
    localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function nextId(collection) {
  if (!collection || collection.length === 0) return 1;
  return Math.max(...collection.map((item) => Number(item.id) || 0)) + 1;
}

async function withFallback(apiFn, mockFn) {
  if (APP_CONFIG.USE_MOCK_DATA) {
    return mockFn();
  }
  try {
    return await apiFn();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      throw err;
    }
    console.warn(
      '[bibliotecaService] Endpoint REST no disponible, usando fallback Mock:',
      err.message
    );
    return mockFn();
  }
}
>>>>>>> origin/develop-usuarios

function operadorActualId() {
  const operator = apiClient.getOperator();
  if (!operator) throw new Error('No hay un operador autenticado.');
  return operator.id;
}

export const bibliotecaService = {
  async loadAllData() {
    const [
      sedes,
      socios,
      libros,
      ejemplares,
      reservas,
      solicitudes_prestamo,
      prestamos,
      remitos,
    ] = await Promise.all([
      apiClient.get('/sedes'),
      apiClient.get('/socios'),
      apiClient.get('/libros'),
      apiClient.get('/ejemplares'),
      apiClient.get('/reservas'),
      apiClient.get('/solicitudes'),
      apiClient.get('/prestamos'),
      apiClient.get('/remitos'),
    ]);

    return {
      sedes: sedes.map(DataAdapters.sede),
      socios: socios.map(DataAdapters.socio),
      libros: libros.map(DataAdapters.libro),
      ejemplares: ejemplares.map(DataAdapters.ejemplar),
      reservas: reservas.map(DataAdapters.reserva),
      solicitudes_prestamo: solicitudes_prestamo.map(
        DataAdapters.solicitudPrestamo
      ),
      prestamos: prestamos.map(DataAdapters.prestamo),
      remitos: remitos.map(DataAdapters.remito),
    };
  },

  async createSede(payload) {
    return apiClient.post('/sedes', payload).then(DataAdapters.sede);
  },

  async updateSede(id, payload) {
    return apiClient.put(`/sedes/${id}`, payload).then(DataAdapters.sede);
  },

  async setSedeActiva(id, activa) {
    const accion = activa ? 'alta' : 'baja';
    return apiClient.patch(`/sedes/${id}/${accion}`).then(DataAdapters.sede);
  },

  async createSocio(payload) {
    return apiClient.post('/socios', payload).then(DataAdapters.socio);
  },

  async updateSocio(id, payload) {
    return apiClient.put(`/socios/${id}`, payload).then(DataAdapters.socio);
  },

  async setSocioActivo(id, activo) {
    const accion = activo ? 'alta' : 'baja';
    return apiClient.patch(`/socios/${id}/${accion}`).then(DataAdapters.socio);
  },

  async createLibro(payload) {
    return apiClient.post('/libros', payload).then(DataAdapters.libro);
  },

  async updateLibro(id, payload) {
    return apiClient.put(`/libros/${id}`, payload).then(DataAdapters.libro);
  },

  async createEjemplar(payload) {
    return apiClient.post('/ejemplares', payload).then(DataAdapters.ejemplar);
  },

  async updateEjemplar(id, payload) {
    return apiClient.put(`/ejemplares/${id}`, payload).then(DataAdapters.ejemplar);
  },

<<<<<<< HEAD
  async createSolicitudYPrestamo(payload) {
    return apiClient.post('/prestamos', {
      ...payload,
      creador_id: operadorId,
    });
  },

  async createSolicitudInterbibliotecaria({
    socio_id,
    ejemplar_id,
    retiro_id,
  }) {
    return apiClient
      .post('/solicitudes', {
        socio_id: Number(socio_id),
        ejemplar_id: Number(ejemplar_id),
        creador_id: operadorId,
        retiro_id: Number(retiro_id),
      })
      .then(DataAdapters.solicitudPrestamo);
  },

  async entregarSolicitudInterbibliotecaria(solicitudId) {
    return apiClient.post(`/prestamos/solicitudes/${solicitudId}/entregar`, {
      responsable_id: operadorId,
    });
  },

  async registrarDevolucion(
    prestamoId,
    { condicion_devolucion, observaciones_devolucion, sede_recepcion_id }
  ) {
    return apiClient.post(`/prestamos/${prestamoId}/devolucion`, {
      sede_recepcion_id: Number(sede_recepcion_id),
      responsable_id: operadorId,
      condicion: condicion_devolucion === 'Dañado' ? 'DAÑADO' : 'APTO',
      observacion: observaciones_devolucion || '',
    });
=======
  // --- SOLICITUDES Y PRÉSTAMOS ---
  async createSolicitudYPrestamo({
    tipo,
    socio_id,
    libro_id,
    ejemplar_id,
    origen_id,
    retiro_id,
    vence_fecha,
    reserva_id = null,
    generarRemito = false,
    numeroRemito = '',
  }) {
    const crearEnMock = () => {
      const db = loadMockStore();
      const now = new Date().toISOString();

      const solicitud = DataAdapters.solicitudPrestamo({
        id: nextId(db.solicitudes_prestamo),
        tipo,
        estado: tipo === 'LOCAL' ? 'ENTREGADA' : 'APROBADA',
        creada: now,
        inicio_disponibilidad: tipo === 'LOCAL' ? now : null,
        socio_id,
        libro_id,
        creador_id: operadorActualId(),
        ejemplar_id,
        reserva_id,
        origen_id,
        retiro_id,
      });
      db.solicitudes_prestamo.unshift(solicitud);

      const prestamo = DataAdapters.prestamo({
        id: nextId(db.prestamos),
        vence_fecha,
        socio_id,
        ejemplar_id,
        fecha_devolucion: null,
        condicion_devolucion: null,
        observaciones_devolucion: '',
        solicitud_id: solicitud.id,
        responsable_entrega_id: operadorActualId(),
        responsable_devolucion_id: null,
      });
      db.prestamos.unshift(prestamo);

      // Marcar ejemplar como no disponible
      db.ejemplares = db.ejemplares.map((e) =>
        e.id === Number(ejemplar_id) ? { ...e, disponible: false } : e
      );

      // Si provenía de una reserva, marcarla como cumplida
      if (reserva_id) {
        db.reservas = db.reservas.map((r) =>
          r.id === Number(reserva_id) ? { ...r, estado: 'CUMPLIDA' } : r
        );
      }

      let remitoCreado = null;
      if (tipo === 'INTERBIBLIOTECARIO' && generarRemito) {
        const remId = nextId(db.remitos);
        const num =
          numeroRemito.trim() ||
          `REM-${new Date().getFullYear()}-${String(remId).padStart(3, '0')}`;
        remitoCreado = DataAdapters.remito({
          id: remId,
          numero: num,
          origen_id,
          destino_id: retiro_id,
          creador_id: operadorActualId(),
          estado_actual: ESTADOS_REMITO.CREADO,
          detalles: [{ id: Date.now(), remito_id: remId, solicitud_id: solicitud.id }],
          cambios_estado: [
            {
              id: Date.now() + 1,
              fecha_hora_inicio: now,
              fecha_hora_fin: null,
              remito_id: remId,
              usuario_id: operadorActualId(),
              estado: ESTADOS_REMITO.CREADO,
            },
          ],
        });
        db.remitos.unshift(remitoCreado);
      }

      saveMockStore(db);
      return { solicitud, prestamo, remitoCreado, db };
    };

    if (APP_CONFIG.USE_MOCK_DATA) return crearEnMock();

    return apiClient.post('/prestamos', {
      tipo,
      socio_id,
      libro_id,
      ejemplar_id,
      origen_id,
      retiro_id,
      vence_fecha,
      creador_id: operadorActualId(),
      reserva_id,
      generarRemito,
      numeroRemito,
    });
  },

  // --- DEVOLUCIONES ---
  async registrarDevolucion(prestamoId, { condicion_devolucion, observaciones_devolucion }) {
    return withFallback(
      () =>
        apiClient.post(`/prestamos/${prestamoId}/devolucion`, {
          condicion_devolucion,
          observaciones_devolucion,
        }),
      () => {
        const db = loadMockStore();
        const now = new Date().toISOString();
        const prestamo = db.prestamos.find((p) => p.id === Number(prestamoId));
        if (!prestamo) throw new Error('Préstamo no encontrado.');

        prestamo.fecha_devolucion = now;
        prestamo.condicion_devolucion = condicion_devolucion;
        prestamo.observaciones_devolucion = observaciones_devolucion || '';
        prestamo.responsable_devolucion_id = operadorActualId();

        const solicitud = db.solicitudes_prestamo.find(
          (s) => s.id === prestamo.solicitud_id
        );
        let ejemplarActualizado = null;
        if (solicitud) {
          solicitud.estado = 'DEVUELTA';
          if (solicitud.ejemplar_id) {
            db.ejemplares = db.ejemplares.map((e) => {
              if (e.id === solicitud.ejemplar_id) {
                ejemplarActualizado = {
                  ...e,
                  disponible: condicion_devolucion !== 'Dañado',
                  condicion: condicion_devolucion,
                  sede_actual_id: solicitud.retiro_id,
                };
                return ejemplarActualizado;
              }
              return e;
            });
          }
        }

        saveMockStore(db);
        return { prestamo, solicitud, ejemplarActualizado, db };
      }
    );
>>>>>>> origin/develop-usuarios
  },

  async createReserva(payload) {
<<<<<<< HEAD
    return apiClient
      .post('/reservas', {
        ...payload,
        creador_id: operadorId,
      })
      .then(DataAdapters.reserva);
=======
    return withFallback(
      () => apiClient.post('/reservas', payload).then(DataAdapters.reserva),
      () => {
        const db = loadMockStore();
        const nueva = DataAdapters.reserva({
          ...payload,
          id: nextId(db.reservas),
          estado: 'ACTIVA',
          creado: new Date().toISOString(),
          inicio_disponibilidad: null,
          creador_id: operadorActualId(),
        });
        db.reservas.unshift(nueva);
        saveMockStore(db);
        return nueva;
      }
    );
>>>>>>> origin/develop-usuarios
  },

  async retirarReserva(id) {
    const reserva = await apiClient.post(`/reservas/${id}/retirar`, {
      responsable_entrega_id: operadorId,
    });
    return { reserva: DataAdapters.reserva(reserva), db: null };
  },

  async cancelarReserva(id) {
    const reserva = await apiClient.post(`/reservas/${id}/cancelar`);
    return { reserva: DataAdapters.reserva(reserva), db: null };
  },

  async createRemito({ numero, origen_id, destino_id, solicitud_ids }) {
<<<<<<< HEAD
    const remito = await apiClient
      .post('/remitos', {
        numero,
        origen_id,
        destino_id,
        creador_id: operadorId,
        solicitud_ids,
      })
      .then(DataAdapters.remito);
    return { remito, db: null };
=======
    return withFallback(
      () =>
        apiClient
          .post('/remitos', { numero, origen_id, destino_id, solicitud_ids })
          .then(DataAdapters.remito),
      () => {
        const db = loadMockStore();
        const now = new Date().toISOString();
        const remId = nextId(db.remitos);
        const remito = DataAdapters.remito({
          id: remId,
          numero: numero.trim(),
          origen_id: Number(origen_id),
          destino_id: Number(destino_id),
          creador_id: operadorActualId(),
          estado_actual: ESTADOS_REMITO.CREADO,
          detalles: solicitud_ids.map((sid, idx) => ({
            id: Date.now() + idx,
            remito_id: remId,
            solicitud_id: Number(sid),
          })),
          cambios_estado: [
            {
              id: Date.now() + 100,
              fecha_hora_inicio: now,
              fecha_hora_fin: null,
              remito_id: remId,
              usuario_id: operadorActualId(),
              estado: ESTADOS_REMITO.CREADO,
            },
          ],
        });
        db.remitos.unshift(remito);
        saveMockStore(db);
        return { remito, db };
      }
    );
>>>>>>> origin/develop-usuarios
  },

  async transitionRemito(remitoId, accion) {
    const endpointPorAccion = {
      empaquetar: 'empaquetar',
      despachar: 'despachar',
      registrar_recepcion: 'registrar-recepcion',
      cancelar: 'cancelar',
    };
    const endpoint = endpointPorAccion[accion];
    if (!endpoint) throw new Error(`Transición de remito no válida: ${accion}`);

<<<<<<< HEAD
    const remito = await apiClient
      .post(`/remitos/${remitoId}/${endpoint}`, {
        usuario_id: operadorId,
      })
      .then(DataAdapters.remito);
    return { remito, db: null };
=======
        if (remito.cambios_estado.length > 0) {
          remito.cambios_estado[remito.cambios_estado.length - 1].fecha_hora_fin = now;
        }
        remito.estado_actual = nuevoEstado;
        remito.cambios_estado.push({
          id: Date.now(),
          fecha_hora_inicio: now,
          fecha_hora_fin: null,
          remito_id: remito.id,
          usuario_id: operadorActualId(),
          estado: nuevoEstado,
        });

        // Actualizar ubicación de ejemplares y estado de solicitudes vinculadas
        const solicitudIds = remito.detalles.map((d) => d.solicitud_id);
        db.solicitudes_prestamo = db.solicitudes_prestamo.map((sol) => {
          if (!solicitudIds.includes(sol.id)) return sol;
          let nuevoEstadoSol = sol.estado;
          if (nuevoEstado === ESTADOS_REMITO.EN_TRANSITO) nuevoEstadoSol = 'EN_TRANSITO';
          if (nuevoEstado === ESTADOS_REMITO.RECIBIDO) nuevoEstadoSol = 'LISTA_RETIRO';
          if (nuevoEstado === ESTADOS_REMITO.CANCELADO) nuevoEstadoSol = 'CANCELADA';
          return {
            ...sol,
            estado: nuevoEstadoSol,
            inicio_disponibilidad:
              nuevoEstado === ESTADOS_REMITO.RECIBIDO ? now : sol.inicio_disponibilidad,
          };
        });

        const ejemplarIds = db.solicitudes_prestamo
          .filter((s) => solicitudIds.includes(s.id) && s.ejemplar_id)
          .map((s) => s.ejemplar_id);

        db.ejemplares = db.ejemplares.map((ej) => {
          if (!ejemplarIds.includes(ej.id)) return ej;
          if (nuevoEstado === ESTADOS_REMITO.EN_TRANSITO) {
            return { ...ej, sede_actual_id: null, disponible: false };
          }
          if (nuevoEstado === ESTADOS_REMITO.RECIBIDO) {
            return { ...ej, sede_actual_id: remito.destino_id, disponible: false };
          }
          if (nuevoEstado === ESTADOS_REMITO.CANCELADO) {
            return { ...ej, sede_actual_id: remito.origen_id, disponible: true };
          }
          return ej;
        });

        saveMockStore(db);
        return { remito, db };
      }
    );
>>>>>>> origin/develop-usuarios
  },
};
