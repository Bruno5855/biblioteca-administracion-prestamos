
# Sistema de Gestión de Préstamos Interbibliotecarios

Trabajo Práctico Integrador — Desarrollo de Aplicaciones con Objetos (DAO).

Universidad Tecnológica Nacional — Facultad Regional Córdoba.

Ingeniería en Sistemas de Información — Ciclo lectivo 2026.

Grupo 19.

---

## 1. Descripción del proyecto

El sistema permite administrar una red de bibliotecas, centralizando la gestión de sedes, socios, libros, ejemplares físicos, solicitudes de préstamo, reservas, devoluciones y traslados interbibliotecarios.

Su objetivo es facilitar las operaciones habituales del personal de las bibliotecas, garantizar la disponibilidad y trazabilidad de los ejemplares y mantener la consistencia de la información mediante reglas de negocio y persistencia de datos.

La aplicación cuenta con una interfaz web desarrollada en React y una API REST desarrollada en Python con FastAPI.

---

## 2. Funcionalidades

### Administración

- Administración de sedes de la red de bibliotecas.
- Administración de socios.
- Administración del catálogo de libros.
- Administración de ejemplares físicos.
- Registro de usuarios del sistema.
- Inicio de sesión individual para el personal.

### Préstamos

- Registro de préstamos locales.
- Registro de solicitudes interbibliotecarias.
- Consulta de préstamos activos y vencidos.
- Entrega de ejemplares al socio.
- Registro del operador responsable de las operaciones.

### Reservas

- Registro de reservas por libro y sede de retiro.
- Gestión de reservas pendientes.
- Asignación de ejemplares disponibles.
- Consulta de reservas listas para retirar.
- Retiro y cancelación de reservas.
- Regularización de reservas vencidas.

### Logística interbibliotecaria

- Creación de remitos.
- Agrupación de ejemplares para su traslado.
- Empaquetado de remitos.
- Despacho de ejemplares.
- Registro de recepción.
- Cancelación de remitos.
- Consulta del historial de cambios de estado.
- Gestión del retorno de ejemplares a sus sedes propietarias.

### Devoluciones

- Registro de devolución de ejemplares.
- Registro de la condición física del material.
- Registro de observaciones.
- Actualización de disponibilidad.
- Identificación del operador responsable de la devolución.

### Notificaciones

Envío de notificaciones por correo electrónico mediante Gmail y SMTP.

El sistema informa a los socios sobre eventos relacionados con la disponibilidad de sus ejemplares, solicitudes interbibliotecarias y reservas.

El envío de correos es configurable y no es obligatorio para ejecutar la aplicación localmente.

### Reportes

El sistema presenta los siguientes reportes e indicadores de gestión:

1. Préstamos activos y material en tránsito.
2. Préstamos vencidos y días de atraso.
3. Libros más solicitados para préstamos interbibliotecarios.
4. Disponibilidad del catálogo por sede.
5. Distribución de envíos y tasa de éxito.

También presenta indicadores relacionados con los tiempos de tránsito de los remitos.

---

## 3. Tecnologías utilizadas

### Backend

| Tecnología | Utilización |
|------------|-------------|
| Python | Lenguaje de programación |
| FastAPI | API REST |
| SQLAlchemy | Mapeo objeto-relacional y persistencia |
| SQLite | Base de datos relacional |
| Pydantic | Validación de datos y DTOs |
| Uvicorn | Servidor ASGI |
| PyJWT | Generación y validación de tokens JWT |
| pwdlib / Argon2 | Hash de contraseñas |
| SMTP | Envío de correos electrónicos |

### Frontend

| Tecnología | Utilización |
|------------|-------------|
| React | Desarrollo de interfaces web |
| JavaScript | Lenguaje de programación |
| Vite | Entorno de desarrollo y compilación |
| Recharts | Gráficos y reportes |
| Lucide React | Iconografía |
| CSS | Diseño y estilos |

### Control de versiones

