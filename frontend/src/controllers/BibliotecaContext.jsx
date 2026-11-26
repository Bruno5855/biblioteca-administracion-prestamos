import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { bibliotecaService } from '../services/bibliotecaService';
import { bibliotecaEventBus, DOMAIN_EVENTS } from '../patterns/observer';
import { RedExpert } from '../domain/RedExpert';
import { CatalogoExpert } from '../domain/CatalogoExpert';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { RemitoExpert } from '../domain/RemitoExpert';

const BibliotecaContext = createContext(null);

function operationError(error, defaultMessage) {
  return error instanceof Error ? error.message : defaultMessage;
}

/**
 * GRASP Controller centralizado de la aplicación.
 * Coordina las acciones de usuario de los 9 módulos, invoca a los Expertos en la Información
 * para validar reglas de negocio, delega persistencia a la capa de servicios y dispara
 * eventos en el Subject (bibliotecaEventBus) para notificar a los Observadores concretos.
 */
export function BibliotecaProvider({ children }) {
  const [data, setData] = useState({
    sedes: [],
    socios: [],
    libros: [],
    ejemplares: [],
    reservas: [],
    solicitudes_prestamo: [],
    prestamos: [],
    remitos: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const reloadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const loaded = await bibliotecaService.loadAllData();
      setData(loaded);

      // Disparar alerta inicial en el Subject si existen préstamos vencidos
      const vencidos = (loaded.prestamos || []).filter((p) =>
        PrestamoExpert.estaVencido(p)
      );
      if (vencidos.length > 0) {
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.PRESTAMO_VENCIDO_ALERTA,
          severity: 'warning',
          title: `${vencidos.length} préstamo(s) vencido(s) detectado(s)`,
          message:
            'Revise el módulo de Devoluciones o Reportes para regularizar los préstamos vencidos.',
          entityRef: 'PRESTAMOS',
          payload: { cantidad: vencidos.length },
        });
      }
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'No se pudieron cargar los datos del backend.'
      );
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadData().catch(() => {});
  }, [reloadData]);

  // --- Mapas de acceso rápido ---
  const maps = useMemo(() => {
    const sedeById = new Map(data.sedes.map((s) => [s.id, s]));
    const socioById = new Map(data.socios.map((s) => [s.id, s]));
    const libroById = new Map(data.libros.map((l) => [l.id, l]));
    const ejemplarById = new Map(data.ejemplares.map((e) => [e.id, e]));
    const solicitudById = new Map(data.solicitudes_prestamo.map((s) => [s.id, s]));
    return {
      sedeById,
      socioById,
      libroById,
      ejemplarById,
      solicitudById,
    };
  }, [data]);

  // --- MÓDULO 1: SEDES ---
  const saveSede = useCallback(
    async (form, editingId = null) => {
      const validacion = RedExpert.validarSede(form, data.sedes, editingId);
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      try {
        if (editingId) {
          const updated = await bibliotecaService.updateSede(editingId, form);
          setData((prev) => ({
            ...prev,
            sedes: prev.sedes.map((s) => (s.id === editingId ? updated : s)),
          }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.SEDE_ESTADO_CAMBIADO,
            severity: 'info',
            title: 'Sede actualizada',
            message: `Se actualizaron los datos de "${updated.nombre}".`,
            entityRef: `SEDE-${updated.id}`,
          });
        } else {
          const created = await bibliotecaService.createSede(form);
          setData((prev) => ({ ...prev, sedes: [...prev.sedes, created] }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.SEDE_ESTADO_CAMBIADO,
            severity: 'success',
            title: 'Nueva sede incorporada',
            message: `"${created.nombre}" se agregó a la red de bibliotecas.`,
            entityRef: `SEDE-${created.id}`,
          });
        }
      } catch (error) {
        return {
          ok: false,
          errores: [operationError(error, 'No se pudo guardar la sede.')],
        };
      }
      return { ok: true, errores: [] };
    },
    [data.sedes]
  );

  const toggleSedeActiva = useCallback(
    async (sede) => {
      let updated;
      try {
        updated = await bibliotecaService.setSedeActiva(
          sede.id,
          !sede.activa
        );
      } catch (error) {
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.SISTEMA_INFO,
          severity: 'error',
          title: 'No se pudo actualizar la sede',
          message: error.message,
          entityRef: `SEDE-${sede.id}`,
        });
        return;
      }

      setData((prev) => ({
        ...prev,
        sedes: prev.sedes.map((s) => (s.id === sede.id ? updated : s)),
      }));
      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.SEDE_ESTADO_CAMBIADO,
        severity: updated.activa ? 'success' : 'warning',
        title: updated.activa ? 'Sede reactivada' : 'Sede dada de baja lógica',
        message: updated.activa
          ? `"${updated.nombre}" vuelve a estar operativa para préstamos y envíos.`
          : `"${updated.nombre}" fue dada de baja. Se bloquearon nuevos préstamos, reservas y envíos.`,
        entityRef: `SEDE-${updated.id}`,
      });
    },
    []
  );

  // --- MÓDULO 2: SOCIOS ---
  const saveSocio = useCallback(
    async (form, editingId = null) => {
      const validacion = RedExpert.validarSocio(form, data.socios, editingId);
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      try {
        if (editingId) {
          const updated = await bibliotecaService.updateSocio(editingId, form);
          setData((prev) => ({
            ...prev,
            socios: prev.socios.map((s) => (s.id === editingId ? updated : s)),
          }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.SOCIO_ESTADO_CAMBIADO,
            severity: 'info',
            title: 'Socio actualizado',
            message: `Datos actualizados para ${updated.nombre} ${updated.apellido} (DNI ${updated.dni}).`,
            entityRef: `SOCIO-${updated.id}`,
          });
        } else {
          const created = await bibliotecaService.createSocio(form);
          setData((prev) => ({ ...prev, socios: [created, ...prev.socios] }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.SOCIO_ESTADO_CAMBIADO,
            severity: 'success',
            title: 'Socio registrado',
            message: `${created.nombre} ${created.apellido} (DNI ${created.dni}) habilitado en la red.`,
            entityRef: `SOCIO-${created.id}`,
          });
        }
      } catch (error) {
        return {
          ok: false,
          errores: [operationError(error, 'No se pudo guardar el socio.')],
        };
      }
      return { ok: true, errores: [] };
    },
    [data.socios]
  );

  const toggleSocioActivo = useCallback(async (socio) => {
    let updated;
    try {
      updated = await bibliotecaService.setSocioActivo(
        socio.id,
        !socio.activo
      );
    } catch (error) {
      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.SISTEMA_INFO,
        severity: 'error',
        title: 'No se pudo actualizar el socio',
        message: error.message,
        entityRef: `SOCIO-${socio.id}`,
      });
      return;
    }

    setData((prev) => ({
      ...prev,
      socios: prev.socios.map((s) => (s.id === socio.id ? updated : s)),
    }));
    bibliotecaEventBus.notify({
      type: DOMAIN_EVENTS.SOCIO_ESTADO_CAMBIADO,
      severity: updated.activo ? 'success' : 'warning',
      title: updated.activo ? 'Socio habilitado' : 'Socio inhabilitado',
      message: `${updated.nombre} ${updated.apellido} ahora está ${
        updated.activo ? 'HABILITADO' : 'INHABILITADO'
      } para préstamos y reservas.`,
      entityRef: `SOCIO-${updated.id}`,
    });
  }, []);

  // --- MÓDULO 3: CATÁLOGO Y EJEMPLARES ---
  const saveLibro = useCallback(
    async (form, editingId = null) => {
      const validacion = CatalogoExpert.validarLibro(form, data.libros, editingId);
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      try {
        if (editingId) {
          const updated = await bibliotecaService.updateLibro(editingId, form);
          setData((prev) => ({
            ...prev,
            libros: prev.libros.map((l) => (l.id === editingId ? updated : l)),
          }));
        } else {
          const created = await bibliotecaService.createLibro(form);
          setData((prev) => ({ ...prev, libros: [created, ...prev.libros] }));
        }
      } catch (error) {
        return {
          ok: false,
          errores: [operationError(error, 'No se pudo guardar el libro.')],
        };
      }
      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.SISTEMA_INFO,
        severity: 'success',
        title: editingId ? 'Libro actualizado' : 'Libro agregado al catálogo',
        message: `"${form.titulo}" (ISBN ${form.isbn}).`,
      });
      return { ok: true, errores: [] };
    },
    [data.libros]
  );

  const saveEjemplar = useCallback(
    async (form, editingId = null) => {
      const validacion = CatalogoExpert.validarEjemplar(
        form,
        data.ejemplares,
        data.sedes,
        editingId
      );
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      try {
        if (editingId) {
          const updated = await bibliotecaService.updateEjemplar(editingId, form);
          setData((prev) => ({
            ...prev,
            ejemplares: prev.ejemplares.map((e) => (e.id === editingId ? updated : e)),
          }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.EJEMPLAR_DISPONIBILIDAD_CAMBIADA,
            severity: 'info',
            title: 'Ejemplar actualizado',
            message: `Ejemplar ${updated.codigo} actualizado (${
              updated.disponible ? 'Disponible' : 'No disponible'
            }).`,
            entityRef: updated.codigo,
          });
        } else {
          const created = await bibliotecaService.createEjemplar(form);
          setData((prev) => ({ ...prev, ejemplares: [created, ...prev.ejemplares] }));
          bibliotecaEventBus.notify({
            type: DOMAIN_EVENTS.EJEMPLAR_DISPONIBILIDAD_CAMBIADA,
            severity: 'success',
            title: 'Nuevo ejemplar físico registrado',
            message: `Código ${created.codigo} incorporado a ${
              maps.sedeById.get(created.sede_propietaria_id)?.nombre || 'Sede'
            }.`,
            entityRef: created.codigo,
          });
        }
      } catch (error) {
        return {
          ok: false,
          errores: [operationError(error, 'No se pudo guardar el ejemplar.')],
        };
      }
      return { ok: true, errores: [] };
    },
    [data.ejemplares, data.sedes, maps.sedeById]
  );

  // --- MÓDULO 4: SOLICITUDES Y PRÉSTAMOS ---
  const registrarPrestamo = useCallback(
    async (form) => {
      if (form.tipo !== 'LOCAL') {
        return {
          ok: false,
          errores: [
            'Las solicitudes interbibliotecarias se registran sin crear un préstamo.',
          ],
        };
      }
      const socio = maps.socioById.get(Number(form.socio_id));
      const ejemplar = maps.ejemplarById.get(Number(form.ejemplar_id));
      const sedeOrigen = maps.sedeById.get(Number(form.origen_id));
      const sedeRetiro = maps.sedeById.get(
        Number(form.tipo === 'LOCAL' ? form.origen_id : form.retiro_id)
      );

      const validacion = PrestamoExpert.validarSolicitudPrestamo({
        tipo: form.tipo,
        socio,
        ejemplar,
        sedeOrigen,
        sedeRetiro,
        venceFecha: form.vence_fecha,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      let result;
      try {
        result = await bibliotecaService.createSolicitudYPrestamo({
          tipo: form.tipo,
          socio_id: socio.id,
          libro_id: ejemplar.libro_id,
          ejemplar_id: ejemplar.id,
          origen_id: sedeOrigen.id,
          retiro_id: sedeRetiro.id,
          vence_fecha: form.vence_fecha,
          reserva_id: form.reserva_id || null,
        });
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo registrar el préstamo.',
          ],
        };
      }

      if (result.db) {
        setData(result.db);
      } else {
        await reloadData();
      }

      const libro = maps.libroById.get(ejemplar.libro_id);

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.PRESTAMO_CREADO,
        severity: 'success',
        title: 'Préstamo local registrado',
        message: `"${libro?.titulo}" (${ejemplar.codigo}) asignado a ${socio.nombre} ${socio.apellido}. Vence: ${form.vence_fecha}.`,
        entityRef: `PREST-${result.prestamo.id}`,
      });

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.EJEMPLAR_DISPONIBILIDAD_CAMBIADA,
        severity: 'info',
        title: 'Disponibilidad actualizada',
        message: `El ejemplar ${ejemplar.codigo} pasó a estado NO DISPONIBLE.`,
        entityRef: ejemplar.codigo,
      });

      return { ok: true, errores: [] };
    },
    [maps, reloadData]
  );

  const registrarSolicitudInterbibliotecaria = useCallback(
    async (form) => {
      const socio = maps.socioById.get(Number(form.socio_id));
      const ejemplar = maps.ejemplarById.get(Number(form.ejemplar_id));
      const sedeOrigen = maps.sedeById.get(Number(form.origen_id));
      const sedeRetiro = maps.sedeById.get(Number(form.retiro_id));

      const validacion = PrestamoExpert.validarSolicitudPrestamo({
        tipo: 'INTERBIBLIOTECARIO',
        socio,
        ejemplar,
        sedeOrigen,
        sedeRetiro,
        venceFecha: null,
      });
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      let solicitud;
      try {
        solicitud = await bibliotecaService.createSolicitudInterbibliotecaria({
          socio_id: socio.id,
          ejemplar_id: ejemplar.id,
          retiro_id: sedeRetiro.id,
        });
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo registrar la solicitud interbibliotecaria.',
          ],
        };
      }

      if (solicitud.db) setData(solicitud.db);
      else await reloadData();

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.SISTEMA_INFO,
        severity: 'success',
        title: `Solicitud interbibliotecaria #${solicitud.id} registrada`,
        message: `El ejemplar ${ejemplar.codigo} debe trasladarse desde ${sedeOrigen.nombre} hasta ${sedeRetiro.nombre}.`,
        entityRef: `SOL-${solicitud.id}`,
      });
      return { ok: true, errores: [] };
    },
    [maps, reloadData]
  );

  const entregarSolicitudInterbibliotecaria = useCallback(
    async (solicitud) => {
      try {
        const prestamo =
          await bibliotecaService.entregarSolicitudInterbibliotecaria(
            solicitud.id
          );
        if (prestamo.db) setData(prestamo.db);
        else await reloadData();

        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.PRESTAMO_CREADO,
          severity: 'success',
          title: `Préstamo #${prestamo.id} entregado`,
          message: `Solicitud #${solicitud.id} entregada. Vence: ${prestamo.vence_fecha}.`,
          entityRef: `PREST-${prestamo.id}`,
        });
        return { ok: true, errores: [] };
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo entregar el ejemplar.',
          ],
        };
      }
    },
    [reloadData]
  );

  // --- MÓDULO 5: REMITOS ---
  const crearRemito = useCallback(
    async ({ numero, solicitud_ids }) => {
      const solicitudIds = (solicitud_ids || []).map(Number);
      if (solicitudIds.length === 0) {
        return {
          ok: false,
          errores: ['Debe asociar al menos una solicitud interbibliotecaria al remito.'],
        };
      }

      const solicitudes = solicitudIds.map((id) =>
        maps.solicitudById.get(id)
      );
      if (solicitudes.some((solicitud) => !solicitud)) {
        return {
          ok: false,
          errores: ['Una o más solicitudes seleccionadas ya no están disponibles.'],
        };
      }

      const primeraSolicitud = solicitudes[0];
      const mismaRuta = solicitudes.every(
        (solicitud) =>
          solicitud.tipo === 'INTERBIBLIOTECARIO' &&
          solicitud.estado === 'PENDIENTE_TRASLADO' &&
          solicitud.origen_id === primeraSolicitud.origen_id &&
          solicitud.retiro_id === primeraSolicitud.retiro_id
      );
      if (!mismaRuta) {
        return {
          ok: false,
          errores: [
            'Todas las solicitudes del remito deben estar pendientes y compartir la misma ruta.',
          ],
        };
      }

      const yaAsignada = solicitudIds.some((solicitudId) =>
        data.remitos.some((remito) =>
          remito.detalles.some(
            (detalle) => detalle.solicitud_id === solicitudId
          )
        )
      );
      if (yaAsignada) {
        return {
          ok: false,
          errores: ['Una solicitud seleccionada ya pertenece a otro remito.'],
        };
      }

      const origenSede = maps.sedeById.get(primeraSolicitud.origen_id);
      const destinoSede = maps.sedeById.get(primeraSolicitud.retiro_id);

      const validacion = RemitoExpert.validarCreacionRemito({
        numero,
        origenSede,
        destinoSede,
        remitosExistentes: data.remitos,
        solicitudesSeleccionadas: solicitudIds,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      let result;
      try {
        result = await bibliotecaService.createRemito({
          numero,
          origen_id: origenSede.id,
          destino_id: destinoSede.id,
          solicitud_ids: solicitudIds,
        });
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error ? error.message : 'No se pudo crear el remito.',
          ],
        };
      }

      if (result.db) setData(result.db);
      else await reloadData();

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.REMITO_CREADO,
        severity: 'success',
        title: `Remito ${result.remito.numero} creado`,
        message: `Ruta ${origenSede.nombre} → ${destinoSede.nombre} con ${solicitudIds.length} solicitud(es).`,
        entityRef: result.remito.numero,
      });

      return { ok: true, errores: [] };
    },
    [data.remitos, maps.sedeById, maps.solicitudById, reloadData]
  );

  const transicionarRemito = useCallback(
    async (remito, accion) => {
      const origenSede = maps.sedeById.get(remito.origen_id);
      const destinoSede = maps.sedeById.get(remito.destino_id);

      if (accion !== 'cancelar' && (!origenSede?.activa || !destinoSede?.activa)) {
        const msg =
          'Operación bloqueada: No se puede avanzar un remito cuya sede de origen o destino está dada de baja.';
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.SISTEMA_INFO,
          severity: 'error',
          title: 'Transición bloqueada',
          message: msg,
          entityRef: remito.numero,
        });
        return { ok: false, errores: [msg] };
      }

      const siguienteEstado = RemitoExpert.obtenerSiguienteEstado(
        remito.estado_actual,
        accion
      );
      if (!siguienteEstado) {
        return {
          ok: false,
          errores: [
            `Transición "${accion}" no permitida desde el estado "${remito.estado_actual}".`,
          ],
        };
      }

      let result;
      try {
        result = await bibliotecaService.transitionRemito(remito.id, accion);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'No se pudo actualizar el estado del remito.';
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.SISTEMA_INFO,
          severity: 'error',
          title: 'No se pudo cambiar el remito',
          message,
          entityRef: remito.numero,
        });
        return { ok: false, errores: [message] };
      }
      if (result.db) setData(result.db);
      else await reloadData();

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.REMITO_ESTADO_CAMBIADO,
        severity:
          siguienteEstado === 'Cancelado'
            ? 'warning'
            : siguienteEstado === 'Recibido'
            ? 'success'
            : 'info',
        title: `Remito ${remito.numero}: ${RemitoExpert.obtenerEtiquetaEstado(
          siguienteEstado
        )}`,
        message: `Estado actualizado de "${remito.estado_actual}" a "${siguienteEstado}" (${origenSede?.nombre} → ${destinoSede?.nombre}).`,
        entityRef: remito.numero,
        payload: {
          remitoId: remito.id,
          anterior: remito.estado_actual,
          nuevo: siguienteEstado,
        },
      });

      return { ok: true, errores: [] };
    },
    [maps.sedeById, reloadData]
  );

  // --- MÓDULO 7: RESERVAS ---
  const crearReserva = useCallback(
    async ({ socio_id, libro_id, sede_retiro_id }) => {
      const socio = maps.socioById.get(Number(socio_id));
      const libro = maps.libroById.get(Number(libro_id));
      const sedeRetiro = maps.sedeById.get(Number(sede_retiro_id));

      const validacion = RedExpert.validarReserva({
        socio,
        libro,
        sedeRetiro,
        reservasExistentes: data.reservas,
        solicitudesExistentes: data.solicitudes_prestamo,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      let created;
      try {
        created = await bibliotecaService.createReserva({
          socio_id: socio.id,
          libro_id: libro.id,
          sede_retiro_id: sedeRetiro.id,
        });
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo registrar la reserva.',
          ],
        };
      }

      if (created.db) setData(created.db);
      else await reloadData();

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.RESERVA_ACTUALIZADA,
        severity: 'success',
        title: 'Reserva registrada',
        message: `${socio.nombre} ${socio.apellido} reservó "${libro.titulo}" para retiro en ${sedeRetiro.nombre}.`,
        entityRef: `RES-${created.id}`,
      });

      return { ok: true, errores: [] };
    },
    [data.reservas, data.solicitudes_prestamo, maps, reloadData]
  );

  const retirarReserva = useCallback(
    async (reserva) => {
      try {
        const result = await bibliotecaService.retirarReserva(reserva.id);
        if (result.db) setData(result.db);
        else await reloadData();
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.RESERVA_ACTUALIZADA,
          severity: 'success',
          title: `Reserva #${reserva.id} atendida`,
          message: 'Se creó el préstamo local vinculado a la reserva.',
          entityRef: `RES-${reserva.id}`,
        });
        return { ok: true, errores: [] };
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo retirar la reserva.',
          ],
        };
      }
    },
    [reloadData]
  );

  const cancelarReserva = useCallback(
    async (reserva) => {
      try {
        const result = await bibliotecaService.cancelarReserva(reserva.id);
        if (result.db) setData(result.db);
        else await reloadData();
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.RESERVA_ACTUALIZADA,
          severity: 'warning',
          title: `Reserva #${reserva.id} cancelada`,
          message: 'La reserva fue cancelada y el ejemplar quedó disponible.',
          entityRef: `RES-${reserva.id}`,
        });
        return { ok: true, errores: [] };
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo cancelar la reserva.',
          ],
        };
      }
    },
    [reloadData]
  );

  // --- MÓDULO 8: DEVOLUCIONES ---
  const registrarDevolucion = useCallback(
    async (prestamoId, { condicion_devolucion, observaciones_devolucion }) => {
      const prestamo = data.prestamos.find((p) => p.id === Number(prestamoId));
      const solicitud = data.solicitudes_prestamo.find(
        (item) => item.id === prestamo?.solicitud_id
      );
      const socio = data.socios.find((item) => item.id === solicitud?.socio_id);
      const validacion = PrestamoExpert.validarDevolucion({
        prestamo,
        condicionDevolucion: condicion_devolucion,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      let result;
      try {
        result = await bibliotecaService.registrarDevolucion(prestamoId, {
          condicion_devolucion,
          observaciones_devolucion,
          sede_recepcion_id: solicitud?.retiro_id,
        });
      } catch (error) {
        return {
          ok: false,
          errores: [
            error instanceof Error
              ? error.message
              : 'No se pudo registrar la devolución.',
          ],
        };
      }

      if (result.db) setData(result.db);
      else await reloadData();

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.PRESTAMO_DEVUELTO,
        severity: condicion_devolucion === 'Dañado' ? 'warning' : 'success',
        title: `Devolución registrada (Préstamo #${prestamo.id})`,
        message:
          condicion_devolucion === 'Dañado'
            ? `Condición: ${condicion_devolucion}. El socio quedó inhabilitado para préstamos y reservas.`
            : `Condición: ${condicion_devolucion}.`,
        entityRef: `PREST-${prestamo.id}`,
      });

      if (condicion_devolucion === 'Dañado' && socio?.activo) {
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.SOCIO_ESTADO_CAMBIADO,
          severity: 'warning',
          title: 'Socio inhabilitado por devolución dañada',
          message: `${socio.nombre} ${socio.apellido} ahora está INHABILITADO para préstamos y reservas.`,
          entityRef: `SOCIO-${socio.id}`,
        });
      }

      if (result.ejemplarActualizado) {
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.EJEMPLAR_DISPONIBILIDAD_CAMBIADA,
          severity: 'info',
          title: `Ejemplar ${result.ejemplarActualizado.codigo} actualizado`,
          message: result.ejemplarActualizado.disponible
            ? 'Vuelve a estar DISPONIBLE en inventario.'
            : 'Marcado NO DISPONIBLE por daño reportado.',
          entityRef: result.ejemplarActualizado.codigo,
        });
      }

      return { ok: true, errores: [] };
    },
    [data.prestamos, data.socios, data.solicitudes_prestamo, reloadData]
  );

  const value = useMemo(
    () => ({
      data,
      maps,
      loading,
      loadError,
      reloadData,
      saveSede,
      toggleSedeActiva,
      saveSocio,
      toggleSocioActivo,
      saveLibro,
      saveEjemplar,
      registrarPrestamo,
      registrarSolicitudInterbibliotecaria,
      entregarSolicitudInterbibliotecaria,
      crearRemito,
      transicionarRemito,
      crearReserva,
      retirarReserva,
      cancelarReserva,
      registrarDevolucion,
    }),
    [
      data,
      maps,
      loading,
      loadError,
      reloadData,
      saveSede,
      toggleSedeActiva,
      saveSocio,
      toggleSocioActivo,
      saveLibro,
      saveEjemplar,
      registrarPrestamo,
      registrarSolicitudInterbibliotecaria,
      entregarSolicitudInterbibliotecaria,
      crearRemito,
      transicionarRemito,
      crearReserva,
      retirarReserva,
      cancelarReserva,
      registrarDevolucion,
    ]
  );

  return (
    <BibliotecaContext.Provider value={value}>
      {children}
    </BibliotecaContext.Provider>
  );
}

export function useBibliotecaController() {
  const ctx = useContext(BibliotecaContext);
  if (!ctx) {
    throw new Error('useBibliotecaController debe usarse dentro de BibliotecaProvider.');
  }
  return ctx;
}
