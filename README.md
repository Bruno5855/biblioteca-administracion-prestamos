# tpDAO

## Inicio de sesión del personal

El seed crea las cuentas `encargado_centro`, `encargado_norte` y
`encargado_sur`, con hashes Argon2 para las contraseñas de prueba. Las
contraseñas correspondientes se entregan al personal fuera del repositorio.
Los usuarios de prueba `admin_demo` y `operador_demo` ya no se crean.

No hace falta configurar una clave manualmente: en el primer inicio, el backend
genera `backend/.jwt_secret` y la reutiliza en los siguientes. El archivo está
ignorado por Git. Si se define `JWT_SECRET_KEY` en el entorno, esa clave tiene
prioridad y debe contener al menos 32 bytes.

El login devuelve un JWT HS256 válido por ocho horas. React lo guarda en
`sessionStorage` y lo envía como Bearer token. Cerrar sesión elimina el token
del navegador.

Inicie el frontend con `npm run dev` desde `frontend`. Si la dirección del
navegador no es `http://localhost:5173`, incluya su origen exacto en
`FRONTEND_ORIGINS` (separando varios orígenes con comas). El cliente usa `/api`
por defecto a través del proxy de Vite; configure `VITE_API_BASE_URL` si el
backend está en otra dirección.