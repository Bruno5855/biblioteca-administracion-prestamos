from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.prestamo_alta_dto import (
    PrestamoAltaDTO,
    PrestamoAltaRespuestaDTO,
)
from ..dtos.prestamo_dto import DevolucionAltaDTO, DevolucionDTO
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.prestamo_repository import PrestamoRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.reserva_repository import ReservaRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.socio_repository import SocioRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.prestamo_service import PrestamoService

router = APIRouter(prefix="/api/prestamos", tags=["Préstamos"])


def _get_service(session: Session = Depends(obtener_session)) -> PrestamoService:
    return PrestamoService(
        PrestamoRepository(session),
        EjemplarRepository(session),
        SedeRepository(session),
        UsuarioRepository(session),
        LibroRepository(session),
        SocioRepository(session),
        SolicitudPrestamoRepository(session),
        ReservaRepository(session),
        RemitoRepository(session),
    )


@router.post(
    "",
    response_model=PrestamoAltaRespuestaDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: PrestamoAltaDTO,
    service: PrestamoService = Depends(_get_service),
) -> PrestamoAltaRespuestaDTO:
    return service.registrar_prestamo(datos)


@router.get("/activos")
def get_active(service: PrestamoService = Depends(_get_service)) -> list[dict]:
    return [
        {
            "id": prestamo.id,
            "solicitud_id": prestamo.solicitud_id,
            "socio_id": prestamo.solicitud.socio_id,
            "ejemplar_id": prestamo.solicitud.ejemplar_id,
            "sede_retiro_id": prestamo.solicitud.retiro_id,
            "vence_fecha": prestamo.vence_fecha,
        }
        for prestamo in service.get_active()
    ]


@router.post("/devoluciones", response_model=DevolucionDTO)
def registrar_devolucion(
    datos: DevolucionAltaDTO,
    service: PrestamoService = Depends(_get_service),
) -> DevolucionDTO:
    return service.registrar_devolucion(datos)
