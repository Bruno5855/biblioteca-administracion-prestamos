from collections.abc import Callable

from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import RemitoDTO
from ..models import Remito, Usuario
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.usuario_repository import UsuarioRepository
from .exceptions import ConflictError

Transition = Callable[[Remito, Usuario], None]


class RemitoService:
    def __init__(
        self,
        remito_repository: RemitoRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
    ) -> None:
        self.remito_repository = remito_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository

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
        if not self.remito_repository.delete(remito_id):
            raise LookupError("Remito no encontrado")
        return True

    def pack(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(remito_id, usuario_id, Remito.empaquetar)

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
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")

        usuario = self.usuario_repository.get_by_id(usuario_id)
        if usuario is None:
            raise LookupError("No existe el usuario")

        try:
            transition(remito, usuario)
        except ValueError as error:
            raise ConflictError(str(error)) from error
        return self._to_dto(self.remito_repository.update(remito))

    @staticmethod
    def _to_dto(remito: Remito) -> RemitoDTO:
        return RemitoDTO(
            id=remito.id,
            numero=remito.numero,
            origen_id=remito.origen_id,
            destino_id=remito.destino_id,
            creador_id=remito.creador_id,
            estado_actual=remito.estado_actual,
        )
