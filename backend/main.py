from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from sqlalchemy.orm import sessionmaker

from .controllers.ejemplar_controller import router as ejemplar_router
from .controllers.libro_controller import router as libro_router
from .controllers.remito_controller import router as remito_router
from .controllers.sede_controller import router as sede_router
from .controllers.socio_controller import router as socio_router
from .database import inicializar_base_de_datos


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine = inicializar_base_de_datos()
    app.state.session_factory = sessionmaker(
        bind=engine,
        autoflush=False,
        expire_on_commit=False,
    )
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(title="Gestión de biblioteca", lifespan=lifespan)
app.include_router(ejemplar_router)
app.include_router(libro_router)
app.include_router(remito_router)
app.include_router(sede_router)
app.include_router(socio_router)


if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000)

