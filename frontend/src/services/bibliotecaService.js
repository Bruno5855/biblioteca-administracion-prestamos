import { APP_CONFIG } from '../config/appConfig';
import { ApiError, apiClient } from './apiClient';
import { DataAdapters } from './adapters';
import { createInitialMockData } from './mockData';
import { ESTADOS_REMITO } from '../domain/RemitoExpert';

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

function operadorActualId() {
  const operator = apiClient.getOperator();
  if (!operator) throw new Error('No hay un operador autenticado.');
  return operator.id;
}

export const bibliotecaService = {
  async loadAllData() {
    const mockData = loadMockStore();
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
      withFallback(
        () => apiClient.get('/sedes').then((items) => items.map(DataAdapters.sede)),
        () => mockData.sedes
      ),
      withFallback(
        () => apiClient.get('/socios').then((items) => items.map(DataAdapters.socio)),
        () => mockData.socios
      ),
      withFallback(
        () => apiClient.get('/libros').then((items) => items.map(DataAdapters.libro)),
        () => mockData.libros
      ),
      withFallback(
        () =>
          apiClient
            .get('/ejemplares')
            .then((items) => items.map(DataAdapters.ejemplar)),
        () => mockData.ejemplares
      ),
      withFallback(
        () =>
          apiClient.get('/reservas').then((items) => items.map(DataAdapters.reserva)),
        () => mockData.reservas
      ),
      withFallback(
        () =>
          apiClient
            .get('/solicitudes')
            .then((items) => items.map(DataAdapters.solicitudPrestamo)),
        () => mockData.solicitudes_prestamo
      ),
      withFallback(
        () =>
          apiClient
            .get('/prestamos/activos')
            .then((items) => items.map(DataAdapters.prestamo)),
        () => mockData.prestamos
      ),
      withFallback(
        () => apiClient.get('/remitos').then((items) => items.map(DataAdapters.remito)),
        () => mockData.remitos
      ),
    ]);

    return {
      usuarios: mockData.usuarios,
      sedes,
      socios,
      libros,
      ejemplares,
      reservas,
      solicitudes_prestamo,
      prestamos,
      remitos,
    };
  },

  resetMockData() {
    const fresh = createInitialMockData();
    saveMockStore(fresh);
    return fresh;
  },

  // --- SEDES ---
  async createSede(payload) {
    return withFallback(
      () => apiClient.post('/sedes', payload).then(DataAdapters.sede),
      () => {
        const db = loadMockStore();
        const nueva = DataAdapters.sede({
          ...payload,
          id: nextId(db.sedes),
          activa: payload.activa ?? true,
        });
        db.sedes.push(nueva);
        saveMockStore(db);
        return nueva;
      }
    );
  },

  async updateSede(id, payload) {
    return withFallback(
      () => apiClient.put(`/sedes/${id}`, payload).then(DataAdapters.sede),
      () => {
        const db = loadMockStore();
        db.sedes = db.sedes.map((s) =>
          s.id === id ? DataAdapters.sede({ ...s, ...payload, id }) : s
        );
        saveMockStore(db);
        return db.sedes.find((s) => s.id === id);
      }
    );
  },

  async setSedeActiva(id, activa) {
    if (!APP_CONFIG.USE_MOCK_DATA) {
      const accion = activa ? 'alta' : 'baja';
      const sede = await apiClient.patch(`/sedes/${id}/${accion}`);
      return DataAdapters.sede(sede);
    }

    const db = loadMockStore();
    const sede = db.sedes.find((item) => item.id === Number(id));
    if (!sede) throw new Error(`No se encontró la sede ${id} en los datos mock.`);

    sede.activa = activa;
    saveMockStore(db);
    return DataAdapters.sede(sede);
  },

  // --- SOCIOS ---
  async createSocio(payload) {
    return withFallback(
      () => apiClient.post('/socios', payload).then(DataAdapters.socio),
      () => {
        const db = loadMockStore();
        const nuevo = DataAdapters.socio({
          ...payload,
          id: nextId(db.socios),
          activo: payload.activo ?? true,
          fecha_alta: new Date().toISOString(),
        });
        db.socios.push(nuevo);
        saveMockStore(db);
        return nuevo;
      }
    );
  },

  async updateSocio(id, payload) {
    return withFallback(
      () => apiClient.put(`/socios/${id}`, payload).then(DataAdapters.socio),
      () => {
        const db = loadMockStore();
        db.socios = db.socios.map((s) =>
          s.id === id ? DataAdapters.socio({ ...s, ...payload, id }) : s
        );
        saveMockStore(db);
        return db.socios.find((s) => s.id === id);
      }
    );
  },

  async setSocioActivo(id, activo) {
    if (!APP_CONFIG.USE_MOCK_DATA) {
      const accion = activo ? 'alta' : 'baja';
      const socio = await apiClient.patch(`/socios/${id}/${accion}`);
      return DataAdapters.socio(socio);
    }

    const db = loadMockStore();
    const socio = db.socios.find((item) => item.id === Number(id));
    if (!socio) throw new Error(`No se encontró el socio ${id} en los datos mock.`);

    socio.activo = activo;
    saveMockStore(db);
    return DataAdapters.socio(socio);
  },

  // --- LIBROS ---
  async createLibro(payload) {
    return withFallback(
      () => apiClient.post('/libros', payload).then(DataAdapters.libro),
      () => {
        const db = loadMockStore();
        const nuevo = DataAdapters.libro({
          ...payload,
          id: nextId(db.libros),
          activo: payload.activo ?? true,
        });
        db.libros.push(nuevo);
        saveMockStore(db);
        return nuevo;
      }
    );
  },

  async updateLibro(id, payload) {
    return withFallback(
      () => apiClient.put(`/libros/${id}`, payload).then(DataAdapters.libro),
      () => {
        const db = loadMockStore();
        db.libros = db.libros.map((l) =>
          l.id === id ? DataAdapters.libro({ ...l, ...payload, id }) : l
        );
        saveMockStore(db);
        return db.libros.find((l) => l.id === id);
      }
    );
  },

  // --- EJEMPLARES ---
  async createEjemplar(payload) {
    return withFallback(
      () => apiClient.post('/ejemplares', payload).then(DataAdapters.ejemplar),
      () => {
        const db = loadMockStore();
        const nuevo = DataAdapters.ejemplar({
          ...payload,
          id: nextId(db.ejemplares),
          activo: payload.activo ?? true,
          disponible: payload.disponible ?? true,
          sede_actual_id: payload.sede_actual_id ?? payload.sede_propietaria_id,
        });
        db.ejemplares.push(nuevo);
        saveMockStore(db);
        return nuevo;
      }
    );
  },

  async updateEjemplar(id, payload) {
    return withFallback(
      () => apiClient.put(`/ejemplares/${id}`, payload).then(DataAdapters.ejemplar),
      () => {
        const db = loadMockStore();
        db.ejemplares = db.ejemplares.map((e) =>
          e.id === id ? DataAdapters.ejemplar({ ...e, ...payload, id }) : e
        );
        saveMockStore(db);
        return db.ejemplares.find((e) => e.id === id);
      }
    );
  },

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
  },

  // --- RESERVAS ---
  async createReserva(payload) {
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
  },

  async updateReservaEstado(id, estado) {
    return withFallback(
      () => apiClient.patch(`/reservas/${id}`, { estado }).then(DataAdapters.reserva),
      () => {
        const db = loadMockStore();
        db.reservas = db.reservas.map((r) =>
          r.id === Number(id)
            ? {
                ...r,
                estado,
                inicio_disponibilidad:
                  estado === 'CUMPLIDA' && !r.inicio_disponibilidad
                    ? new Date().toISOString()
                    : r.inicio_disponibilidad,
              }
            : r
        );
        saveMockStore(db);
        return db.reservas.find((r) => r.id === Number(id));
      }
    );
  },

  // --- REMITOS ---
  async createRemito({ numero, origen_id, destino_id, solicitud_ids }) {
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
  },

  async transitionRemito(remitoId, nuevoEstado) {
    return withFallback(
      () =>
        apiClient
          .post(`/remitos/${remitoId}/transicion`, { estado: nuevoEstado })
          .then(DataAdapters.remito),
      () => {
        const db = loadMockStore();
        const now = new Date().toISOString();
        const remito = db.remitos.find((r) => r.id === Number(remitoId));
        if (!remito) throw new Error('Remito no encontrado.');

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
  },
};
