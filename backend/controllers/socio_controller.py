from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.socio_actualizacion_dto import SocioActualizacionDTO
from ..dtos.socio_alta_dto import SocioAltaDTO
from ..dtos.socio_dto import SocioDTO
from ..repositories.socio_repository import SocioRepository
from ..services.socio_service import SocioService


router = APIRouter(prefix="/api/socios", tags=["Socios"])


def obtener_service(session: Session = Depends(obtener_session)) -> SocioService:
    return SocioService(SocioRepository(session))


@router.post("", response_model=SocioDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: SocioAltaDTO,
    service: SocioService = Depends(obtener_service),
) -> SocioDTO:
    try:
        return service.create(datos)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error


@router.get("", response_model=list[SocioDTO])
def get_all(
    service: SocioService = Depends(obtener_service),
) -> list[SocioDTO]:
    return service.get_all()


@router.get("/{socio_id}", response_model=SocioDTO)
def get_by_id(
    socio_id: int,
    service: SocioService = Depends(obtener_service),
) -> SocioDTO:
    socio = service.get_by_id(socio_id)
    if socio is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Socio no encontrado",
        )
    return socio


@router.put("/{socio_id}", response_model=SocioDTO)
@router.patch("/{socio_id}", response_model=SocioDTO)
def update(
    socio_id: int,
    datos: SocioActualizacionDTO,
    service: SocioService = Depends(obtener_service),
) -> SocioDTO:
    try:
        socio = service.update(socio_id, datos)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

    if socio is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Socio no encontrado",
        )
    return socio


@router.delete("/{socio_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    socio_id: int,
    service: SocioService = Depends(obtener_service),
) -> None:
    if not service.delete(socio_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Socio no encontrado",
        )


@router.patch("/{socio_id}/alta", response_model=SocioDTO)
def activate(
    socio_id: int,
    service: SocioService = Depends(obtener_service),
) -> SocioDTO:
    socio = service.activate(socio_id)
    if socio is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Socio no encontrado",
        )
    return socio


@router.patch("/{socio_id}/baja", response_model=SocioDTO)
def deactivate(
    socio_id: int,
    service: SocioService = Depends(obtener_service),
) -> SocioDTO:
    socio = service.deactivate(socio_id)
    if socio is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Socio no encontrado",
        )
    return socio

