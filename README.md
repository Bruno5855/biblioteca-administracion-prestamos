# Sistema de Gestión de Préstamos Interbibliotecarios

Sistema web para administrar una red de bibliotecas, centralizando la gestión de sedes, socios, libros, ejemplares, préstamos, reservas, devoluciones y traslados interbibliotecarios.

Desarrollado con **Python, FastAPI, React y SQLite**, utilizando arquitectura en capas y patrones de diseño orientados a objetos.

## Funcionalidades

- **Administración:** gestión de bibliotecas, socios, libros, ejemplares y usuarios.
- **Préstamos:** registro y seguimiento de préstamos locales e interbibliotecarios.
- **Reservas:** gestión de reservas, asignación de ejemplares, retiros y cancelaciones.
- **Logística:** creación, empaquetado, despacho y recepción de remitos entre sedes.
- **Devoluciones:** registro de devoluciones, condición física y disponibilidad de ejemplares.
- **Notificaciones:** envío de correos electrónicos ante eventos relevantes.
- **Reportes:** préstamos activos y vencidos, libros más solicitados, disponibilidad por sede y estadísticas de traslados.

## Arquitectura

El sistema utiliza una arquitectura cliente-servidor. El frontend desarrollado en React consume una API REST implementada con FastAPI.

El backend está organizado en capas:

- **Controllers:** recepción y gestión de solicitudes HTTP.
- **Services:** lógica de negocio, validaciones y coordinación de operaciones.
- **Models:** entidades y relaciones del dominio.
- **Repositories:** acceso y persistencia de datos.
- **DTOs:** transferencia y validación de información.

### Diagrama de clases

![Diagrama de clases](docs/diagrama_de_clases.png)

### Máquina de estados del remito

![Máquina de estados del remito](docs/maquina_de_estados_remito.png)

## Patrones de diseño

**State**

Se utiliza para administrar el ciclo de vida de los remitos. Cada estado define las operaciones permitidas y el comportamiento correspondiente.

Flujo principal:

`Creado → Empaquetado → En tránsito → Recibido`

También contempla la cancelación de remitos y el registro histórico de las transiciones.

**Observer**

Se utiliza para desacoplar los eventos del dominio de los mecanismos de notificación. Permite informar a los socios sobre eventos relacionados con solicitudes y reservas mediante correo electrónico.

## Tecnologías

| Área | Tecnologías |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, Pydantic, Uvicorn |
| Frontend | React, JavaScript, Vite, Recharts |
| Base de datos | SQLite |
| Seguridad | JWT, PyJWT, Argon2 |
| Notificaciones | Gmail SMTP |
| Herramientas | Git, GitHub |

## Modelo de dominio

Las principales entidades del sistema son:

- Usuario y Sede.
- Socio.
- Libro y Ejemplar.
- Solicitud de préstamo y Préstamo.
- Reserva.
- Remito y Detalle de remito.
- Historial de cambios de estado.
- Inhabilitación.

## Seguridad

- Autenticación mediante tokens JWT firmados con HS256.
- Vigencia de los tokens de ocho horas.
- Contraseñas almacenadas mediante hashes Argon2.
- Protección de endpoints mediante autenticación.
- Validación de orígenes permitidos para solicitudes HTTP.
- Variables sensibles configuradas mediante archivos de entorno.

## API REST

La API expone recursos para gestionar:

| Recurso | Endpoint |
|---|---|
| Autenticación | `/api/auth` |
| Usuarios | `/api/usuarios` |
| Sedes | `/api/sedes` |
| Socios | `/api/socios` |
| Libros | `/api/libros` |
| Ejemplares | `/api/ejemplares` |
| Solicitudes | `/api/solicitudes` |
| Préstamos | `/api/prestamos` |
| Reservas | `/api/reservas` |
| Remitos | `/api/remitos` |

La documentación interactiva de los endpoints está disponible mediante **Swagger UI** en `/docs`.

## Base de datos

El sistema utiliza SQLite con SQLAlchemy como ORM.

Durante el inicio del backend se inicializa la base de datos, se generan las tablas, se cargan los datos iniciales y se regularizan las reservas vencidas.

La base de datos local se almacena en `backend/data/biblioteca.db`.

## Instalación y ejecución

**Requisitos:** Python 3.13, Node.js 20.19 o superior y npm.

### 1. Backend

Desde la raíz del proyecto:

```bash
python -m venv .venv
```

Activar el entorno virtual:

```powershell
.\.venv\Scripts\Activate.ps1
```

Instalar dependencias:

```bash
python -m pip install -r backend/requirements.txt
```

Configurar las variables de entorno:

```powershell
Copy-Item backend/.env.example backend/.env
```

Iniciar el servidor:

```bash
python -m uvicorn backend.main:app --reload
```

Backend: `http://127.0.0.1:8000`

Swagger: `http://127.0.0.1:8000/docs`

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm ci
```

Configurar el entorno opcionalmente:

```powershell
Copy-Item .env.example .env.local
```

Iniciar la aplicación:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

El servidor de desarrollo de Vite redirige las solicitudes `/api` hacia el backend local.

## Configuración de notificaciones

El envío de correos es opcional. Para habilitarlo, completar en `backend/.env`:

```env
GMAIL_USUARIO=tu_correo@gmail.com
GMAIL_CLAVE_APLICACION=tu_clave_de_aplicacion
```

La clave JWT también puede configurarse mediante `JWT_SECRET_KEY`. Si no se especifica, el backend genera y conserva automáticamente una clave local.

**Nunca publicar archivos `.env`, contraseñas de aplicación ni claves privadas.**