-- Datos de prueba. INSERT OR IGNORE permite ejecutar el backend repetidamente.

INSERT OR IGNORE INTO usuarios (id, nombre_usuario, hash_clave, activo)
VALUES
    (1, 'admin_demo', 'hash_de_prueba_admin', 1),
    (2, 'operador_demo', 'hash_de_prueba_operador', 1);

INSERT OR IGNORE INTO socios
    (id, dni, nombre, apellido, correo, activo, fecha_alta)
VALUES
    (1, '30111222', 'Ana', 'Gomez', 'ana@example.test', 1, '2026-11-20 09:00:00'),
    (2, '30999888', 'Luis', 'Perez', 'luis@example.test', 1, '2026-11-20 09:05:00');

INSERT OR IGNORE INTO libros
    (id, isbn, titulo, autor, editorial, edicion, activo)
VALUES
    (1, '9780000000001', 'Introduccion a la programacion', 'Autora de prueba', 'Editorial Demo', '1a', 1),
    (2, '9780000000002', 'Bases de datos', 'Autor de prueba', 'Editorial Demo', '2a', 1);

INSERT OR IGNORE INTO sedes
    (id, nombre, direccion, contacto, horarios, activa)
VALUES
    (1, 'Sede Centro', 'Av. Principal 100', 'centro@example.test', 'Lun-Vie 9-18', 1),
    (2, 'Sede Norte', 'Calle Norte 200', 'norte@example.test', 'Lun-Vie 10-19', 1);

INSERT OR IGNORE INTO ejemplares
    (id, codigo, condicion, activo, disponible, libro_id, sede_propietaria_id, sede_actual_id)
VALUES
    (1, 'EJ-0001', 'Bueno', 1, 0, 1, 1, 1),
    (2, 'EJ-0002', 'Muy bueno', 1, 1, 2, 1, 2);

INSERT OR IGNORE INTO reservas
    (id, estado, creado, inicio_disponibilidad, socio_id, libro_id, creador_id, sede_retiro_id)
VALUES
    (1, 'ACTIVA', '2026-11-20 09:10:00', NULL, 1, 1, 1, 1);

INSERT OR IGNORE INTO solicitudes_prestamo
    (id, tipo, estado, creada, inicio_disponibilidad, socio_id, libro_id, creador_id, ejemplar_id, reserva_id, origen_id, retiro_id)
VALUES
    (1, 'DOMICILIO', 'APROBADA', '2026-11-20 09:15:00', NULL, 1, 1, 1, 1, 1, 1, 2);

INSERT OR IGNORE INTO prestamos
    (id, vence_fecha, fecha_devolucion, condicion_devolucion, solicitud_id, responsable_entrega_id, responsable_devolucion_id)
VALUES
    (1, '2030-12-31', NULL, NULL, 1, 1, NULL);

INSERT OR IGNORE INTO remitos
    (id, numero, origen_id, destino_id, creador_id, estado_actual)
VALUES
    (1, 'REM-DEMO-001', 1, 2, 1, 'Empaquetado');

INSERT OR IGNORE INTO detalles_remito (id, remito_id, solicitud_id)
VALUES
    (1, 1, 1);

INSERT OR IGNORE INTO cambios_estado_remito
    (id, fecha_hora_inicio, fecha_hora_fin, remito_id, usuario_id, estado)
VALUES
    (1, '2026-11-20 09:20:00', '2026-11-20 09:25:00', 1, 1, 'Creado'),
    (2, '2026-11-20 09:25:00', NULL, 1, 2, 'Empaquetado');