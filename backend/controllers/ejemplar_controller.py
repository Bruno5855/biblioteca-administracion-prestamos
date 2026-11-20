from fastapi import APIRouter, Depends, HTTPException, status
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
from ..services.ejemplar_service import EjemplarService

router = APIRouter(prefix="/api/ejemplares", tags=["Ejemplares"])


def _get_service(session: Session) -> EjemplarService:
    return EjemplarService(
        EjemplarRepository(session),
        LibroRepository(session),
        SedeRepository(session),
    )


def _http_exception(error: ValueError) -> HTTPException:
    message = str(error)
    if message.startswith("No existe"):
        error_status = status.HTTP_404_NOT_FOUND
    elif message.startswith("Ya existe"):
        error_status = status.HTTP_409_CONFLICT
    else:
        error_status = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=error_status, detail=message)


@router.get("/", response_model=list[EjemplarResponseDTO])
def find_all(
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    return [
        EjemplarResponseDTO.model_validate(ejemplar)
        for ejemplar in _get_service(session).find_all()
    ]


@router.get("/libro/{libro_id}", response_model=list[EjemplarResponseDTO])
def find_by_libro(
    libro_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    try:
        ejemplares = _get_service(session).find_by_libro(libro_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return [EjemplarResponseDTO.model_validate(item) for item in ejemplares]


@router.get(
    "/sede-propietaria/{sede_id}",
    response_model=list[EjemplarResponseDTO],
)
def find_by_sede_propietaria(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    try:
        ejemplares = _get_service(session).find_by_sede_propietaria(sede_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return [EjemplarResponseDTO.model_validate(item) for item in ejemplares]


@router.get("/sede-actual/{sede_id}", response_model=list[EjemplarResponseDTO])
def find_by_sede_actual(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    try:
        ejemplares = _get_service(session).find_by_sede_actual(sede_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return [EjemplarResponseDTO.model_validate(item) for item in ejemplares]


@router.get(
    "/sede-propietaria/{sede_id}/libros",
    response_model=list[LibroResponseDTO],
)
def find_libros_by_sede_propietaria(
    sede_id: int,
    session: Session = Depends(obtener_session),
) -> list[LibroResponseDTO]:
    try:
        libros = _get_service(session).find_libros_by_sede_propietaria(sede_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return [LibroResponseDTO.model_validate(libro) for libro in libros]


@router.get("/condicion/{condicion}", response_model=list[EjemplarResponseDTO])
def find_by_condicion(
    condicion: str,
    session: Session = Depends(obtener_session),
) -> list[EjemplarResponseDTO]:
    try:
        ejemplares = _get_service(session).find_by_condicion(condicion)
    except ValueError as error:
        raise _http_exception(error) from error
    return [EjemplarResponseDTO.model_validate(item) for item in ejemplares]


@router.post(
    "/",
    response_model=EjemplarResponseDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: EjemplarCreateDTO,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).create_ejemplar(
            codigo=datos.codigo,
            condicion=datos.condicion,
            libro_id=datos.libro_id,
            sede_propietaria_id=datos.sede_propietaria_id,
            sede_actual_id=datos.sede_actual_id,
        )
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.put("/{ejemplar_id}", response_model=EjemplarResponseDTO)
def update(
    ejemplar_id: int,
    datos: EjemplarUpdateDTO,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).update_ejemplar(
            ejemplar_id,
            datos.model_dump(exclude_unset=True),
        )
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.delete("/{ejemplar_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> None:
    try:
        _get_service(session).delete_ejemplar(ejemplar_id)
    except ValueError as error:
        raise _http_exception(error) from error


@router.post("/{ejemplar_id}/reservar", response_model=EjemplarResponseDTO)
def reservar(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).reservar(ejemplar_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/liberar", response_model=EjemplarResponseDTO)
def liberar(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).liberar(ejemplar_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/activar", response_model=EjemplarResponseDTO)
def activar(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).activar(ejemplar_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)


@router.post("/{ejemplar_id}/desactivar", response_model=EjemplarResponseDTO)
def desactivar(
    ejemplar_id: int,
    session: Session = Depends(obtener_session),
) -> EjemplarResponseDTO:
    try:
        ejemplar = _get_service(session).desactivar(ejemplar_id)
    except ValueError as error:
        raise _http_exception(error) from error
    return EjemplarResponseDTO.model_validate(ejemplar)
