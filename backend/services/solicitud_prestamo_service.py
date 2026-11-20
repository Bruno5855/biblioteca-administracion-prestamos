from ..dtos.solicitud_prestamo_dto import (
    SolicitudPrestamoAltaDTO,
    SolicitudPrestamoDTO,
)
from ..models import SolicitudPrestamo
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

    def create(self, datos: SolicitudPrestamoAltaDTO) -> SolicitudPrestamoDTO:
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

        origen = self.sede_repository.get_active_by_id(ejemplar.sede_propietaria_id)
        if origen is None:
            raise LookupError(
                "No existe una sede de origen activa para el ejemplar "
                f"{datos.ejemplar_id}"
            )
        if self.sede_repository.get_active_by_id(datos.retiro_id) is None:
            raise LookupError(
                f"No existe una sede de retiro activa con id {datos.retiro_id}"
            )

        creador = self.usuario_repository.get_by_id(datos.creador_id)
        if creador is None:
            raise LookupError(f"No existe un usuario con id {datos.creador_id}")
        if not creador.activo:
            raise ConflictError(f"El usuario {datos.creador_id} no está activo")

        operaciones_activas = self.repository.contar_operaciones_activas(socio.id)
        if operaciones_activas >= 3:
            raise ConflictError(
                "El socio ya tiene el máximo de 3 solicitudes o préstamos activos"
            )

        solicitud = SolicitudPrestamo(
            tipo=(
                "LOCAL"
                if origen.id == datos.retiro_id
                else "INTERBIBLIOTECARIO"
            ),
            estado="APROBADA",
            socio_id=socio.id,
            libro_id=ejemplar.libro_id,
            creador_id=creador.id,
            ejemplar_id=ejemplar.id,
            origen_id=origen.id,
            retiro_id=datos.retiro_id,
        )
        ejemplar.disponible = False
        return self._to_dto(self.repository.create(solicitud))

    def get_all(self) -> list[SolicitudPrestamoDTO]:
        return [self._to_dto(solicitud) for solicitud in self.repository.get_all()]

    @staticmethod
    def _to_dto(solicitud: SolicitudPrestamo) -> SolicitudPrestamoDTO:
        return SolicitudPrestamoDTO.model_validate(solicitud)
