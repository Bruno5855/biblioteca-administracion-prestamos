-- Encargados de las tres sedes. Las claves se almacenan como hashes Argon2.
INSERT INTO usuarios
    (id, nombre_usuario, hash_clave, activo)
VALUES
    (1, 'encargado_centro', '$argon2id$v=19$m=65536,t=3,p=4$5ts1mNkgYVqWMOSW+Z09wg$Q3YEqhtIBfJlQ7BMYKTZZVsFq3jwVx+mPbWzsI8G4Nc', 1),
    (2, 'encargado_norte', '$argon2id$v=19$m=65536,t=3,p=4$5bXm/oh0Gxwh+f9u8qFKhQ$qHMwU0qRKukDeZdWRqPuVIhI2kCO6VWCu81Ahb9GTSM', 1),
    (3, 'encargado_sur', '$argon2id$v=19$m=65536,t=3,p=4$ZXB7zbX5xwt27JWvMlRqOA$v8fX8L5GeEV4CCUciLDkYE1NW3tvgDuJpQDIC8RxSx8', 1)
ON CONFLICT(id) DO UPDATE SET
    nombre_usuario = excluded.nombre_usuario,
    hash_clave = CASE
        WHEN usuarios.nombre_usuario IN ('admin_demo', 'operador_demo')
            OR usuarios.hash_clave LIKE 'hash_de_prueba_%'
        THEN excluded.hash_clave
        ELSE usuarios.hash_clave
    END;

-- Tres sedes activas.
INSERT INTO sedes
    (id, nombre, direccion, contacto, horarios, activa)
VALUES
    (1, 'Sede Centro', 'Av. Principal 100', 'centro@example.test', 'Lun-Vie 9-18', 1),
    (2, 'Sede Norte', 'Calle Norte 200', 'norte@example.test', 'Lun-Vie 9-18', 1),
    (3, 'Sede Sur', 'Calle Sur 300', 'sur@example.test', 'Lun-Vie 9-18', 1)
ON CONFLICT(id) DO NOTHING;

-- Socios diferentes para no superar cupos ni duplicar operaciones por ISBN.
INSERT INTO socios
    (id, dni, nombre, apellido, correo, activo, fecha_alta)
VALUES
    (1, '30000001', 'Ana', 'Gomez', 'ana@example.test', 1, '2026-11-01 09:00:00'),
    (2, '30000002', 'Luis', 'Perez', 'luis@example.test', 1, '2026-11-01 09:00:00'),
    (3, '30000003', 'Carla', 'Diaz', 'carla@example.test', 1, '2026-11-01 09:00:00'),
    (4, '30000004', 'Diego', 'Ruiz', 'diego@example.test', 1, '2026-11-01 09:00:00'),
    (5, '30000005', 'Elena', 'Lopez', 'elena@example.test', 1, '2026-11-01 09:00:00'),
    (6, '30000006', 'Fabian', 'Torres', 'fabian@example.test', 1, '2026-11-01 09:00:00'),
    (7, '30000007', 'Gabriela', 'Sosa', 'gabriela@example.test', 1, '2026-11-01 09:00:00'),
    (8, '30000008', 'Hugo', 'Romero', 'hugo@example.test', 1, '2026-11-01 09:00:00')
ON CONFLICT(id) DO NOTHING;

-- Catalogo ficticio con ISBN de prueba con digito verificador valido.
INSERT INTO libros
    (id, isbn, titulo, autor, editorial, edicion, activo)
VALUES
    (1, '9780000000019', 'Programacion inicial', 'Autor Demo 1', 'Editorial Demo', '1a', 1),
    (2, '9780000000026', 'Bases de datos', 'Autor Demo 2', 'Editorial Demo', '1a', 1),
    (3, '9780000000033', 'Redes informaticas', 'Autor Demo 3', 'Editorial Demo', '1a', 1),
    (4, '9780000000040', 'Diseno de software', 'Autor Demo 4', 'Editorial Demo', '1a', 1),
    (5, '9780000000057', 'Algoritmos', 'Autor Demo 5', 'Editorial Demo', '1a', 1),
    (6, '9780000000064', 'Sistemas operativos', 'Autor Demo 6', 'Editorial Demo', '1a', 1),
    (7, '9780000000071', 'Matematica discreta', 'Autor Demo 7', 'Editorial Demo', '1a', 1),
    (8, '9780000000088', 'Arquitectura de computadoras', 'Autor Demo 8', 'Editorial Demo', '1a', 1)
