from collections.abc import Callable

from ..models import Remito, Usuario
from ..repositories.remito_repository import RemitoRepository
from .base_service import BaseService

Transicion = Callable[[Remito, Usuario], None]


class RemitoService(BaseService[Remito]):
    def __init__(self, repository: RemitoRepository) -> None:
        super().__init__(repository)

    def empaquetar(self, remito_id: int, usuario: Usuario) -> Remito | None:
        return self._transicionar(remito_id, usuario, Remito.empaquetar)

    def despachar(self, remito_id: int, usuario: Usuario) -> Remito | None:
        return self._transicionar(remito_id, usuario, Remito.despachar)

    def registrar_recepcion(self, remito_id: int, usuario: Usuario) -> Remito | None:
        return self._transicionar(remito_id, usuario, Remito.registrar_recepcion)

    def cancelar(self, remito_id: int, usuario: Usuario) -> Remito | None:
        return self._transicionar(remito_id, usuario, Remito.cancelar)

    def _transicionar(
        self, remito_id: int, usuario: Usuario, transicion: Transicion
    ) -> Remito | None:
        remito = self.get_by_id(remito_id)
        if remito is None:
            return None
        transicion(remito, usuario)
        return self.update(remito)