- Git.
- GitHub.

---

## 4. Arquitectura del sistema

El proyecto utiliza una arquitectura cliente-servidor, separando el frontend del backend.

La comunicación entre ambos componentes se realiza mediante una API REST, utilizando HTTP y JSON.

    +-------------------------+
    |    Frontend - React     |
    +------------+------------+
                 |
              HTTP/JSON
                 |
    +------------v------------+
    |     API REST - FastAPI   |
    +------------+------------+
                 |
    +------------v------------+
    |       Controllers       |
    +------------+------------+
                 |
    +------------v------------+
    |         Services        |
    +------------+------------+
                 |
    +------------v------------+
    |    Modelo de dominio    |
    |    State / Observer     |
    +-------------------------+

    Services
        |
    Repositories
        |
    SQLAlchemy
        |
    SQLite

### Responsabilidades de las capas

- Controllers: reciben las solicitudes HTTP, validan los datos de entrada y delegan las operaciones a los servicios.
- Services: coordinan los casos de uso, las validaciones y las operaciones de persistencia.
- Models: representan las entidades del dominio y sus relaciones.
- Repositories: encapsulan las operaciones de acceso a la base de datos.
- DTOs: permiten transferir información entre las distintas capas y la API.
- Patrones: contienen las implementaciones de los patrones de diseño utilizados.

---

## 5. Estructura del proyecto

    tpDAO/
    |
    |-- backend/
    |   |-- controllers/
    |   |-- data/
    |   |   |-- data.sql
    |   |-- dtos/
    |   |-- models/
    |   |-- patrones/
    |   |   |-- observer/
    |   |   |-- state/
    |   |-- repositories/
    |   |-- services/
    |   |-- .env.example
    |   |-- auth.py
    |   |-- database.py
    |   |-- main.py
    |   |-- security.py
    |   |-- requirements.txt
    |   |-- __init__.py
    |
    |-- frontend/
    |   |-- public/
    |   |-- src/
    |   |   |-- assets/
    |   |   |-- components/
    |   |   |-- config/
    |   |   |-- controllers/
    |   |   |-- domain/
    |   |   |-- pages/
    |   |   |-- patterns/
    |   |   |-- services/
    |   |   |-- styles/
    |   |   |-- App.jsx
    |   |   |-- main.jsx
    |   |-- .env.example
    |   |-- index.html
    |   |-- package.json
    |   |-- package-lock.json
    |   |-- vite.config.js
    |
    |-- diagrama_de_clases.png
    |-- maquina_de_estados_remito.png
    |-- presentacion_tpDAO.html
    |-- .gitignore
    |-- README.md

Los archivos de entorno privados, las bases de datos locales, las dependencias instaladas y los archivos generados durante la ejecución no se incluyen en el repositorio.

---

## 6. Modelo de dominio

Las principales entidades del sistema son:

| Entidad | Responsabilidad |
|---------|-----------------|
| Usuario | Representa al operador del sistema |
| Sede | Representa una biblioteca de la red |
| Socio | Representa a una persona inscripta en la red |
| Libro | Representa una obra o edición del catálogo |
| Ejemplar | Representa una copia física de un libro |
| SolicitudPrestamo | Representa una solicitud local o interbibliotecaria |
| Prestamo | Representa la entrega efectiva de un ejemplar |
| Reserva | Representa la espera por la disponibilidad de un libro |
| Remito | Representa un traslado de ejemplares entre sedes |
| DetalleRemito | Representa un elemento incluido en un remito |
| CambioEstadoRemito | Registra las transiciones de estado de un remito |
| Inhabilitacion | Representa restricciones aplicadas a un socio |

### Diagrama de clases

![Diagrama de clases](diagrama_de_clases.png)

### Máquina de estados del remito

![Máquina de estados del remito](maquina_de_estados_remito.png)

---

## 7. Patrones de diseño

### State

El patrón State se utiliza para administrar el ciclo de vida de los remitos.

