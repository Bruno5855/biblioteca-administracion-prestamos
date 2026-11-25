import { APP_CONFIG } from '../config/appConfig';
import { apiClient } from './apiClient';
import { DataAdapters } from './adapters';

const operadorId = APP_CONFIG.OPERADOR_ID;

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
  },

  async createReserva(payload) {
    return apiClient
      .post('/reservas', {
        ...payload,
        creador_id: operadorId,
      })
      .then(DataAdapters.reserva);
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

    const remito = await apiClient
      .post(`/remitos/${remitoId}/${endpoint}`, {
        usuario_id: operadorId,
      })
      .then(DataAdapters.remito);
    return { remito, db: null };
  },
};
