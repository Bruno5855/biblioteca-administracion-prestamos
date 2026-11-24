from collections.abc import Callable

from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import DetalleRemitoAltaDTO, RemitoDTO
from ..models import DetalleRemito, Remito, Usuario
from ..repositories.detalle_remito_repository import DetalleRemitoRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from .exceptions import ConflictError

Transition = Callable[[Remito, Usuario], None]


class RemitoService:
    def __init__(
        self,
        remito_repository: RemitoRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
        detalle_repository: DetalleRemitoRepository,
        solicitud_repository: SolicitudPrestamoRepository,
    ) -> None:
        self.remito_repository = remito_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository
        self.detalle_repository = detalle_repository
        self.solicitud_repository = solicitud_repository

    def create(self, datos: RemitoAltaDTO) -> RemitoDTO:
        numero = datos.numero
        if self.remito_repository.get_by_numero(numero) is not None:
            raise ConflictError("Ya existe un remito con ese número")

        origen = self.sede_repository.get_by_id(datos.origen_id)
        if origen is None:
            raise LookupError("No existe la sede de origen")

        destino = self.sede_repository.get_by_id(datos.destino_id)
        if destino is None:
            raise LookupError("No existe la sede de destino")

        creador = self.usuario_repository.get_by_id(datos.creador_id)
        if creador is None:
            raise LookupError("No existe el usuario creador")

        remito = Remito(numero, origen, destino, creador)
        return self._to_dto(self.remito_repository.create(remito))

    def get_all(self) -> list[RemitoDTO]:
        return [
            self._to_dto(remito)
            for remito in self.remito_repository.get_all()
        ]

    def get_by_id(self, remito_id: int) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        return self._to_dto(remito)

    def add_detail(
        self,
        remito_id: int,
        datos: DetalleRemitoAltaDTO,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado":
            raise ConflictError(
                "Solo se pueden agregar ejemplares a remitos en estado Creado"
            )

        solicitud = self.solicitud_repository.get_by_id(datos.solicitud_id)
        if solicitud is None:
            raise LookupError("No existe la solicitud")
        if solicitud.estado.upper() not in {"APROBADA", "LISTA"}:
            raise ConflictError(
                "La solicitud debe estar aprobada o lista para retiro"
            )
        if solicitud.ejemplar is None or not solicitud.ejemplar.activo:
            raise ConflictError("La solicitud debe tener un ejemplar activo asignado")
        if (
            solicitud.origen_id != remito.origen_id
            or solicitud.retiro_id != remito.destino_id
        ):
            raise ConflictError(
                "El origen y destino de la solicitud deben coincidir con el remito"
            )
        if solicitud.ejemplar.sede_actual_id != remito.origen_id:
            raise ConflictError("El ejemplar no se encuentra en la sede de origen")
        if self.detalle_repository.exists_by_solicitud_id(solicitud.id):
            raise ConflictError("La solicitud ya está asignada a un remito")

        solicitud.ejemplar.disponible = False
        remito.detalles.append(DetalleRemito(solicitud=solicitud))
        return self._to_dto(self.remito_repository.update(remito))

    def update(
        self,
        remito_id: int,
        datos: RemitoActualizacionDTO,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado":
            raise ConflictError("Solo se pueden editar remitos en estado Creado")

        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")
        numero = cambios.get("numero", remito.numero)
        if numero != remito.numero:
            otro_remito = self.remito_repository.get_by_numero(numero)
            if otro_remito is not None:
                raise ConflictError("Ya existe un remito con ese número")

        origen_id = cambios.get("origen_id", remito.origen_id)
        destino_id = cambios.get("destino_id", remito.destino_id)
        if remito.detalles and (
            origen_id != remito.origen_id
            or destino_id != remito.destino_id
        ):
            raise ConflictError(
                "No se puede cambiar el origen o destino de un remito con detalles"
            )
        origen = self.sede_repository.get_by_id(origen_id)
        if origen is None:
            raise LookupError("No existe la sede de origen")
        destino = self.sede_repository.get_by_id(destino_id)
        if destino is None:
            raise LookupError("No existe la sede de destino")

        remito.numero = numero
        remito.origen = origen
        remito.destino = destino
        return self._to_dto(self.remito_repository.update(remito))

    def delete(self, remito_id: int) -> bool:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado" or remito.detalles:
            raise ConflictError(
                "No se pueden eliminar remitos con detalles o ya procesados"
            )
        if not self.remito_repository.delete(remito_id):
            raise LookupError("Remito no encontrado")
        return True

    def pack(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(
            remito_id,
            usuario_id,
            Remito.empaquetar,
            require_details=True,
        )

    def dispatch(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(remito_id, usuario_id, Remito.despachar)

    def register_receipt(
        self,
        remito_id: int,
        usuario_id: int,
    ) -> RemitoDTO:
        return self._transition(
            remito_id,
            usuario_id,
            Remito.registrar_recepcion,
        )

    def cancel(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(remito_id, usuario_id, Remito.cancelar)

    def _transition(
        self,
        remito_id: int,
        usuario_id: int,
        transition: Transition,
        require_details: bool = False,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")

        usuario = self.usuario_repository.get_by_id(usuario_id)
        if usuario is None:
            raise LookupError("No existe el usuario")

        if require_details and not remito.detalles:
            raise ConflictError("No se puede empaquetar un remito sin ejemplares")

        try:
            transition(remito, usuario)
        except ValueError as error:
            raise ConflictError(str(error)) from error
        self._update_contents_for_state(remito)
        return self._to_dto(self.remito_repository.update(remito))

    @staticmethod
    def _update_contents_for_state(remito: Remito) -> None:
        for detalle in remito.detalles:
            solicitud = detalle.solicitud
            ejemplar = solicitud.ejemplar
            if ejemplar is None:
                raise ConflictError("El detalle del remito no tiene un ejemplar asignado")

            if remito.estado_actual == "Empaquetado":
                ejemplar.disponible = False
            elif remito.estado_actual == "EnTransito":
                ejemplar.sede_actual_id = None
                ejemplar.disponible = False
            elif remito.estado_actual == "Recibido":
                ejemplar.sede_actual_id = remito.destino_id
                ejemplar.disponible = False
                solicitud.estado = "LISTA"
            elif remito.estado_actual == "Cancelado":
                ejemplar.sede_actual_id = remito.origen_id
                ejemplar.disponible = True
                solicitud.estado = "CANCELADA"

    @staticmethod
    def _to_dto(remito: Remito) -> RemitoDTO:
        return RemitoDTO(
            id=remito.id,
            numero=remito.numero,
            origen_id=remito.origen_id,
            destino_id=remito.destino_id,
            creador_id=remito.creador_id,
            estado_actual=remito.estado_actual,
            detalles=[
                {
                    "solicitud_id": detalle.solicitud_id,
                    "ejemplar_id": detalle.solicitud.ejemplar_id,
                }
                for detalle in remito.detalles
            ],
            cambios_estado=[
                {
                    "estado": cambio.estado,
                    "fecha_hora_inicio": cambio.fecha_hora_inicio,
                    "fecha_hora_fin": cambio.fecha_hora_fin,
                    "usuario_id": cambio.usuario_id,
                }
                for cambio in remito.cambios_estado
            ],
        )