Permite modificar el comportamiento del remito según su estado actual, delegando las operaciones al objeto que representa dicho estado.

Las clases involucradas son:

- Remito: contexto del patrón.
- EstadoRemito: clase abstracta.
- Creado: estado concreto.
- Empaquetado: estado concreto.
- EnTransito: estado concreto.
- Recibido: estado concreto.
- Cancelado: estado concreto.

El flujo principal de estados es:

    Creado -> Empaquetado -> EnTransito -> Recibido

También se contempla la cancelación desde los estados que permiten dicha operación.

Cada estado concreto determina las operaciones permitidas y ejecuta el comportamiento correspondiente.

Las transiciones se registran mediante objetos CambioEstadoRemito, manteniendo información sobre el estado, las fechas y el usuario responsable.

La implementación se encuentra en:

    backend/patrones/state/

### Observer

El patrón Observer se utiliza para gestionar las notificaciones relacionadas con solicitudes y reservas.

Permite desacoplar los objetos del dominio que generan eventos del componente responsable de enviar los correos electrónicos.

Las interfaces y clases principales son:

- ISujeto.
- IObservador.
- InterfazCorreo.

Los objetos interesados notifican a sus observadores cuando se produce un evento relevante.

La implementación del backend se encuentra en:

    backend/patrones/observer/

El frontend también dispone de una implementación de Observer para notificaciones de interfaz y seguimiento de eventos.

    frontend/src/patterns/observer/

---

## 8. Circuitos principales de negocio

### Préstamo local

El operador selecciona un socio y un ejemplar disponible en la sede correspondiente.

Cuando se registra la entrega efectiva, el sistema crea la solicitud asociada y el préstamo, actualizando la disponibilidad del ejemplar.

### Solicitud interbibliotecaria

Cuando el ejemplar debe trasladarse desde otra sede:

1. Se registra la solicitud interbibliotecaria.
2. Se incorpora la solicitud a un remito.
3. Se empaqueta el remito.
4. Se despacha hacia la sede de retiro.
5. Se registra la recepción.
6. El ejemplar queda disponible para su entrega al socio.
7. Se registra la entrega y se genera el préstamo.

El traslado entre sedes no constituye por sí mismo un préstamo efectivo.

### Reserva

Cuando se requiere gestionar la disponibilidad futura de un libro:

1. Se registra una reserva para un socio y una sede de retiro.
2. El sistema gestiona la asignación de ejemplares disponibles.
3. Cuando corresponde, la reserva queda lista para retirar.
4. Se notifica al socio.
5. El operador registra el retiro.
6. Se genera el préstamo correspondiente.

Las reservas listas tienen un plazo de retiro de 24 horas.

### Devolución

El operador registra la devolución y la condición física del ejemplar.

El sistema actualiza el préstamo y la disponibilidad del material, contemplando la gestión de reservas y el retorno a la sede propietaria cuando corresponde.

---

## 9. Requisitos previos

Para ejecutar el proyecto localmente se recomienda instalar:

- Python 3.13.
- Node.js 22.12 o superior dentro de una versión compatible con Vite.
- npm.
- Git.

También puede utilizarse Node.js 20.19 o superior dentro de la rama 20.

Para verificar las instalaciones:

    python --version
    node --version
    npm --version
    git --version

No es necesario instalar un servidor de bases de datos externo, ya que el sistema utiliza SQLite.

---

## 10. Instalación y ejecución del backend

Todos los comandos de esta sección deben ejecutarse desde la raíz del repositorio.

### 10.1. Crear un entorno virtual

    python -m venv .venv

### 10.2. Activar el entorno virtual

Windows — PowerShell:

    .\.venv\Scripts\Activate.ps1

Windows — Git Bash:

    source .venv/Scripts/activate

Linux o macOS:

    source .venv/bin/activate

### 10.3. Instalar las dependencias

    python -m pip install --upgrade pip
    python -m pip install -r backend/requirements.txt

