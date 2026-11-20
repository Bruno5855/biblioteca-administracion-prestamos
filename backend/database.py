from collections.abc import Generator
from pathlib import Path
import sqlite3

from fastapi import Request
from sqlalchemy import URL, Connection, Engine, create_engine, event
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
    script = DATA_SQL_PATH.read_text(encoding="utf-8")
    with engine.begin() as connection:
        _ejecutar_script(connection, script)

    return engine


def _ejecutar_script(connection: Connection, script: str) -> None:
    for statement in script.split(";"):
        if statement.strip():
            connection.exec_driver_sql(statement)


def obtener_session(request: Request) -> Generator[Session, None, None]:
    session_factory: sessionmaker[Session] = request.app.state.session_factory
    with session_factory() as session:
        yield session
