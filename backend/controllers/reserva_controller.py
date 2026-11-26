from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from ..auth import get_current_operator
from ..database import obtener_session
from ..dtos.reserva_alta_dto import ReservaAltaDTO
from ..dtos.reserva_dto import ReservaDTO
from ..models import Usuario
from ..services.reserva_service import build_reserva_service

router = APIRouter(prefix="/api/reservas", tags=["Reservas"])


@router.post(
    "",
    response_model=ReservaDTO,
    status_code=status.HTTP_201_CREATED,
)
def create(
    datos: ReservaAltaDTO,
    session: Session = Depends(obtener_session),
    operador: Usuario = Depends(get_current_operator),
) -> ReservaDTO:
    reserva = build_reserva_service(session).create(datos, operador.id)
    return ReservaDTO.model_validate(reserva)


@router.get("", response_model=list[ReservaDTO])
def get_all(
    socio_id: int | None = Query(default=None, gt=0),
    estado: str | None = None,
    session: Session = Depends(obtener_session),
) -> list[ReservaDTO]:
    reservas = build_reserva_service(session).get_all(socio_id, estado)
    return [ReservaDTO.model_validate(reserva) for reserva in reservas]


@router.get("/{reserva_id}", response_model=ReservaDTO)
def get_by_id(
    reserva_id: int,
    session: Session = Depends(obtener_session),
) -> ReservaDTO:
    reserva = build_reserva_service(session).get_by_id(reserva_id)
    return ReservaDTO.model_validate(reserva)


@router.post("/{reserva_id}/retirar", response_model=ReservaDTO)
def withdraw(
    reserva_id: int,
    session: Session = Depends(obtener_session),
    operador: Usuario = Depends(get_current_operator),
) -> ReservaDTO:
    reserva = build_reserva_service(session).retirar(
        reserva_id,
        operador.id,
    )
    return ReservaDTO.model_validate(reserva)


@router.post("/{reserva_id}/cancelar", response_model=ReservaDTO)
def cancel(
    reserva_id: int,
    session: Session = Depends(obtener_session),
) -> ReservaDTO:
    reserva = build_reserva_service(session).cancelar(reserva_id)
    return ReservaDTO.model_validate(reserva)