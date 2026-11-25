from collections.abc import Callable

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.cambio_estado_remito_dto import CambioEstadoRemitoDTO
from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import DetalleRemitoAltaDTO, RemitoDTO
from ..repositories.detalle_remito_repository import DetalleRemitoRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.remito_service import RemitoService
from ..services.reserva_service import build_reserva_service

router = APIRouter(prefix="/api/remitos", tags=["Remitos"])


def _get_service(session: Session = Depends(obtener_session)) -> RemitoService:
    return RemitoService(
        RemitoRepository(session),
        SedeRepository(session),
        UsuarioRepository(session),
        DetalleRemitoRepository(session),
        SolicitudPrestamoRepository(session),
        build_reserva_service(session),
    )


@router.post("", response_model=RemitoDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: RemitoAltaDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return service.create(datos)


@router.get("", response_model=list[RemitoDTO])
def get_all(
    service: RemitoService = Depends(_get_service),
) -> list[RemitoDTO]:
    return service.get_all()


@router.get("/{remito_id}", response_model=RemitoDTO)
def get_by_id(
    remito_id: int,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return service.get_by_id(remito_id)


@router.post(
    "/{remito_id}/detalles",
    response_model=RemitoDTO,
    status_code=status.HTTP_201_CREATED,
)
def add_detail(
    remito_id: int,
    datos: DetalleRemitoAltaDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return service.add_detail(remito_id, datos)


@router.put("/{remito_id}", response_model=RemitoDTO)
@router.patch("/{remito_id}", response_model=RemitoDTO)
def update(
    remito_id: int,
    datos: RemitoActualizacionDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return service.update(remito_id, datos)


@router.delete("/{remito_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    remito_id: int,
    service: RemitoService = Depends(_get_service),
) -> Response:
    service.delete(remito_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{remito_id}/empaquetar", response_model=RemitoDTO)
def pack(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return _execute_transition(service.pack, remito_id, datos.usuario_id)


@router.post("/{remito_id}/despachar", response_model=RemitoDTO)
def dispatch(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return _execute_transition(service.dispatch, remito_id, datos.usuario_id)


@router.post("/{remito_id}/registrar-recepcion", response_model=RemitoDTO)
def register_receipt(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return _execute_transition(
        service.register_receipt,
        remito_id,
        datos.usuario_id,
    )


@router.post("/{remito_id}/cancelar", response_model=RemitoDTO)
def cancel(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(_get_service),
) -> RemitoDTO:
    return _execute_transition(service.cancel, remito_id, datos.usuario_id)


def _execute_transition(
    transition: Callable[[int, int], RemitoDTO],
    remito_id: int,
    usuario_id: int,
) -> RemitoDTO:
    return transition(remito_id, usuario_id)
