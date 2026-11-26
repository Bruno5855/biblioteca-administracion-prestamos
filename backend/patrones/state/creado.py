from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from .estado_remito import EstadoRemito
from .cancelado import Cancelado
from .empaquetado import Empaquetado

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario
    from ...services.reserva_service import ReservaService


class Creado(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Creado"

    def empaquetar(self, remito: Remito, usuario: Usuario, ahora: datetime) -> None:
        actual = self._cambio_actual(remito)
        if not remito.detalles:
            raise ValueError("No se puede empaquetar un remito sin ejemplares")
        self._validar_contenido(remito)
        for detalle in remito.detalles:
            detalle.solicitud.ejemplar.disponible = False
        self._cambiar_estado(remito, Empaquetado(), usuario, ahora, actual)

    def cancelar(self, remito: Remito, usuario: Usuario, ahora: datetime, 
                 reservas: ReservaService | None) -> None:
        actual = self._cambio_actual(remito)
        self._validar_contenido(remito)
        self._cancelar_contenido(remito, ahora, reservas)
        self._cambiar_estado(remito, Cancelado(), usuario, ahora, actual)
