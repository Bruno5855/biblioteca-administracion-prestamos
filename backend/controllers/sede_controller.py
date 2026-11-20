from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.sede_dto import (
    SedeAltaDTO,
    SedeModificacionDTO,
    SedeEstadoDTO,
    SedeDTO,
)
from ..repositories.sede_repository import SedeRepository
from ..services.sede_service import SedeService


router = APIRouter(
    prefix="/api/sedes",
    tags=["Sedes"],
)


def obtener_service(
    session: Session = Depends(obtener_session),
) -> SedeService:
    repository = SedeRepository(session)
    return SedeService(repository)


@router.post(
    "",
    response_model=SedeDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: SedeAltaDTO,
    service: SedeService = Depends(obtener_service),
) -> SedeDTO:
    try:
        return service.create(datos)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error


@router.get("", response_model=list[SedeDTO])
def get_all(
    service: SedeService = Depends(obtener_service),
) -> list[SedeDTO]:
    return service.get_all()


@router.get("/{sede_id}", response_model=SedeDTO)
def get_by_id(
    sede_id: int,
    service: SedeService = Depends(obtener_service),
) -> SedeDTO:
    try:
        return service.get_by_id(sede_id)
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error


@router.put("/{sede_id}", response_model=SedeDTO)
def update(
    sede_id: int,
    datos: SedeModificacionDTO,
    service: SedeService = Depends(obtener_service),
) -> SedeDTO:
    try:
        return service.update(sede_id, datos)
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error


@router.patch("/{sede_id}/estado", response_model=SedeDTO)
def cambiar_estado(
    sede_id: int,
    datos: SedeEstadoDTO,
    service: SedeService = Depends(obtener_service),
) -> SedeDTO:
    try:
        return service.cambiar_estado(sede_id, datos.activa)
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error