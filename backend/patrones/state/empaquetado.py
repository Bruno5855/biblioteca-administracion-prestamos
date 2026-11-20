from __future__ import annotations

from typing import TYPE_CHECKING

from .cancelado import Cancelado
from .en_transito import EnTransito
from .estado_remito import EstadoRemito

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario


class Empaquetado(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Empaquetado"

    def despachar(self, remito: Remito, usuario: Usuario) -> None:
        remito._transicionar(EnTransito(), usuario)

    def cancelar(self, remito: Remito, usuario: Usuario) -> None:
        remito._transicionar(Cancelado(), usuario)
