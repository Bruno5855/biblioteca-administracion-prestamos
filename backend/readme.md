# Backend

## Inicializar la base de datos

Instala las dependencias desde la raíz del proyecto:

```powershell
python -m pip install -r backend/requirements.txt
```

Desde la raíz, puedes iniciar el servidor con:

```powershell
python -m backend.main
```

También puedes usar Uvicorn directamente:

```powershell
python -m uvicorn backend.main:app --reload
```

Si `JWT_SECRET_KEY` no está definida, el primer arranque genera y guarda una
clave local en `backend/.jwt_secret`; luego se reutiliza. Git ignora ese archivo.
Si se configura `JWT_SECRET_KEY`, tiene prioridad y debe contener al menos 32
bytes. El login devuelve un JWT HS256 de ocho horas; el cliente lo envía como
`Authorization: Bearer <token>`.

Al arrancar, el backend crea el esquema SQLite desde los modelos y carga los
datos de prueba de `backend/data/data.sql`. La base queda en
`backend/data/biblioteca.db`. El endpoint `GET /remitos/` lista los remitos.
Los datos se cargan de manera idempotente al iniciar. Las contraseñas de los
usuarios se almacenan mediante hashes Argon2; la migración convierte los
usuarios demo existentes en los tres encargados sin eliminar sus referencias
históricas.

## Reservas

Las reservas se gestionan bajo `/api/reservas`:

- `POST /api/reservas`: crea una reserva en espera. El cuerpo lleva `socio_id`,
  `libro_id` y `sede_retiro_id`; el creador se obtiene del Bearer token.
- `GET /api/reservas`: lista reservas; acepta `socio_id` y `estado` como filtros.
- `GET /api/reservas/{id}`: consulta una reserva.
- `POST /api/reservas/{id}/cancelar`: cancela una reserva activa o lista.
- `POST /api/reservas/{id}/retirar`: entrega una reserva lista; el responsable
  se obtiene del Bearer token.

Las reservas en espera se asignan por antigüedad cuando aparece un ejemplar
propio disponible en la sede de retiro. Una reserva lista vence a las 24 horas;
al retirarla se crean la solicitud y el préstamo, con vencimiento a los 14 días.
Las reservas vencidas se regularizan al iniciar el backend y al consultar
reservas.