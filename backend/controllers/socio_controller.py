from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.socio_actualizacion_dto import SocioActualizacionDTO
from ..dtos.socio_alta_dto import SocioAltaDTO
from ..dtos.socio_dto import SocioDTO
from ..repositories.socio_repository import SocioRepository
from ..services.socio_service import SocioService

router = APIRouter(prefix="/api/socios", tags=["Socios"])


def _get_service(session: Session = Depends(obtener_session)) -> SocioService:
    return SocioService(SocioRepository(session))


@router.post("", response_model=SocioDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: SocioAltaDTO,
    service: SocioService = Depends(_get_service),
) -> SocioDTO:
    return service.create(datos)


@router.get("", response_model=list[SocioDTO])
def get_all(
    service: SocioService = Depends(_get_service),
) -> list[SocioDTO]:
    return service.get_all()


@router.get("/{socio_id}", response_model=SocioDTO)
def get_by_id(
    socio_id: int,
    service: SocioService = Depends(_get_service),
) -> SocioDTO:
    return service.get_by_id(socio_id)


@router.put("/{socio_id}", response_model=SocioDTO)
@router.patch("/{socio_id}", response_model=SocioDTO)
def update(
    socio_id: int,
    datos: SocioActualizacionDTO,
    service: SocioService = Depends(_get_service),
) -> SocioDTO:
    return service.update(socio_id, datos)


@router.delete("/{socio_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    socio_id: int,
    service: SocioService = Depends(_get_service),
) -> None:
    service.delete(socio_id)


@router.patch("/{socio_id}/alta", response_model=SocioDTO)
def activate(
    socio_id: int,
    service: SocioService = Depends(_get_service),
) -> SocioDTO:
    return service.activate(socio_id)


@router.patch("/{socio_id}/baja", response_model=SocioDTO)
def deactivate(
    socio_id: int,
    service: SocioService = Depends(_get_service),
) -> SocioDTO:
    return service.deactivate(socio_id)
