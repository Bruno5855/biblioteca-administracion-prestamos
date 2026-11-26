from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from .estado_remito import EstadoRemito
from .cancelado import Cancelado
from .en_transito import EnTransito

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario
    from ...services.reserva_service import ReservaService


class Empaquetado(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Empaquetado"

    def despachar(self, remito: Remito, usuario: Usuario, ahora: datetime) -> None:
        actual = self._cambio_actual(remito)
        self._validar_contenido(remito)
        for detalle in remito.detalles:
            solicitud = detalle.solicitud
            ejemplar = solicitud.ejemplar
            ejemplar.sede_actual_id = None
            ejemplar.disponible = False
            if not self.es_retorno(solicitud, remito.origen_id, remito.destino_id) and solicitud.estado.upper() != "CANCELADA":
                solicitud.estado = "EN_TRANSITO"
        self._cambiar_estado(remito, EnTransito(), usuario, ahora, actual)

    def cancelar(self, remito: Remito, usuario: Usuario, ahora: datetime,
                 reservas: ReservaService | None) -> None:
        actual = self._cambio_actual(remito)
        self._validar_contenido(remito)
        self._cancelar_contenido(remito, ahora, reservas)
        self._cambiar_estado(remito, Cancelado(), usuario, ahora, actual)
