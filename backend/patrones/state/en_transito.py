from __future__ import annotations

from typing import TYPE_CHECKING

from .estado_remito import EstadoRemito
from .recibido import Recibido

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario


class EnTransito(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "EnTransito"

    def registrar_recepcion(self, remito: Remito, usuario: Usuario) -> None:
        remito._transicionar(Recibido(), usuario)
