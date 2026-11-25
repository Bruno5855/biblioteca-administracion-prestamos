from collections.abc import Generator
import os
from pathlib import Path
import sqlite3

from fastapi import Request
from sqlalchemy import URL, Connection, Engine, create_engine, event, inspect
from sqlalchemy.orm import Session, sessionmaker

from .models import Base
from .security import password_hasher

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
    script = DATA_SQL_PATH.read_text(encoding="utf-8")
    with engine.begin() as connection:
        _ejecutar_script(connection, script)
    _configurar_passwords_demo(engine)

    return engine


def _configurar_passwords_demo(engine: Engine) -> None:
    cuentas = (
        ("DEMO_ADMIN_PASSWORD", 1, "admin_demo"),
        ("DEMO_OPERATOR_PASSWORD", 2, "operador_demo"),
    )
    with engine.begin() as connection:
        for variable, usuario_id, nombre_usuario in cuentas:
            contraseña = os.getenv(variable)
            if not contraseña:
                continue
            resultado = connection.exec_driver_sql(
                "SELECT hash_clave FROM usuarios "
                "WHERE id = ? AND nombre_usuario = ?",
                (usuario_id, nombre_usuario),
            ).first()
            if resultado is None or not str(resultado[0]).startswith(
                "hash_de_prueba_"
            ):
                continue
            if len(contraseña) < 8:
                raise ValueError(f"{variable} debe tener al menos 8 caracteres")
            connection.exec_driver_sql(
                "UPDATE usuarios SET hash_clave = ? "
                "WHERE id = ? AND nombre_usuario = ?",
                (password_hasher.hash(contraseña), usuario_id, nombre_usuario),
            )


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
