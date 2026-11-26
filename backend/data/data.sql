-- El inventario arranca limpio: no quedan prestamos, solicitudes, reservas
-- ni remitos asociados a los ejemplares.
-- DELETE FROM cambios_estado_remito;
-- DELETE FROM detalles_remito;
-- DELETE FROM remitos;
-- DELETE FROM prestamos;
-- DELETE FROM solicitudes_prestamo;
-- DELETE FROM reservas;

-- Usuarios de ejemplo para desarrollo. Contraseña de los tres: 1234.
-- No usar estas credenciales en entornos expuestos.
INSERT INTO usuarios (nombre_usuario, hash_clave, activo)
VALUES
    ('operador_1', '$argon2id$v=19$m=65536,t=3,p=4$IWD2YkcXbVVWBcTkdLMJrg$l5pA/6bCLCVYcI3mPzRvaLgcrFiJ1yMTIc3Dvu3H3/Q', 1),
    ('operador_2', '$argon2id$v=19$m=65536,t=3,p=4$s8iDy8jGpRx0PWvptXiR+A$R/pcvH0JmsXydv168Hh51Ze4pqP+oe4zMmkHC4vZQ1k', 1),
    ('operador_3', '$argon2id$v=19$m=65536,t=3,p=4$DXL+sZTa628wh7KF/MJvlA$bJn/sC6iKcaat5Ks7a15D5DzRdsrq8Y/ciAOutv43LQ', 1)
ON CONFLICT(nombre_usuario) DO NOTHING;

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

-- Todos los ejemplares quedan disponibles en su sede propietaria.
UPDATE ejemplares
SET disponible = 1,
    sede_actual_id = sede_propietaria_id;
