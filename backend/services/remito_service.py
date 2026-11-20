from collections.abc import Callable

from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import RemitoDTO
from ..models import Remito, Usuario
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.usuario_repository import UsuarioRepository

Transicion = Callable[[Remito, Usuario], None]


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
        numero = self._validar_numero(datos.numero)
        if self.remito_repository.get_by_numero(numero) is not None:
            raise ValueError("Ya existe un remito con ese número")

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

    def get_by_id(self, remito_id: int) -> RemitoDTO | None:
        remito = self.remito_repository.get_by_id(remito_id)
        return self._to_dto(remito) if remito is not None else None

    def update(
        self,
        remito_id: int,
        datos: RemitoActualizacionDTO,
    ) -> RemitoDTO | None:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            return None
        if remito.estado_actual != "Creado":
            raise ValueError("Solo se pueden editar remitos en estado Creado")

        numero = (
            self._validar_numero(datos.numero)
            if datos.numero is not None
            else remito.numero
        )
        if numero != remito.numero:
            otro_remito = self.remito_repository.get_by_numero(numero)
            if otro_remito is not None:
                raise ValueError("Ya existe un remito con ese número")

        origen_id = datos.origen_id if datos.origen_id is not None else remito.origen_id
        destino_id = (
            datos.destino_id if datos.destino_id is not None else remito.destino_id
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
        return self.remito_repository.delete(remito_id)

    def empaquetar(self, remito_id: int, usuario_id: int) -> RemitoDTO | None:
        return self._transicionar(remito_id, usuario_id, Remito.empaquetar)

    def despachar(self, remito_id: int, usuario_id: int) -> RemitoDTO | None:
        return self._transicionar(remito_id, usuario_id, Remito.despachar)

    def registrar_recepcion(
        self,
        remito_id: int,
        usuario_id: int,
    ) -> RemitoDTO | None:
        return self._transicionar(
            remito_id,
            usuario_id,
            Remito.registrar_recepcion,
        )

    def cancelar(self, remito_id: int, usuario_id: int) -> RemitoDTO | None:
        return self._transicionar(remito_id, usuario_id, Remito.cancelar)

    def _transicionar(
        self,
        remito_id: int,
        usuario_id: int,
        transicion: Transicion,
    ) -> RemitoDTO | None:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            return None

        usuario = self.usuario_repository.get_by_id(usuario_id)
        if usuario is None:
            raise LookupError("No existe el usuario")

        transicion(remito, usuario)
        return self._to_dto(self.remito_repository.update(remito))

    @staticmethod
    def _validar_numero(numero: str) -> str:
        numero = numero.strip()
        if not numero:
            raise ValueError("El número del remito es obligatorio")
        if len(numero) > 80:
            raise ValueError("El número del remito no puede superar los 80 caracteres")
        return numero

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
