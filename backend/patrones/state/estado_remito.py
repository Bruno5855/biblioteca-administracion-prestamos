from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario


class EstadoRemito(ABC):
    @property
    @abstractmethod
    def nombre(self) -> str:
        raise NotImplementedError

    def empaquetar(self, remito: Remito, usuario: Usuario) -> None:
        self._transicion_invalida("empaquetar")

    def despachar(self, remito: Remito, usuario: Usuario) -> None:
        self._transicion_invalida("despachar")

    def registrar_recepcion(self, remito: Remito, usuario: Usuario) -> None:
        self._transicion_invalida("registrar recepción")

    def cancelar(self, remito: Remito, usuario: Usuario) -> None:
        self._transicion_invalida("cancelar")

    def _transicion_invalida(self, operacion: str) -> None:
        raise ValueError(
            f"No se puede {operacion} un remito en estado {self.nombre}"
        )