ON CONFLICT(id) DO NOTHING;

-- 1-3 pendientes de salida, 4 en viaje, 5 listo para retirar, 6 liberado, 7 prestado, 8-9 disponibles.
INSERT INTO ejemplares
    (id, codigo, condicion, activo, disponible, libro_id, sede_propietaria_id, sede_actual_id)
VALUES
    (1, 'EJ-0001', 'Bueno', 1, 0, 1, 1, 1),
    (2, 'EJ-0002', 'Bueno', 1, 0, 2, 1, 1),
    (3, 'EJ-0003', 'Bueno', 1, 0, 3, 1, 1),
    (4, 'EJ-0004', 'Bueno', 1, 0, 4, 2, NULL),
    (5, 'EJ-0005', 'Bueno', 1, 0, 5, 1, 3),
    (6, 'EJ-0006', 'Bueno', 1, 1, 6, 2, 2),
    (7, 'EJ-0007', 'Bueno', 1, 0, 7, 1, NULL),
    (8, 'EJ-0008', 'Bueno', 1, 1, 8, 1, 1),
    (9, 'EJ-0009', 'Bueno', 1, 1, 8, 2, 2),
    (10, 'EJ-0010', 'Bueno', 1, 1, 1, 1, 1),
    (11, 'EJ-0011', 'Excelente', 1, 1, 1, 1, 2),
    (12, 'EJ-0012', 'Muy bueno', 1, 0, 1, 1, 1),
    (13, 'EJ-0013', 'Bueno', 1, 1, 2, 1, 1),
    (14, 'EJ-0014', 'Excelente', 1, 1, 2, 2, 2),
    (15, 'EJ-0015', 'Regular', 1, 0, 2, 1, 3),
    (16, 'EJ-0016', 'Bueno', 1, 1, 3, 1, 1),
    (17, 'EJ-0017', 'Muy bueno', 1, 1, 3, 1, 3),
    (18, 'EJ-0018', 'Bueno', 1, 0, 3, 2, 2),
    (19, 'EJ-0019', 'Bueno', 1, 1, 4, 2, 1),
    (20, 'EJ-0020', 'Excelente', 1, 1, 4, 2, 2),
    (21, 'EJ-0021', 'Muy bueno', 1, 0, 4, 2, 3),
    (22, 'EJ-0022', 'Bueno', 1, 1, 5, 1, 1),
    (23, 'EJ-0023', 'Muy bueno', 1, 1, 5, 1, 2),
    (24, 'EJ-0024', 'Regular', 1, 0, 5, 3, 3),
    (25, 'EJ-0025', 'Bueno', 1, 1, 6, 2, 1),
    (26, 'EJ-0026', 'Excelente', 1, 1, 6, 2, 2),
    (27, 'EJ-0027', 'Bueno', 1, 0, 6, 2, 3),
    (28, 'EJ-0028', 'Bueno', 1, 1, 7, 1, 1),
    (29, 'EJ-0029', 'Muy bueno', 1, 1, 7, 1, 2),
    (30, 'EJ-0030', 'Bueno', 1, 0, 7, 3, 3),
    (31, 'EJ-0031', 'Bueno', 1, 1, 8, 1, 1),
    (32, 'EJ-0032', 'Excelente', 1, 1, 8, 1, 3),
    (33, 'EJ-0033', 'Muy bueno', 1, 0, 8, 2, 2)
ON CONFLICT(id) DO NOTHING;

-- Hugo espera el libro 7 cuyo unico ejemplar esta prestado. No tiene solicitud.
INSERT INTO reservas
    (id, estado, creado, inicio_disponibilidad, socio_id, libro_id, creador_id, sede_retiro_id)
VALUES
    (1, 'ACTIVA', '2026-11-20 11:00:00', NULL, 8, 7, 1, 1)
ON CONFLICT(id) DO NOTHING;

-- Solicitudes directas, sin reserva previa. La 6 conserva la asignacion historica cancelada.
INSERT INTO solicitudes_prestamo
    (id, tipo, estado, creada, inicio_disponibilidad, socio_id, libro_id, creador_id, ejemplar_id, reserva_id, origen_id, retiro_id)
