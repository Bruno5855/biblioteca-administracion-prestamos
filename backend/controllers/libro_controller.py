from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.libro_dto import (
    LibroCreateDTO,
    LibroResponseDTO,
    LibroUpdateDTO,
)
from ..repositories.libro_repository import LibroRepository
from ..services.libro_service import LibroService

router = APIRouter(prefix="/api/libros", tags=["Libros"])


def _get_service(session: Session) -> LibroService:
    return LibroService(LibroRepository(session))


def _http_exception(error: ValueError) -> HTTPException:
    message = str(error)
    if message.startswith("No existe"):
        error_status = status.HTTP_404_NOT_FOUND
    elif message.startswith("Ya existe"):
        error_status = status.HTTP_409_CONFLICT
    else:
        error_status = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=error_status, detail=message)


@router.get("/", response_model=list[LibroResponseDTO])
def find_all(session: Session = Depends(obtener_session)) -> list[LibroResponseDTO]:
    return [_to_dto(libro) for libro in _get_service(session).find_all()]


@router.get("/titulo/{titulo}", response_model=list[LibroResponseDTO])
def find_by_titulo(
    titulo: str,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    try:
        libros = _get_service(session).find_by_titulo(titulo)
    except ValueError as error:
        raise _http_exception(error) from error
    return [_to_dto(libro) for libro in libros]


@router.get("/autor/{autor}", response_model=list[LibroResponseDTO])
def find_by_autor(
    autor: str,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    try:
        libros = _get_service(session).find_by_autor(autor)
    except ValueError as error:
        raise _http_exception(error) from error
    return [_to_dto(libro) for libro in libros]


@router.get("/isbn/{isbn}", response_model=LibroResponseDTO)
def find_by_isbn(
    isbn: str,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    try:
        libro = _get_service(session).find_by_isbn(isbn)
    except ValueError as error:
        raise _http_exception(error) from error
    return _to_dto(libro)


@router.get("/{libro_id}", response_model=LibroResponseDTO)
def find_by_id(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    try:
        libro = _get_service(session).find_by_id(libro_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return _to_dto(libro)


@router.post("/", response_model=LibroResponseDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: LibroCreateDTO,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    try:
        libro = _get_service(session).create_libro(
            isbn=datos.isbn,
            titulo=datos.titulo,
            autor=datos.autor,
            editorial=datos.editorial,
            edicion=datos.edicion,
        )
    except ValueError as error:
        raise _http_exception(error) from error
    return _to_dto(libro)


@router.put("/{libro_id}", response_model=LibroResponseDTO)
def update(
    libro_id: int,
    datos: LibroUpdateDTO,
    session: Session = Depends(obtener_session),
) -> LibroResponseDTO:
    try:
        libro = _get_service(session).update_libro(
            libro_id,
            datos.model_dump(exclude_unset=True),
        )
    except ValueError as error:
        raise _http_exception(error) from error
    return _to_dto(libro)


@router.delete("/{libro_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> None:
    try:
        _get_service(session).delete_libro(libro_id)
    except ValueError as error:
        raise _http_exception(error) from error


def _to_dto(libro: object) -> LibroResponseDTO:
    return LibroResponseDTO.model_validate(libro)


    