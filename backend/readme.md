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

Al arrancar, el backend crea el esquema SQLite desde los modelos y carga los
datos de prueba de `backend/data/data.sql`. La base queda en
`backend/data/biblioteca.db`. El endpoint `GET /remitos/` lista los remitos.
Los datos usan `INSERT OR IGNORE`, por lo que no se duplican al reiniciar.