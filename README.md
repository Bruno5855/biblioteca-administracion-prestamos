# tpDAO

## Inicio de sesión del personal

El seed crea las cuentas `demo_operador_1`, `demo_operador_2` y
`demo_operador_3`, todas con la contraseña `1234` para pruebas locales. Las
contraseñas se guardan con hashes Argon2. No uses estas cuentas en entornos
expuestos ni en producción.

No hace falta configurar una clave manualmente: en el primer inicio, el backend
genera `backend/.jwt_secret` y la reutiliza en los siguientes. El archivo está
ignorado por Git. Si se define `JWT_SECRET_KEY` en el entorno, esa clave tiene
prioridad y debe contener al menos 32 bytes.

El login devuelve un JWT HS256 válido por ocho horas. React lo guarda en
`sessionStorage` y lo envía como Bearer token. Cerrar sesión elimina el token
del navegador.

## Alta de usuarios

Con una sesión iniciada, se pueden crear cuentas desde la sección
`Administración > Usuarios del Sistema`. El nombre de usuario debe tener entre
1 y 80 caracteres y la contraseña entre 8 y 256. El backend guarda la
contraseña con Argon2 y rechaza nombres de usuario duplicados.

Inicie el frontend con `npm run dev` desde `frontend`. Si la dirección del
navegador no es `http://localhost:5173`, incluya su origen exacto en
`FRONTEND_ORIGINS` (separando varios orígenes con comas). El cliente usa `/api`
por defecto a través del proxy de Vite; configure `VITE_API_BASE_URL` si el
backend está en otra dirección.