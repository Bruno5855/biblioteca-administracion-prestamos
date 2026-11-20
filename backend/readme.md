# Backend

## Inicializar la base de datos

Instala las dependencias desde la raíz del proyecto:

```powershell
python -m pip install -r backend\requirements.txt
```

Desde la raíz, ejecuta:

```powershell
python -m backend.main
```

El backend crea el esquema SQLite a partir de los modelos SQLAlchemy y carga
los datos de prueba de `backend/data/data.sql`. La base queda en
`backend/data/biblioteca.db`. Los datos usan `INSERT OR IGNORE`, por lo que
volver a ejecutar el comando no duplica los registros de prueba.