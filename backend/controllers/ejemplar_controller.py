from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.ejemplar_dto import (
    EjemplarCreateDTO,
    EjemplarResponseDTO,
    EjemplarUpdateDTO,
)
from ..dtos.libro_dto import LibroResponseDTO
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.sede_repository import SedeRepository
from ..services.reserva_service import build_reserva_service
from ..services.ejemplar_service import EjemplarService

router = APIRouter(prefix="/api/ejemplares", tags=["Ejemplares"])


def _get_service(session: Session) -> EjemplarService:
    return EjemplarService(
        EjemplarRepository(session),
        LibroRepository(session),
        SedeRepository(session),
        build_reserva_service(session),
    )


@router.get("/", response_model=list[EjemplarResponseDTO])
def get_all(
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    return [
        EjemplarResponseDTO.model_validate(item)
        for item in _get_service(session).get_all()
    ]


@router.get("/libro/{libro_id}", response_model=list[EjemplarResponseDTO])
def get_by_book(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    items = _get_service(session).find_by_book(libro_id)
    return [EjemplarResponseDTO.model_validate(item) for item in items]


@router.get(
    "/sede-propietaria/{sede_id}",
    response_model=list[EjemplarResponseDTO],
)
def get_by_owner_site(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    items = _get_service(session).find_by_owner_site(sede_id)
    return [EjemplarResponseDTO.model_validate(item) for item in items]


@router.get("/sede-actual/{sede_id}", response_model=list[EjemplarResponseDTO])
def get_by_current_site(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    items = _get_service(session).find_by_current_site(sede_id)
    return [EjemplarResponseDTO.model_validate(item) for item in items]


@router.get(
    "/sede-propietaria/{sede_id}/libros",
    response_model=list[LibroResponseDTO],
)
def get_books_by_owner_site(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    libros = _get_service(session).find_books_by_owner_site(sede_id)
    return [LibroResponseDTO.model_validate(libro) for libro in libros]


@router.get("/condicion/{condicion}", response_model=list[EjemplarResponseDTO])
def get_by_condition(
    condicion: str,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    items = _get_service(session).find_by_condition(condicion)
    return [EjemplarResponseDTO.model_validate(item) for item in items]


@router.post(
    "/",
    response_model=EjemplarResponseDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: EjemplarCreateDTO,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).create(datos)
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.put("/{ejemplar_id}", response_model=EjemplarResponseDTO)
def update(
    ejemplar_id: int,
    datos: EjemplarUpdateDTO,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).update(ejemplar_id, datos)
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.delete("/{ejemplar_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> None:
    _get_service(session).delete(ejemplar_id)


@router.post("/{ejemplar_id}/reservar", response_model=EjemplarResponseDTO)
def reserve(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).reserve(ejemplar_id)
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/liberar", response_model=EjemplarResponseDTO)
def release(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).release(ejemplar_id)
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/activar", response_model=EjemplarResponseDTO)
def activate(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).activate(ejemplar_id)
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/desactivar", response_model=EjemplarResponseDTO)
def deactivate(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    ejemplar = _get_service(session).deactivate(ejemplar_id)
    return EjemplarResponseDTO.model_validate(ejemplar)
