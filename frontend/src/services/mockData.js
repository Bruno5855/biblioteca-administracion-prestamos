/**
 * Datos iniciales exactos alineados con backend/data/data.sql.
 */
export function createInitialMockData() {
  return {
    usuarios: [
      { id: 1, nombre_usuario: 'admin_demo', activo: true },
      { id: 2, nombre_usuario: 'operador_demo', activo: true },
    ],

    sedes: [
      {
        id: 1,
        nombre: 'Sede Centro',
        direccion: 'Av. Principal 100',
        contacto: 'centro@example.test',
        horarios: 'Lun-Vie 9-18',
        activa: true,
      },
      {
        id: 2,
        nombre: 'Sede Norte',
        direccion: 'Calle Norte 200',
        contacto: 'norte@example.test',
        horarios: 'Lun-Vie 10-19',
        activa: true,
      },
    ],

    socios: [
      {
        id: 1,
        dni: '30111222',
        nombre: 'Ana',
        apellido: 'Gomez',
        correo: 'ana@example.test',
        activo: true,
        fecha_alta: '2026-11-20T09:00:00',
      },
      {
        id: 2,
        dni: '30999888',
        nombre: 'Luis',
        apellido: 'Perez',
        correo: 'luis@example.test',
        activo: true,
        fecha_alta: '2026-11-20T09:05:00',
      },
    ],

    libros: [
      {
        id: 1,
        isbn: '9780000000001',
        titulo: 'Introduccion a la programacion',
        autor: 'Autora de prueba',
        editorial: 'Editorial Demo',
        edicion: '1a',
        activo: true,
      },
      {
        id: 2,
        isbn: '9780000000002',
        titulo: 'Bases de datos',
        autor: 'Autor de prueba',
        editorial: 'Editorial Demo',
        edicion: '2a',
        activo: true,
      },
    ],

    ejemplares: [
      {
        id: 1,
        codigo: 'EJ-0001',
        condicion: 'Bueno',
        activo: true,
        disponible: false,
        libro_id: 1,
        sede_propietaria_id: 1,
        sede_actual_id: 1,
      },
      {
        id: 2,
        codigo: 'EJ-0002',
        condicion: 'Muy bueno',
        activo: true,
        disponible: true,
        libro_id: 2,
        sede_propietaria_id: 1,
        sede_actual_id: 2,
      },
    ],

    reservas: [
      {
        id: 1,
        estado: 'ACTIVA',
        creado: '2026-11-20T09:10:00',
        inicio_disponibilidad: null,
        socio_id: 1,
        libro_id: 1,
        creador_id: 1,
        sede_retiro_id: 1,
      },
    ],

    solicitudes_prestamo: [
      {
        id: 1,
        tipo: 'DOMICILIO',
        estado: 'APROBADA',
        creada: '2026-11-20T09:15:00',
        inicio_disponibilidad: null,
        socio_id: 1,
        libro_id: 1,
        creador_id: 1,
        ejemplar_id: 1,
        reserva_id: 1,
        origen_id: 1,
        retiro_id: 2,
      },
    ],

    prestamos: [
      {
        id: 1,
        vence_fecha: '2030-12-31',
        fecha_devolucion: null,
        condicion_devolucion: null,
        observaciones_devolucion: '',
        solicitud_id: 1,
        responsable_entrega_id: 1,
        responsable_devolucion_id: null,
      },
    ],

    remitos: [
      {
        id: 1,
        numero: 'REM-DEMO-001',
        origen_id: 1,
        destino_id: 2,
        creador_id: 1,
        estado_actual: 'Empaquetado',
        detalles: [{ id: 1, remito_id: 1, solicitud_id: 1 }],
        cambios_estado: [
          {
            id: 1,
            fecha_hora_inicio: '2026-11-20T09:20:00',
            fecha_hora_fin: '2026-11-20T09:25:00',
            remito_id: 1,
            usuario_id: 1,
            estado: 'Creado',
          },
          {
            id: 2,
            fecha_hora_inicio: '2026-11-20T09:25:00',
            fecha_hora_fin: null,
            remito_id: 1,
            usuario_id: 2,
            estado: 'Empaquetado',
          },
        ],
      },
    ],
  };
}
