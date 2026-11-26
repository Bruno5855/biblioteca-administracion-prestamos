from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError

from ..dtos.solicitud_prestamo_dto import (
    SolicitudPrestamoAltaDTO,
    SolicitudPrestamoDTO,
)
from ..models import Reserva, SolicitudPrestamo
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.socio_repository import SocioRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from .exceptions import ConflictError


class SolicitudPrestamoService:
    def __init__(
        self,
        repository: SolicitudPrestamoRepository,
        ejemplar_repository: EjemplarRepository,
        sede_repository: SedeRepository,
        socio_repository: SocioRepository,
        usuario_repository: UsuarioRepository,
    ) -> None:
        self.repository = repository
        self.ejemplar_repository = ejemplar_repository
        self.sede_repository = sede_repository
        self.socio_repository = socio_repository
        self.usuario_repository = usuario_repository

    def create(
        self,
        datos: SolicitudPrestamoAltaDTO,
        creador_id: int,
    ) -> SolicitudPrestamoDTO:
        socio = self.socio_repository.get_by_id(datos.socio_id)
        if socio is None:
            raise LookupError(f"No existe un socio con id {datos.socio_id}")
        if not socio.activo:
            raise ConflictError(f"El socio {datos.socio_id} no está activo")

        ejemplar = self.ejemplar_repository.get_by_id(datos.ejemplar_id)
        if ejemplar is None:
            raise LookupError(
                f"No existe un ejemplar activo con id {datos.ejemplar_id}"
            )
        if not ejemplar.disponible:
            raise ConflictError(
                f"El ejemplar {datos.ejemplar_id} no está disponible"
            )

        if ejemplar.sede_actual_id is None:
            raise ConflictError(
                f"El ejemplar {datos.ejemplar_id} está en tránsito y no puede asignarse"
            )
        if ejemplar.condicion.upper() in {"DAÑADO", "DANADO"}:
            raise ConflictError(
                f"El ejemplar {datos.ejemplar_id} está dañado y no puede asignarse"
            )

        origen = self.sede_repository.get_active_by_id(ejemplar.sede_actual_id)
        if origen is None:
            raise LookupError(
                "No existe una sede de origen activa para el ejemplar "
                f"{datos.ejemplar_id}"
            )
        retiro = self.sede_repository.get_active_by_id(datos.retiro_id)
        if retiro is None:
            raise LookupError(
                f"No existe una sede de retiro activa con id {datos.retiro_id}"
            )
        tipo = "LOCAL" if origen.id == retiro.id else "INTERBIBLIOTECARIO"

        if tipo == "INTERBIBLIOTECARIO":
            reserva_prioritaria = (
                select(Reserva.id)
                .where(
                    Reserva.libro_id == ejemplar.libro_id,
                    Reserva.sede_retiro_id == origen.id,
                    func.upper(Reserva.estado).in_(["ACTIVA", "LISTA"]),
                )
                .limit(1)
            )
            if self.repository.session.scalar(reserva_prioritaria) is not None:
                raise ConflictError(
                    "Hay reservas locales pendientes para este ejemplar; "
                    "tiene prioridad sobre la solicitud interbibliotecaria"
                )

        creador = self.usuario_repository.get_by_id(creador_id)
        if creador is None:
            raise LookupError(f"No existe un usuario con id {creador_id}")
        if not creador.activo:
            raise ConflictError(f"El usuario {creador_id} no está activo")

        operaciones_activas = self.repository.contar_operaciones_activas(socio.id)
        if operaciones_activas >= 3:
            raise ConflictError(
                "El socio ya tiene el máximo de 3 solicitudes o préstamos activos"
            )
        if self.repository.has_open_operation_for_isbn(socio.id, ejemplar.libro_id):
            raise ConflictError(
                "El socio ya tiene una operación abierta para este libro"
            )
        if self.repository.has_open_reservation_for_isbn(
            socio.id,
            ejemplar.libro_id,
        ):
            raise ConflictError(
                "El socio ya tiene una reserva abierta para este libro"
            )

        solicitud = SolicitudPrestamo(
            tipo=tipo,
            estado="PENDIENTE_TRASLADO" if tipo == "INTERBIBLIOTECARIO" else "APROBADA",
            socio_id=socio.id,
            libro_id=ejemplar.libro_id,
            creador_id=creador.id,
            ejemplar_id=ejemplar.id,
            origen_id=origen.id,
            retiro_id=retiro.id,
        )
        try:
            if not self.ejemplar_repository.claim_for_assignment(ejemplar):
                raise ConflictError(
                    f"El ejemplar {datos.ejemplar_id} ya fue asignado a otra operación"
                )
            created = self.repository.create(solicitud)
        except SQLAlchemyError:
            self.repository.session.rollback()
            raise
        return self._to_dto(created)

    def get_all(self) -> list[SolicitudPrestamoDTO]:
        return [self._to_dto(solicitud) for solicitud in self.repository.get_all()]

    @staticmethod
    def _to_dto(solicitud: SolicitudPrestamo) -> SolicitudPrestamoDTO:
        return SolicitudPrestamoDTO.model_validate(solicitud)
