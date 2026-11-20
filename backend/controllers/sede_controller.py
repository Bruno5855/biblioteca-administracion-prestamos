from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.sede_dto import (
    SedeAltaDTO,
    SedeModificacionDTO,
    SedeDTO,
)
from ..repositories.sede_repository import SedeRepository
from ..services.sede_service import SedeService

router = APIRouter(prefix="/api/sedes", tags=["Sedes"])


def _get_service(session: Session = Depends(obtener_session)) -> SedeService:
    return SedeService(SedeRepository(session))


@router.post("", response_model=SedeDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: SedeAltaDTO,
    service: SedeService = Depends(_get_service),
) -> SedeDTO:
    return service.create(datos)


@router.get("", response_model=list[SedeDTO])
def get_all(
    service: SedeService = Depends(_get_service),
) -> list[SedeDTO]:
    return service.get_all()


@router.get("/{sede_id}", response_model=SedeDTO)
def get_by_id(
    sede_id: int,
    service: SedeService = Depends(_get_service),
) -> SedeDTO:
    return service.get_by_id(sede_id)


@router.put("/{sede_id}", response_model=SedeDTO)
@router.patch("/{sede_id}", response_model=SedeDTO)
def update(
    sede_id: int,
    datos: SedeModificacionDTO,
    service: SedeService = Depends(_get_service),
) -> SedeDTO:
    return service.update(sede_id, datos)


@router.patch("/{sede_id}/alta", response_model=SedeDTO)
def activate(
    sede_id: int,
    service: SedeService = Depends(_get_service),
) -> SedeDTO:
    return service.activate(sede_id)


@router.patch("/{sede_id}/baja", response_model=SedeDTO)
def deactivate(
    sede_id: int,
    service: SedeService = Depends(_get_service),
) -> SedeDTO:
    return service.deactivate(sede_id)
