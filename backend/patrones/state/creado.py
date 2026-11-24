from __future__ import annotations

from typing import TYPE_CHECKING

from .cancelado import Cancelado
from .empaquetado import Empaquetado
from .estado_remito import EstadoRemito

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario


class Creado(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Creado"

    def empaquetar(self, remito: Remito, usuario: Usuario) -> None:
        remito._transicionar(Empaquetado(), usuario)

    def cancelar(self, remito: Remito, usuario: Usuario) -> None:
        remito._transicionar(Cancelado(), usuario)