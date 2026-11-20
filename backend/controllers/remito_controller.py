from collections.abc import Callable

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.cambio_estado_remito_dto import CambioEstadoRemitoDTO
from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import RemitoDTO
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.remito_service import RemitoService

router = APIRouter(prefix="/api/remitos", tags=["Remitos"])


def obtener_service(session: Session = Depends(obtener_session)) -> RemitoService:
    return RemitoService(
        RemitoRepository(session),
        SedeRepository(session),
        UsuarioRepository(session),
    )


@router.post("", response_model=RemitoDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: RemitoAltaDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    try:
        return service.create(datos)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error


@router.get("", response_model=list[RemitoDTO])
def get_all(
    service: RemitoService = Depends(obtener_service),
) -> list[RemitoDTO]:
    return service.get_all()


@router.get("/{remito_id}", response_model=RemitoDTO)
def get_by_id(
    remito_id: int,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    remito = service.get_by_id(remito_id)
    if remito is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Remito no encontrado",
        )
    return remito


@router.put("/{remito_id}", response_model=RemitoDTO)
@router.patch("/{remito_id}", response_model=RemitoDTO)
def update(
    remito_id: int,
    datos: RemitoActualizacionDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    try:
        remito = service.update(remito_id, datos)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error

    if remito is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Remito no encontrado",
        )
    return remito


@router.delete("/{remito_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    remito_id: int,
    service: RemitoService = Depends(obtener_service),
) -> Response:
    if not service.delete(remito_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Remito no encontrado",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{remito_id}/empaquetar", response_model=RemitoDTO)
def empaquetar(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    return _ejecutar_transicion(
        service.empaquetar,
        remito_id,
        datos.usuario_id,
    )


@router.post("/{remito_id}/despachar", response_model=RemitoDTO)
def despachar(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    return _ejecutar_transicion(
        service.despachar,
        remito_id,
        datos.usuario_id,
    )


@router.post("/{remito_id}/registrar-recepcion", response_model=RemitoDTO)
def registrar_recepcion(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    return _ejecutar_transicion(
        service.registrar_recepcion,
        remito_id,
        datos.usuario_id,
    )


@router.post("/{remito_id}/cancelar", response_model=RemitoDTO)
def cancelar(
    remito_id: int,
    datos: CambioEstadoRemitoDTO,
    service: RemitoService = Depends(obtener_service),
) -> RemitoDTO:
    return _ejecutar_transicion(
        service.cancelar,
        remito_id,
        datos.usuario_id,
    )


def _ejecutar_transicion(
    transicionar: Callable[[int, int], RemitoDTO | None],
    remito_id: int,
    usuario_id: int,
) -> RemitoDTO:
    try:
        remito = transicionar(remito_id, usuario_id)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error

    if remito is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Remito no encontrado",
        )
    return remito