### 10.4. Configurar las variables de entorno

Crear el archivo backend/.env a partir de backend/.env.example.

PowerShell:

    Copy-Item backend/.env.example backend/.env

Git Bash, Linux o macOS:

    cp backend/.env.example backend/.env

No sobrescribir el archivo .env si ya contiene una configuración local válida.

Las credenciales de Gmail pueden permanecer vacías si no se desea utilizar el envío de correos electrónicos.

### 10.5. Ejecutar el servidor

Desde la raíz del proyecto:

    python -m uvicorn backend.main:app --reload

También puede ejecutarse mediante:

    python -m backend.main

El servidor estará disponible en:

    http://127.0.0.1:8000

La documentación interactiva de la API estará disponible en:

    http://127.0.0.1:8000/docs

Documentación alternativa:

    http://127.0.0.1:8000/redoc

---

## 11. Instalación y ejecución del frontend

Abrir una segunda terminal, manteniendo el backend en ejecución.

Ingresar en la carpeta frontend:

    cd frontend

### 11.1. Instalar las dependencias

    npm ci

Este comando utiliza las versiones registradas en package-lock.json.

### 11.2. Configurar las variables de entorno

La configuración por defecto permite ejecutar el frontend sin crear un archivo de entorno adicional.

Opcionalmente, puede crearse frontend/.env.local utilizando la plantilla proporcionada.

PowerShell:

    Copy-Item .env.example .env.local

Git Bash, Linux o macOS:

    cp .env.example .env.local

Contenido:

    VITE_API_BASE_URL=/api

### 11.3. Ejecutar el frontend

    npm run dev

Abrir en el navegador:

    http://localhost:5173

El servidor de desarrollo de Vite redirige las solicitudes realizadas a /api hacia el backend ubicado en http://127.0.0.1:8000.

---

## 12. Variables de entorno

### Backend

| Variable | Descripción | Obligatoria |
|----------|-------------|-------------|
| GMAIL_USUARIO | Cuenta emisora de Gmail | No |
| GMAIL_CLAVE_APLICACION | Contraseña de aplicación de Gmail | No |
| JWT_SECRET_KEY | Clave privada de firma JWT | No |
| FRONTEND_ORIGINS | Orígenes permitidos para el frontend | No |

Ejemplo de configuración:

    GMAIL_USUARIO=
    GMAIL_CLAVE_APLICACION=
    FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
    # JWT_SECRET_KEY=

Si no se establece JWT_SECRET_KEY, el backend genera una clave automáticamente y la almacena en:

    backend/.jwt_secret

La clave se reutiliza en ejecuciones posteriores.

Si se configura manualmente, debe contener al menos 32 bytes.

No se debe establecer JWT_SECRET_KEY como una variable vacía.

### Frontend

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| VITE_API_BASE_URL | URL base de la API REST | /api |

Si se necesita acceder directamente al backend:

    VITE_API_BASE_URL=http://127.0.0.1:8000/api

Las variables VITE_ son visibles desde el navegador. No deben contener contraseñas ni claves privadas.

---

## 13. Base de datos

El sistema utiliza SQLite como motor de persistencia y SQLAlchemy como ORM.

Durante el inicio del backend:

1. Se crea el archivo de base de datos si no existe.
2. Se generan las tablas a partir de los modelos.
3. Se ejecutan las adecuaciones de esquema previstas.
4. Se cargan los datos iniciales.
5. Se regularizan las reservas vencidas.

La base de datos se almacena en:

    backend/data/biblioteca.db

Los datos iniciales se encuentran en:

    backend/data/data.sql

El script utiliza mecanismos que permiten evitar la duplicación de los registros iniciales al ejecutar nuevamente el sistema.

### Reiniciar la base de datos

Para volver a generar la base de datos con los datos iniciales:

1. Detener el backend.
2. Realizar una copia de seguridad si se desea conservar la información.
3. Eliminar backend/data/biblioteca.db.
4. Volver a iniciar el backend.

