from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.libro_dto import LibroCreateDTO, LibroResponseDTO, LibroUpdateDTO
from ..repositories.libro_repository import LibroRepository
from ..services.libro_service import LibroService

router = APIRouter(prefix="/api/libros", tags=["Libros"])


def _get_service(session: Session) -> LibroService:
    return LibroService(LibroRepository(session))


@router.get("/", response_model=list[LibroResponseDTO])
def get_all(session: Session = Depends(obtener_session)) -> list[LibroResponseDTO]:
    return [_to_dto(libro) for libro in _get_service(session).get_all()]


@router.get("/titulo/{titulo}", response_model=list[LibroResponseDTO])
def get_by_title(
    titulo: str,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    libros = _get_service(session).find_by_title(titulo)
    return [_to_dto(libro) for libro in libros]


@router.get("/autor/{autor}", response_model=list[LibroResponseDTO])
def get_by_author(
    autor: str,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    libros = _get_service(session).find_by_author(autor)
    return [_to_dto(libro) for libro in libros]


@router.get("/isbn/{isbn}", response_model=LibroResponseDTO)
def get_by_isbn(
    isbn: str,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    return _to_dto(_get_service(session).find_by_isbn(isbn))


@router.get("/{libro_id}", response_model=LibroResponseDTO)
def get_by_id(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    return _to_dto(_get_service(session).get_by_id(libro_id))


@router.post("/", response_model=LibroResponseDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: LibroCreateDTO,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    return _to_dto(_get_service(session).create(datos))


@router.put("/{libro_id}", response_model=LibroResponseDTO)
def update(
    libro_id: int,
    datos: LibroUpdateDTO,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    return _to_dto(_get_service(session).update(libro_id, datos))


@router.delete("/{libro_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> None:
    _get_service(session).delete(libro_id)


def _to_dto(libro: object) -> LibroResponseDTO:
    return LibroResponseDTO.model_validate(libro)
