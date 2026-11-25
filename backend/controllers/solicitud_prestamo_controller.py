from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..auth import get_current_operator
from ..database import obtener_session
from ..dtos.solicitud_prestamo_dto import (
    SolicitudPrestamoAltaDTO,
    SolicitudPrestamoDTO,
)
from ..models import Usuario
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.socio_repository import SocioRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.solicitud_prestamo_service import SolicitudPrestamoService

router = APIRouter(
    prefix="/api/solicitudes",
    tags=["Solicitudes de préstamo"],
)


def _get_service(
    session: Session = Depends(obtener_session),
) -> SolicitudPrestamoService:
    return SolicitudPrestamoService(
        SolicitudPrestamoRepository(session),
        EjemplarRepository(session),
        SedeRepository(session),
        SocioRepository(session),
        UsuarioRepository(session),
    )


@router.post(
    "",
    response_model=SolicitudPrestamoDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: SolicitudPrestamoAltaDTO,
    service: SolicitudPrestamoService = Depends(_get_service),
    operador: Usuario = Depends(get_current_operator),
) -> SolicitudPrestamoDTO:
    return service.create(datos, operador.id)


@router.get("", response_model=list[SolicitudPrestamoDTO])
def get_all(
    service: SolicitudPrestamoService = Depends(_get_service),
) -> list[SolicitudPrestamoDTO]:
    return service.get_all()