Advertencia: eliminar la base de datos implica perder las operaciones y modificaciones registradas localmente.

---

## 14. Autenticación y usuarios

El acceso al sistema requiere autenticación individual del personal.

El backend genera un token JWT firmado mediante HS256, con una vigencia de ocho horas.

El frontend almacena el token en sessionStorage y lo envía mediante la cabecera HTTP:

    Authorization: Bearer <token>

Las contraseñas se almacenan utilizando hashes Argon2.

### Usuarios de prueba

En una base de datos nueva, el script inicial crea las siguientes cuentas:

| Usuario | Contraseña |
|---------|------------|
| operador_1 | 1234 |
| operador_2 | 1234 |
| operador_3 | 1234 |

Estas credenciales son exclusivamente para desarrollo y pruebas locales.

No deben utilizarse en entornos públicos o de producción.

### Registro de nuevos usuarios

Una vez iniciada la sesión, el operador puede registrar nuevos usuarios desde la sección de administración del sistema.

El backend valida los nombres de usuario, evita duplicados y almacena las contraseñas mediante hashes seguros.

Las cuentas nuevas deben utilizar contraseñas de entre 8 y 256 caracteres.

### Cierre de sesión

Al cerrar sesión, el frontend elimina el token almacenado en el navegador.

Si el token vence o resulta inválido, el sistema solicita una nueva autenticación.

El cierre de sesión local no revoca el JWT en el servidor antes de su vencimiento.

---

## 15. API REST

Los recursos principales de la API son:

| Recurso | Ruta base |
|---------|-----------|
| Autenticación | /api/auth |
| Usuarios | /api/usuarios |
| Sedes | /api/sedes |
| Socios | /api/socios |
| Libros | /api/libros |
| Ejemplares | /api/ejemplares |
| Solicitudes | /api/solicitudes |
| Préstamos | /api/prestamos |
| Reservas | /api/reservas |
| Remitos | /api/remitos |

### Autenticación

| Método | Endpoint |
|--------|----------|
| POST | /api/auth/login |
| GET | /api/auth/me |

### Solicitudes y préstamos

| Método | Endpoint |
|--------|----------|
| GET | /api/solicitudes |
| POST | /api/solicitudes |
| GET | /api/prestamos |
| POST | /api/prestamos |
| GET | /api/prestamos/activos |
| POST | /api/prestamos/solicitudes/{id}/entregar |
| POST | /api/prestamos/{id}/devolucion |

El endpoint de entrega de solicitudes está destinado al circuito interbibliotecario.

### Reservas

| Método | Endpoint |
|--------|----------|
| GET | /api/reservas |
| POST | /api/reservas |
| GET | /api/reservas/{id} |
| POST | /api/reservas/{id}/retirar |
| POST | /api/reservas/{id}/cancelar |

### Remitos

| Método | Endpoint |
|--------|----------|
| GET | /api/remitos |
| POST | /api/remitos |
| GET | /api/remitos/{id} |
| PUT | /api/remitos/{id} |
| PATCH | /api/remitos/{id} |
| DELETE | /api/remitos/{id} |
| POST | /api/remitos/{id}/empaquetar |
| POST | /api/remitos/{id}/despachar |
| POST | /api/remitos/{id}/registrar-recepcion |
| POST | /api/remitos/{id}/cancelar |

Para consultar los esquemas completos, parámetros, filtros, cuerpos de solicitud y códigos de respuesta, acceder a Swagger UI:

    http://127.0.0.1:8000/docs

---

## 16. Notificaciones por correo electrónico

El sistema utiliza el servidor SMTP de Gmail mediante una conexión SSL.

Configuración utilizada:

- Servidor: smtp.gmail.com.
- Puerto: 465.

Para habilitar el envío de notificaciones, configurar en backend/.env:

    GMAIL_USUARIO=cuenta@gmail.com
    GMAIL_CLAVE_APLICACION=contraseña_de_aplicacion

