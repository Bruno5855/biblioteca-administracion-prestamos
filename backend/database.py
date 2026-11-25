from collections.abc import Generator
from pathlib import Path
import sqlite3

from fastapi import Request
from sqlalchemy import URL, Connection, Engine, create_engine, event, inspect
from sqlalchemy.orm import Session, sessionmaker

from .models import Base

BACKEND_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BACKEND_DIR / "data" / "biblioteca.db"
DATA_SQL_PATH = BACKEND_DIR / "data" / "data.sql"


def _habilitar_claves_foraneas(
    dbapi_connection: sqlite3.Connection, connection_record: object
) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def inicializar_base_de_datos(
    database_path: Path = DATABASE_PATH,
) -> Engine:
    database_path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(database_path)))
    event.listen(engine, "connect", _habilitar_claves_foraneas)

    Base.metadata.create_all(engine)
    _migrar_reservas(engine)
    _migrar_prestamos(engine)
    _migrar_auth_sessions(engine)
    script = DATA_SQL_PATH.read_text(encoding="utf-8")
    with engine.begin() as connection:
        _ejecutar_script(connection, script)

    return engine


def _migrar_auth_sessions(engine: Engine) -> None:
    with engine.begin() as connection:
        connection.exec_driver_sql("DROP TABLE IF EXISTS auth_sessions")


def _migrar_reservas(engine: Engine) -> None:
    columnas = {
        columna["name"]
        for columna in inspect(engine).get_columns("reservas")
    }
    with engine.begin() as connection:
        if "ejemplar_id" not in columnas:
            connection.exec_driver_sql(
                "ALTER TABLE reservas "
                "ADD COLUMN ejemplar_id INTEGER REFERENCES ejemplares(id)"
            )
        if "fecha_limite_retiro" not in columnas:
            connection.exec_driver_sql(
                "ALTER TABLE reservas ADD COLUMN fecha_limite_retiro DATETIME"
            )


def _migrar_prestamos(engine: Engine) -> None:
    columnas = {
        columna["name"]
        for columna in inspect(engine).get_columns("prestamos")
    }
    with engine.begin() as connection:
        if "observacion_devolucion" not in columnas:
            connection.exec_driver_sql(
                "ALTER TABLE prestamos "
                "ADD COLUMN observacion_devolucion VARCHAR(500)"
            )


def _ejecutar_script(connection: Connection, script: str) -> None:
    for statement in script.split(";"):
        if statement.strip():
            connection.exec_driver_sql(statement)


def obtener_session(request: Request) -> Generator[Session, None, None]:
    session_factory: sessionmaker[Session] = request.app.state.session_factory
    with session_factory() as session:
        yield session