VALUES
    (1, 'DOMICILIO', 'APROBADA', '2026-11-20 09:00:00', NULL, 1, 1, 1, 1, NULL, 1, 2),
    (2, 'DOMICILIO', 'APROBADA', '2026-11-20 09:05:00', NULL, 2, 2, 1, 2, NULL, 1, 2),
    (3, 'DOMICILIO', 'APROBADA', '2026-11-20 09:00:00', NULL, 3, 3, 1, 3, NULL, 1, 3),
    (4, 'DOMICILIO', 'APROBADA', '2026-11-20 09:00:00', NULL, 4, 4, 1, 4, NULL, 2, 1),
    (5, 'DOMICILIO', 'LISTA', '2026-11-19 09:00:00', '2026-11-20 10:00:00', 5, 5, 1, 5, NULL, 1, 3),
    (6, 'DOMICILIO', 'CANCELADA', '2026-11-20 09:00:00', NULL, 6, 6, 1, 6, NULL, 2, 3),
    (7, 'DOMICILIO', 'ENTREGADA', '2026-11-18 09:00:00', '2026-11-18 09:00:00', 7, 7, 1, 7, NULL, 1, 1)
ON CONFLICT(id) DO NOTHING;

-- Solo la solicitud local 7 fue entregada el 18/11. Vence 14 dias despues. No tiene remito.
INSERT INTO prestamos
    (id, vence_fecha, fecha_devolucion, condicion_devolucion, solicitud_id, responsable_entrega_id, responsable_devolucion_id)
VALUES
    (1, '2026-12-02', NULL, NULL, 7, 1, NULL)
ON CONFLICT(id) DO NOTHING;

-- Un caso de cada estado admitido por State. Empaquetado es una etapa separada en el codigo actual.
INSERT INTO remitos
    (id, numero, origen_id, destino_id, creador_id, estado_actual)
VALUES
    (1, 'REM-DEMO-001', 1, 2, 1, 'Creado'),
    (2, 'REM-DEMO-002', 1, 3, 1, 'Empaquetado'),
    (3, 'REM-DEMO-003', 2, 1, 2, 'EnTransito'),
    (4, 'REM-DEMO-004', 1, 3, 1, 'Recibido'),
    (5, 'REM-DEMO-005', 2, 3, 2, 'Cancelado')
ON CONFLICT(id) DO NOTHING;

-- El remito 1 agrupa dos ejemplares. El detalle cancelado se conserva como historial.
INSERT INTO detalles_remito
    (id, remito_id, solicitud_id)
VALUES
    (1, 1, 1),
    (2, 1, 2),
    (3, 2, 3),
    (4, 3, 4),
    (5, 4, 5),
    (6, 5, 6)
ON CONFLICT(id) DO NOTHING;

-- Un unico estado abierto por remito, coincidente con estado_actual. Historial sin huecos.
INSERT INTO cambios_estado_remito
    (id, fecha_hora_inicio, fecha_hora_fin, remito_id, usuario_id, estado)
VALUES
    (1, '2026-11-20 09:10:00', NULL, 1, 1, 'Creado'),
    (2, '2026-11-20 09:10:00', '2026-11-20 09:20:00', 2, 1, 'Creado'),
    (3, '2026-11-20 09:20:00', NULL, 2, 1, 'Empaquetado'),
    (4, '2026-11-20 09:10:00', '2026-11-20 09:20:00', 3, 2, 'Creado'),
    (5, '2026-11-20 09:20:00', '2026-11-20 09:30:00', 3, 2, 'Empaquetado'),
    (6, '2026-11-20 09:30:00', NULL, 3, 2, 'EnTransito'),
    (7, '2026-11-19 09:10:00', '2026-11-19 09:20:00', 4, 1, 'Creado'),
    (8, '2026-11-19 09:20:00', '2026-11-19 09:30:00', 4, 1, 'Empaquetado'),
    (9, '2026-11-19 09:30:00', '2026-11-20 10:00:00', 4, 1, 'EnTransito'),
    (10, '2026-11-20 10:00:00', NULL, 4, 2, 'Recibido'),
    (11, '2026-11-20 09:10:00', '2026-11-20 09:20:00', 5, 2, 'Creado'),
    (12, '2026-11-20 09:20:00', NULL, 5, 2, 'Cancelado')
ON CONFLICT(id) DO NOTHING;
