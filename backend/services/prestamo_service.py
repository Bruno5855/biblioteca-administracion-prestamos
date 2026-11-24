from datetime import datetime

from sqlalchemy.exc import SQLAlchemyError

from ..dtos.prestamo_dto import DevolucionAltaDTO, DevolucionDTO
from ..models import (
    CambioEstadoRemito,
    DetalleRemito,
    Inhabilitacion,
    Prestamo,
    Remito,
)
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.prestamo_repository import PrestamoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.usuario_repository import UsuarioRepository
from .base_service import BaseService
from .exceptions import ConflictError


class PrestamoService(BaseService[Prestamo]):
    def __init__(
        self,
        repository: PrestamoRepository,
        ejemplar_repository: EjemplarRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
    ) -> None:
        super().__init__(repository)
        self.session = repository.session
        self.ejemplar_repository = ejemplar_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository

    def registrar_devolucion(self, datos: DevolucionAltaDTO) -> DevolucionDTO:
        prestamo = self.repository.get_by_id(datos.prestamo_id)
        if prestamo is None:
            raise LookupError(
                f"No existe un préstamo con id {datos.prestamo_id}"
            )
        if prestamo.fecha_devolucion is not None:
            raise ConflictError(
                "El préstamo ya fue devuelto; no se admite una segunda devolución"
            )

        solicitud = prestamo.solicitud
        ejemplar = solicitud.ejemplar
        if ejemplar is None:
            raise ConflictError("El préstamo no tiene un ejemplar asignado")

        sede_recepcion = self.sede_repository.get_by_id(
            datos.sede_recepcion_id
        )
        if sede_recepcion is None:
            raise LookupError("No existe la sede de recepción")
        if not sede_recepcion.activa:
            raise ConflictError("La sede de recepción está inactiva")
        if datos.sede_recepcion_id != solicitud.retiro_id:
            raise ConflictError(
                "El socio debe devolver el ejemplar en la sede donde retiró"
            )

        responsable = self.usuario_repository.get_by_id(datos.responsable_id)
        if responsable is None:
            raise LookupError("No existe el usuario responsable")
        if not responsable.activo:
            raise ConflictError("El usuario responsable está inactivo")

        condicion = datos.condicion.strip().upper()
        if condicion not in {"APTO", "DAÑADO"}:
            raise ValueError("La condición debe ser APTO o DAÑADO")

        observacion = datos.observacion.strip()
        ahora = datetime.now()
        remito_retorno_id: int | None = None
        inhabilitacion_id: int | None = None

        try:
            prestamo.fecha_devolucion = ahora
            prestamo.condicion_devolucion = condicion
            prestamo.observacion_devolucion = observacion or None
            prestamo.responsable_devolucion_id = responsable.id

            ejemplar.sede_actual_id = sede_recepcion.id
            ejemplar.disponible = False

            if condicion == "DAÑADO":
                ejemplar.condicion = "DAÑADO"
                ejemplar.disponible = False
                inhabilitacion = Inhabilitacion(
                    prestamo_id=prestamo.id,
                    fecha_apertura=ahora,
                    motivo=(
                        observacion
                        or "Daño registrado al recibir la devolución"
                    ),
                )
                self.session.add(inhabilitacion)
                self.session.flush()
                inhabilitacion_id = inhabilitacion.id
            else:
                ejemplar.condicion = "APTO"
                if ejemplar.sede_propietaria_id == sede_recepcion.id:
                    ejemplar.disponible = True

            if ejemplar.sede_propietaria_id != sede_recepcion.id:
                remito_retorno = Remito(
                    numero=f"RET-{ahora:%Y%m%d}-{prestamo.id}",
                    origen=sede_recepcion,
                    destino=ejemplar.sede_propietaria,
                    creador=responsable,
                )
                remito_retorno.detalles = [
                    DetalleRemito(solicitud=solicitud)
                ]
                remito_retorno.estado_actual = "Creado"
                self.session.add(remito_retorno)
                self.session.flush()
                remito_retorno_id = remito_retorno.id

            self.session.commit()
            self.session.refresh(prestamo)
        except SQLAlchemyError:
            self.session.rollback()
            raise

        return DevolucionDTO(
            prestamo_id=prestamo.id,
            socio_id=solicitud.socio_id,
            ejemplar_id=ejemplar.id,
            sede_recepcion_id=sede_recepcion.id,
            fecha_devolucion=ahora,
            condicion=condicion,
            observacion=observacion,
            responsable_devolucion_id=responsable.id,
            remito_retorno_id=remito_retorno_id,
            inhabilitacion_id=inhabilitacion_id,
        )

    def get_active(self) -> list[Prestamo]:
        return [
            prestamo
            for prestamo in self.repository.get_all()
            if prestamo.fecha_devolucion is None
        ]
