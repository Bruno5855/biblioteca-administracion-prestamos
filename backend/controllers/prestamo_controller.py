from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.prestamo_dto import DevolucionAltaDTO, DevolucionDTO
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.prestamo_repository import PrestamoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.prestamo_service import PrestamoService

router = APIRouter(prefix="/api/prestamos", tags=["Préstamos"])


def _get_service(session: Session = Depends(obtener_session)) -> PrestamoService:
    return PrestamoService(
        PrestamoRepository(session),
        EjemplarRepository(session),
        SedeRepository(session),
        UsuarioRepository(session),
    )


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
