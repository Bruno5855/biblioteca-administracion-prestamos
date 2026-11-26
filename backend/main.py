from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import os

import uvicorn
from fastapi import Depends, FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import sessionmaker

from .controllers.ejemplar_controller import router as ejemplar_router
from .controllers.auth_controller import router as auth_router
from .controllers.libro_controller import router as libro_router
from .controllers.prestamo_controller import router as prestamo_router
from .controllers.remito_controller import router as remito_router
from .controllers.reserva_controller import router as reserva_router
from .controllers.sede_controller import router as sede_router
from .controllers.socio_controller import router as socio_router
from .controllers.solicitud_prestamo_controller import router as solicitud_prestamo_router
from .controllers.usuario_controller import router as usuario_router
from .database import inicializar_base_de_datos
from .auth import get_current_operator
from .security import get_jwt_secret
from .services.exceptions import ConflictError
from .services.reserva_service import build_reserva_service


def _exception_response(error: Exception, status_code: int) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"detail": str(error)},
    )


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    get_jwt_secret()
    engine = inicializar_base_de_datos()
    app.state.session_factory = sessionmaker(
        bind=engine,
        autoflush=False,
        expire_on_commit=False,
    )
    try:
        with app.state.session_factory() as session:
            build_reserva_service(session).regularize_expired_reservations()
        yield
    finally:
        engine.dispose()


app = FastAPI(title="Gestión de biblioteca", lifespan=lifespan)

FRONTEND_ORIGINS = {
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(FRONTEND_ORIGINS),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def protect_against_cross_origin_writes(request: Request, call_next):
    origin = request.headers.get("origin")
    if (
        request.method in {"POST", "PUT", "PATCH", "DELETE"}
        and origin is not None
        and origin not in FRONTEND_ORIGINS
    ):
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "Origen no permitido"},
        )
    return await call_next(request)


@app.exception_handler(ConflictError)
def handle_conflict(
    _request: Request,
    error: ConflictError,
) -> JSONResponse:
    return _exception_response(error, status.HTTP_409_CONFLICT)


@app.exception_handler(LookupError)
def handle_not_found(
    _request: Request,
    error: LookupError,
) -> JSONResponse:
    return _exception_response(error, status.HTTP_404_NOT_FOUND)


@app.exception_handler(ValueError)
def handle_validation_error(
    _request: Request,
    error: ValueError,
) -> JSONResponse:
    return _exception_response(error, status.HTTP_422_UNPROCESSABLE_ENTITY)


app.include_router(auth_router)
app.include_router(ejemplar_router, dependencies=[Depends(get_current_operator)])
app.include_router(libro_router, dependencies=[Depends(get_current_operator)])
app.include_router(prestamo_router, dependencies=[Depends(get_current_operator)])
app.include_router(remito_router, dependencies=[Depends(get_current_operator)])
app.include_router(reserva_router, dependencies=[Depends(get_current_operator)])
app.include_router(sede_router, dependencies=[Depends(get_current_operator)])
app.include_router(socio_router, dependencies=[Depends(get_current_operator)])
app.include_router(usuario_router, dependencies=[Depends(get_current_operator)])
app.include_router(
    solicitud_prestamo_router,
    dependencies=[Depends(get_current_operator)],
)


if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000)

