from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..auth import get_current_operator
from ..database import obtener_session
from ..dtos.prestamo_alta_dto import (
    PrestamoAltaDTO,
    PrestamoAltaRespuestaDTO,
    PrestamoRegistradoDTO,
)
from ..dtos.prestamo_dto import DevolucionAltaDTO, DevolucionDTO
from ..models import Usuario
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
from ..services.reserva_service import build_reserva_service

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
        build_reserva_service(session),
    )


@router.post(
    "",
    response_model=PrestamoAltaRespuestaDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: PrestamoAltaDTO,
    service: PrestamoService = Depends(_get_service),
    operador: Usuario = Depends(get_current_operator),
) -> PrestamoAltaRespuestaDTO:
    return service.registrar_prestamo(datos, operador.id)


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


@router.get("", response_model=list[dict])
def get_all(service: PrestamoService = Depends(_get_service)) -> list[dict]:
    return [
        {
            "id": prestamo.id,
            "solicitud_id": prestamo.solicitud_id,
            "socio_id": prestamo.solicitud.socio_id,
            "ejemplar_id": prestamo.solicitud.ejemplar_id,
            "sede_retiro_id": prestamo.solicitud.retiro_id,
            "vence_fecha": prestamo.vence_fecha,
            "fecha_devolucion": prestamo.fecha_devolucion,
            "condicion_devolucion": prestamo.condicion_devolucion,
            "observaciones_devolucion": prestamo.observacion_devolucion or "",
            "responsable_entrega_id": prestamo.responsable_entrega_id,
            "responsable_devolucion_id": prestamo.responsable_devolucion_id,
        }
        for prestamo in service.get_all()
    ]


@router.post(
    "/solicitudes/{solicitud_id}/entregar",
    response_model=PrestamoRegistradoDTO,
    status_code=status.HTTP_201_CREATED,
)
def entregar_solicitud_interbibliotecaria(
    solicitud_id: int,
    service: PrestamoService = Depends(_get_service),
    operador: Usuario = Depends(get_current_operator),
) -> PrestamoRegistradoDTO:
    return service.entregar_solicitud_interbibliotecaria(
        solicitud_id,
        operador.id,
    )


@router.post("/{prestamo_id}/devolucion", response_model=DevolucionDTO)
def registrar_devolucion(
    prestamo_id: int,
    datos: DevolucionAltaDTO,
    service: PrestamoService = Depends(_get_service),
    operador: Usuario = Depends(get_current_operator),
) -> DevolucionDTO:
    datos_con_prestamo = datos.model_copy(
        update={"prestamo_id": prestamo_id}
    )
    return service.registrar_devolucion(datos_con_prestamo, operador.id)
