import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { bibliotecaService } from '../services/bibliotecaService';
import { bibliotecaEventBus, DOMAIN_EVENTS } from '../patterns/observer';
import { RedExpert } from '../domain/RedExpert';
import { CatalogoExpert } from '../domain/CatalogoExpert';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { RemitoExpert } from '../domain/RemitoExpert';

const BibliotecaContext = createContext(null);

/**
 * GRASP Controller centralizado de la aplicación.
 * Coordina las acciones de usuario de los 9 módulos, invoca a los Expertos en la Información
 * para validar reglas de negocio, delega persistencia a la capa de servicios y dispara
 * eventos en el Subject (bibliotecaEventBus) para notificar a los Observadores concretos.
 */
export function BibliotecaProvider({ children }) {
  const [data, setData] = useState({
    usuarios: [],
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

  const reloadData = useCallback(async () => {
    setLoading(true);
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
            'Revise el módulo de Devoluciones o Reportes para gestionar los atrasos y multas acumuladas.',
          entityRef: 'PRESTAMOS',
          payload: { cantidad: vencidos.length },
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadData();
  }, [reloadData]);

  // --- Mapas de acceso rápido ---
  const maps = useMemo(() => {
    const sedeById = new Map(data.sedes.map((s) => [s.id, s]));
    const socioById = new Map(data.socios.map((s) => [s.id, s]));
    const libroById = new Map(data.libros.map((l) => [l.id, l]));
    const ejemplarById = new Map(data.ejemplares.map((e) => [e.id, e]));
    const solicitudById = new Map(data.solicitudes_prestamo.map((s) => [s.id, s]));
    const usuarioById = new Map(data.usuarios.map((u) => [u.id, u]));
    return {
      sedeById,
      socioById,
      libroById,
      ejemplarById,
      solicitudById,
      usuarioById,
    };
  }, [data]);

  // --- MÓDULO 1: SEDES ---
  const saveSede = useCallback(
    async (form, editingId = null) => {
      const validacion = RedExpert.validarSede(form, data.sedes, editingId);
      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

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
      return { ok: true, errores: [] };
    },
    [data.ejemplares, data.sedes, maps.sedeById]
  );

  // --- MÓDULO 4: SOLICITUDES Y PRÉSTAMOS ---
  const registrarPrestamo = useCallback(
    async (form) => {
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

      if (form.tipo === 'INTERBIBLIOTECARIO' && form.generarRemito && form.numeroRemito?.trim()) {
        const dupRem = data.remitos.some(
          (r) => r.numero.toLowerCase() === form.numeroRemito.trim().toLowerCase()
        );
        if (dupRem) {
          return {
            ok: false,
            errores: [`Ya existe un remito con el número "${form.numeroRemito.trim()}".`],
          };
        }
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
          generarRemito: Boolean(form.generarRemito),
          numeroRemito: form.numeroRemito || '',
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
        title: `Préstamo ${form.tipo === 'LOCAL' ? 'Local' : 'Interbibliotecario'} registrado`,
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

      if (result.remitoCreado) {
        bibliotecaEventBus.notify({
          type: DOMAIN_EVENTS.REMITO_CREADO,
          severity: 'info',
          title: `Remito ${result.remitoCreado.numero} generado`,
          message: `Envío interbibliotecario creado: ${sedeOrigen.nombre} → ${sedeRetiro.nombre}.`,
          entityRef: result.remitoCreado.numero,
        });
      }

      return { ok: true, errores: [] };
    },
    [data.remitos, maps, reloadData]
  );

  // --- MÓDULO 5: REMITOS ---
  const crearRemito = useCallback(
    async ({ numero, origen_id, destino_id, solicitud_ids }) => {
      const origenSede = maps.sedeById.get(Number(origen_id));
      const destinoSede = maps.sedeById.get(Number(destino_id));

      const validacion = RemitoExpert.validarCreacionRemito({
        numero,
        origenSede,
        destinoSede,
        remitosExistentes: data.remitos,
        solicitudesSeleccionadas: solicitud_ids,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      const result = await bibliotecaService.createRemito({
        numero,
        origen_id: origenSede.id,
        destino_id: destinoSede.id,
        solicitud_ids,
      });

      if (result.db) setData(result.db);

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.REMITO_CREADO,
        severity: 'success',
        title: `Remito ${result.remito.numero} creado`,
        message: `Ruta ${origenSede.nombre} → ${destinoSede.nombre} con ${solicitud_ids.length} solicitud(es).`,
        entityRef: result.remito.numero,
      });

      return { ok: true, errores: [] };
    },
    [data.remitos, maps.sedeById]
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

      const result = await bibliotecaService.transitionRemito(
        remito.id,
        siguienteEstado
      );
      if (result.db) setData(result.db);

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
    [maps.sedeById]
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
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      const created = await bibliotecaService.createReserva({
        socio_id: socio.id,
        libro_id: libro.id,
        sede_retiro_id: sedeRetiro.id,
      });

      setData((prev) => ({ ...prev, reservas: [created, ...prev.reservas] }));

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.RESERVA_ACTUALIZADA,
        severity: 'success',
        title: 'Reserva registrada',
        message: `${socio.nombre} ${socio.apellido} reservó "${libro.titulo}" para retiro en ${sedeRetiro.nombre}.`,
        entityRef: `RES-${created.id}`,
      });

      return { ok: true, errores: [] };
    },
    [data.reservas, maps]
  );

  const actualizarEstadoReserva = useCallback(
    async (reserva, nuevoEstado) => {
      if (nuevoEstado === 'CUMPLIDA') {
        const sedeRetiro = maps.sedeById.get(reserva.sede_retiro_id);
        const socio = maps.socioById.get(reserva.socio_id);
        if (!sedeRetiro?.activa) {
          return {
            ok: false,
            errores: [
              `Bloqueado: La sede de retiro "${sedeRetiro?.nombre}" está dada de baja.`,
            ],
          };
        }
        if (!socio?.activo) {
          return {
            ok: false,
            errores: ['Bloqueado: El socio se encuentra inhabilitado.'],
          };
        }
      }

      const updated = await bibliotecaService.updateReservaEstado(
        reserva.id,
        nuevoEstado
      );
      setData((prev) => ({
        ...prev,
        reservas: prev.reservas.map((r) => (r.id === reserva.id ? updated : r)),
      }));

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.RESERVA_ACTUALIZADA,
        severity: nuevoEstado === 'CANCELADA' ? 'warning' : 'success',
        title: `Reserva #${reserva.id} ${nuevoEstado}`,
        message: `La reserva del libro "${
          maps.libroById.get(reserva.libro_id)?.titulo || ''
        }" cambió a estado ${nuevoEstado}.`,
        entityRef: `RES-${reserva.id}`,
      });

      return { ok: true, errores: [] };
    },
    [maps]
  );

  // --- MÓDULO 8: DEVOLUCIONES ---
  const registrarDevolucion = useCallback(
    async (prestamoId, { condicion_devolucion, observaciones_devolucion }) => {
      const prestamo = data.prestamos.find((p) => p.id === Number(prestamoId));
      const validacion = PrestamoExpert.validarDevolucion({
        prestamo,
        condicionDevolucion: condicion_devolucion,
      });

      if (!validacion.valido) {
        return { ok: false, errores: validacion.errores };
      }

      const result = await bibliotecaService.registrarDevolucion(prestamoId, {
        condicion_devolucion,
        observaciones_devolucion,
      });

      if (result.db) setData(result.db);

      const multas = PrestamoExpert.calcularMulta(prestamo);

      bibliotecaEventBus.notify({
        type: DOMAIN_EVENTS.PRESTAMO_DEVUELTO,
        severity: condicion_devolucion === 'Dañado' ? 'warning' : 'success',
        title: `Devolución registrada (Préstamo #${prestamo.id})`,
        message: `Condición: ${condicion_devolucion}.${
          multas > 0 ? ` Multa calculada por atraso: $${multas}.` : ' Sin atraso.'
        }`,
        entityRef: `PREST-${prestamo.id}`,
      });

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
    [data.prestamos]
  );

  const resetDemoData = useCallback(() => {
    const fresh = bibliotecaService.resetMockData();
    setData(fresh);
    bibliotecaEventBus.notify({
      type: DOMAIN_EVENTS.SISTEMA_INFO,
      severity: 'info',
      title: 'Datos de demostración restaurados',
      message: 'Se reinició el almacenamiento mock a su estado inicial.',
    });
  }, []);

  const value = useMemo(
    () => ({
      data,
      maps,
      loading,
      reloadData,
      resetDemoData,
      saveSede,
      toggleSedeActiva,
      saveSocio,
      toggleSocioActivo,
      saveLibro,
      saveEjemplar,
      registrarPrestamo,
      crearRemito,
      transicionarRemito,
      crearReserva,
      actualizarEstadoReserva,
      registrarDevolucion,
    }),
    [
      data,
      maps,
      loading,
      reloadData,
      resetDemoData,
      saveSede,
      toggleSedeActiva,
      saveSocio,
      toggleSocioActivo,
      saveLibro,
      saveEjemplar,
      registrarPrestamo,
      crearRemito,
      transicionarRemito,
      crearReserva,
      actualizarEstadoReserva,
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
