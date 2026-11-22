/**
 * Experto en la Información (GRASP) para el ciclo de vida y trazabilidad de Remitos.
 * Espeja exactamente la máquina de estados del backend (backend/state/*):
 * Creado -> Empaquetado -> EnTransito (Despachado) -> Recibido
 *           \-> Cancelado (desde Creado o Empaquetado)
 */
export const ESTADOS_REMITO = {
  CREADO: 'Creado',
  EMPAQUETADO: 'Empaquetado',
  EN_TRANSITO: 'EnTransito',
  RECIBIDO: 'Recibido',
  CANCELADO: 'Cancelado',
};

export const REMITO_PIPELINE = [
  { key: ESTADOS_REMITO.CREADO, label: 'Creado', shortLabel: 'Creado' },
  { key: ESTADOS_REMITO.EMPAQUETADO, label: 'Empaquetado', shortLabel: 'Empaquetado' },
  { key: ESTADOS_REMITO.EN_TRANSITO, label: 'Despachado / En Tránsito', shortLabel: 'En Tránsito' },
  { key: ESTADOS_REMITO.RECIBIDO, label: 'Recibido en Destino', shortLabel: 'Recibido' },
];

const TRANSICIONES_PERMITIDAS = {
  [ESTADOS_REMITO.CREADO]: [
    {
      accion: 'empaquetar',
      siguienteEstado: ESTADOS_REMITO.EMPAQUETADO,
      label: 'Empaquetar',
      variant: 'primary',
    },
    {
      accion: 'cancelar',
      siguienteEstado: ESTADOS_REMITO.CANCELADO,
      label: 'Cancelar',
      variant: 'danger',
    },
  ],
  [ESTADOS_REMITO.EMPAQUETADO]: [
    {
      accion: 'despachar',
      siguienteEstado: ESTADOS_REMITO.EN_TRANSITO,
      label: 'Despachar (En Tránsito)',
      variant: 'primary',
    },
    {
      accion: 'cancelar',
      siguienteEstado: ESTADOS_REMITO.CANCELADO,
      label: 'Cancelar',
      variant: 'danger',
    },
  ],
  [ESTADOS_REMITO.EN_TRANSITO]: [
    {
      accion: 'registrar_recepcion',
      siguienteEstado: ESTADOS_REMITO.RECIBIDO,
      label: 'Registrar Recepción',
      variant: 'success',
    },
  ],
  [ESTADOS_REMITO.RECIBIDO]: [],
  [ESTADOS_REMITO.CANCELADO]: [],
};

export const RemitoExpert = {
  obtenerTransicionesDisponibles(estadoActual) {
    return TRANSICIONES_PERMITIDAS[estadoActual] || [];
  },

  puedeTransicionar(estadoActual, accion) {
    return this.obtenerTransicionesDisponibles(estadoActual).some(
      (t) => t.accion === accion
    );
  },

  obtenerSiguienteEstado(estadoActual, accion) {
    const transicion = this.obtenerTransicionesDisponibles(estadoActual).find(
      (t) => t.accion === accion
    );
    return transicion ? transicion.siguienteEstado : null;
  },

  obtenerIndicePaso(estadoActual) {
    if (estadoActual === ESTADOS_REMITO.CANCELADO) return -1;
    return REMITO_PIPELINE.findIndex((step) => step.key === estadoActual);
  },

  obtenerEtiquetaEstado(estado) {
    if (estado === ESTADOS_REMITO.CANCELADO) return 'Cancelado';
    const found = REMITO_PIPELINE.find((p) => p.key === estado);
    return found ? found.label : estado;
  },

  /**
   * Calcula las horas transcurridas en tránsito (entre inicio de EnTransito y fin/Recibido).
   */
  calcularHorasTransito(remito) {
    const cambios = remito.cambios_estado || [];
    const pasoTransito = cambios.find((c) => c.estado === ESTADOS_REMITO.EN_TRANSITO);
    if (!pasoTransito || !pasoTransito.fecha_hora_inicio) return null;

    const inicio = new Date(pasoTransito.fecha_hora_inicio).getTime();
    const fin = pasoTransito.fecha_hora_fin
      ? new Date(pasoTransito.fecha_hora_fin).getTime()
      : Date.now();

    if (Number.isNaN(inicio) || Number.isNaN(fin) || fin < inicio) return null;
    return Number(((fin - inicio) / (1000 * 60 * 60)).toFixed(1));
  },

  validarCreacionRemito({ numero, origenSede, destinoSede, remitosExistentes, solicitudesSeleccionadas }) {
    const errores = [];

    if (!numero || !numero.trim()) {
      errores.push('Debe especificar un número de remito.');
    } else if (
      remitosExistentes.some(
        (r) => r.numero.trim().toLowerCase() === numero.trim().toLowerCase()
      )
    ) {
      errores.push(`Ya existe un remito registrado con el número "${numero.trim()}".`);
    }

    if (!origenSede) {
      errores.push('Debe seleccionar una sede de origen.');
    } else if (!origenSede.activa) {
      errores.push(
        `Bloqueado: La sede de origen "${origenSede.nombre}" se encuentra dada de baja.`
      );
    }

    if (!destinoSede) {
      errores.push('Debe seleccionar una sede de destino.');
    } else if (!destinoSede.activa) {
      errores.push(
        `Bloqueado: La sede de destino "${destinoSede.nombre}" se encuentra dada de baja.`
      );
    }

    if (origenSede && destinoSede && origenSede.id === destinoSede.id) {
      errores.push('La sede de origen y la sede de destino deben ser distintas para un remito interbibliotecario.');
    }

    if (!solicitudesSeleccionadas || solicitudesSeleccionadas.length === 0) {
      errores.push('Debe asociar al menos una solicitud de préstamo interbibliotecario al remito.');
    }

    return {
      valido: errores.length === 0,
      errores,
    };
  },
};
