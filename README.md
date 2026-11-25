# tpDAO

## Inicio de sesión del personal

Las cuentas de demostración se habilitan asignándoles contraseñas iniciales mediante
variables de entorno. Configure contraseñas distintas de al menos 12 caracteres
antes de iniciar el backend. La inicialización reemplaza el hash ficticio de cada
cuenta una sola vez; los hashes válidos y los IDs de usuario se conservan en
reinicios posteriores.

Si no se configuró la contraseña inicial de `admin_demo`, al abrir la aplicación
localmente aparecerá una pantalla para crearla. La clave se guarda como hash y la
configuración queda deshabilitada después de usarse. Ese paso solo se permite
desde este equipo.

Inicie el frontend con `npm run dev` desde `frontend`. Si la dirección del
navegador no es `http://localhost:5173`, incluya su origen exacto en
`FRONTEND_ORIGINS` (separando varios orígenes con comas). El cliente usa
`http://localhost:8000/api` por defecto; configure `VITE_API_BASE_URL` si el
backend está en otra dirección. Para despliegues HTTPS, configure
`AUTH_COOKIE_SECURE=true`.

Ingrese en la pantalla de RedBiblio con `admin_demo` o `operador_demo` y la
contraseña configurada para esa cuenta. La cookie de sesión es HttpOnly, dura
ocho horas y se invalida al cerrar sesión.