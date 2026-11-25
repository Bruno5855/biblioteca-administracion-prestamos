/**
 * Experto en la Información (GRASP) para Sedes, Socios y Reservas.
 */
export const RedExpert = {
  validarSede(datos, sedesExistentes, editingId = null) {
    const errores = [];
    if (!datos.nombre?.trim()) errores.push('El nombre de la sede es obligatorio.');
    if (!datos.direccion?.trim()) errores.push('La dirección es obligatoria.');
    if (!datos.contacto?.trim()) {
      errores.push('El correo electrónico es obligatorio.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.contacto.trim())) {
      errores.push('El correo electrónico no tiene un formato válido.');
    }
    if (!datos.horarios?.trim()) errores.push('Los horarios de atención son obligatorios.');

    if (datos.nombre?.trim()) {
      const norm = datos.nombre.trim().toLowerCase();
      const duplicada = sedesExistentes.some(
        (s) => s.id !== editingId && s.nombre.trim().toLowerCase() === norm
      );
      if (duplicada) {
        errores.push(`Ya existe una sede llamada "${datos.nombre.trim()}".`);
      }
    }

    return { valido: errores.length === 0, errores };
  },

  validarSocio(datos, sociosExistentes, editingId = null) {
    const errores = [];
    if (!datos.dni?.trim()) {
      errores.push('El DNI es obligatorio.');
    } else if (!/^[0-9]+$/.test(datos.dni.trim())) {
      errores.push('El DNI debe contener solo números.');
    }
    if (!datos.nombre?.trim()) errores.push('El nombre es obligatorio.');
    if (!datos.apellido?.trim()) errores.push('El apellido es obligatorio.');
    if (!datos.correo?.trim()) {
      errores.push('El correo electrónico es obligatorio.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) {
      errores.push('El correo electrónico no tiene un formato válido.');
    }

    if (datos.dni?.trim()) {
      const dniNorm = datos.dni.trim().toLowerCase();
      const duplicado = sociosExistentes.some(
        (s) => s.id !== editingId && s.dni.trim().toLowerCase() === dniNorm
      );
      if (duplicado) {
        errores.push(`Ya existe un socio registrado con el DNI "${datos.dni.trim()}".`);
      }
    }

    return { valido: errores.length === 0, errores };
  },

  validarReserva({
    socio,
    libro,
    sedeRetiro,
    reservasExistentes,
    solicitudesExistentes = [],
    prestamosExistentes = [],
  }) {
    const errores = [];

    if (!socio) {
      errores.push('Debe seleccionar un socio.');
    } else if (!socio.activo) {
      errores.push(
        `No se puede registrar una reserva para "${socio.nombre} ${socio.apellido}" porque el socio está INHABILITADO.`
      );
    }

    if (!libro) {
      errores.push('Debe seleccionar un libro del catálogo.');
    } else if (!libro.activo) {
      errores.push(`El libro "${libro.titulo}" no está activo en el catálogo.`);
    }

    if (!sedeRetiro) {
      errores.push('Debe seleccionar una sede de retiro.');
    } else if (!sedeRetiro.activa) {
      errores.push(
        `Bloqueado: No se pueden crear reservas con retiro en "${sedeRetiro.nombre}" porque la sede está dada de baja.`
      );
    }

    if (socio && libro) {
      const yaActiva = reservasExistentes.some(
        (r) =>
          ['ACTIVA', 'LISTA'].includes(r.estado) &&
          r.socio_id === socio.id &&
          r.libro_id === libro.id
      );
      if (yaActiva) {
        errores.push(
          `El socio "${socio.nombre} ${socio.apellido}" ya posee una reserva activa o lista para "${libro.titulo}".`
        );
      }

      const solicitudAbierta = solicitudesExistentes.some(
        (s) =>
          s.socio_id === socio.id &&
          s.libro_id === libro.id &&
          !['CANCELADA', 'ENTREGADA', 'DEVUELTA'].includes(s.estado)
      );
      if (solicitudAbierta) {
        errores.push(
          `El socio ya tiene una solicitud abierta para "${libro.titulo}".`
        );
      }
    }

    return { valido: errores.length === 0, errores };
  },
};