Debe utilizarse una contraseña de aplicación de Google, cuando la cuenta admita esta funcionalidad, en lugar de la contraseña habitual de Gmail.

Las credenciales deben mantenerse fuera del repositorio.

Si las variables no se encuentran configuradas, el sistema registra una advertencia y omite el envío del correo.

Los errores de comunicación SMTP se registran mediante logging.

Los socios incluidos en los datos iniciales poseen direcciones ficticias del dominio example.test. Para probar un envío real, utilizar una dirección de correo válida y autorizada.

---

## 17. Compilación del frontend

Para generar una compilación optimizada:

    cd frontend
    npm run build

Los archivos compilados se generan en:

    frontend/dist/

Para visualizar localmente la compilación:

    npm run preview

La vista previa utiliza un servidor diferente al entorno de desarrollo.

Para conectar la vista previa con el backend, configurar la URL directa de la API antes de compilar y permitir el origen correspondiente en FRONTEND_ORIGINS.

La carpeta dist no debe versionarse, ya que puede generarse nuevamente.

---

## 18. Seguridad y control de versiones

No deben incorporarse al repositorio:

- Archivos .env con credenciales reales.
- Claves privadas de firma JWT.
- Bases de datos locales.
- Entornos virtuales de Python.
- Dependencias instaladas de Node.js.
- Archivos compilados.
- Archivos temporales.

Sí deben versionarse:

- Código fuente.
- requirements.txt.
- package.json.
- package-lock.json.
- Archivos .env.example.
- data.sql.
- Diagramas.
- Documentación.

Las plantillas .env.example contienen únicamente variables de configuración y valores no sensibles.

---

## 19. Solución de problemas frecuentes

### El frontend no puede conectarse al backend

Verificar que el backend esté ejecutándose en el puerto 8000.

Comprobar la configuración de VITE_API_BASE_URL y del proxy de Vite.

### Error 401 Unauthorized

El token de autenticación puede estar vencido o resultar inválido.

Cerrar sesión y volver a iniciar sesión.

### Error 403: Origen no permitido

Verificar que la dirección exacta del frontend esté incluida en FRONTEND_ORIGINS.

Reiniciar el backend después de modificar la configuración.

### Error al importar módulos de Python

Verificar que el entorno virtual esté activado y ejecutar:

    python -m pip install -r backend/requirements.txt

Iniciar el backend desde la raíz del proyecto.

### Error al instalar o ejecutar Vite

Verificar que la versión de Node.js sea compatible con la versión de Vite utilizada por el proyecto.

### No se envían correos electrónicos

Verificar:

- GMAIL_USUARIO.
- GMAIL_CLAVE_APLICACION.
- La configuración de seguridad de la cuenta de Google.
- La conexión a Internet.
- Que el destinatario tenga una dirección de correo válida.

### Error relacionado con JWT_SECRET_KEY

Comprobar que la variable no esté definida con un valor vacío.

Si se configura manualmente, debe contener al menos 32 bytes.

### Los usuarios iniciales no permiten iniciar sesión

Verificar que se estén utilizando los usuarios definidos en data.sql y que la base de datos haya sido inicializada correctamente.

Si se utiliza una base de datos anterior, pueden existir registros o configuraciones diferentes.

---

## 20. Integrantes

Grupo 19 — DAO 2026.

- Franco Lamberto.
- Edu Nilton Hurtado Sacsi.
- Bruno Bianchotti.
- Santiago Ceballos.
- Joaquín Ceballos.

---

## 21. Contexto académico

Proyecto desarrollado como Trabajo Práctico Integrador de la asignatura Desarrollo de Aplicaciones con Objetos, correspondiente a la carrera Ingeniería en Sistemas de Información de la Universidad Tecnológica Nacional, Facultad Regional Córdoba.

El desarrollo integra los conceptos de programación orientada a objetos, persistencia de datos, interfaces gráficas, arquitectura en capas y patrones de diseño.
