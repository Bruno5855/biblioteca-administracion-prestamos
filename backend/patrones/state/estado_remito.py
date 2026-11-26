from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime
from typing import TYPE_CHECKING

from ...models.cambio_estado_remito import CambioEstadoRemito

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario
    from ...models.solicitud import SolicitudPrestamo
    from ...services.reserva_service import ReservaService


class EstadoRemito(ABC):
    @property
    @abstractmethod
    def nombre(self) -> str:
        raise NotImplementedError

    def empaquetar(self, remito: Remito, usuario: Usuario, ahora: datetime) -> None:
        self._transicion_invalida("empaquetar")

    def despachar(self, remito: Remito, usuario: Usuario, ahora: datetime) -> None:
        self._transicion_invalida("despachar")

    def registrar_recepcion(self, remito: Remito, usuario: Usuario, ahora: datetime,
                            reservas: ReservaService | None) -> list[tuple[SolicitudPrestamo, str, str]]:
        self._transicion_invalida("registrar recepción")

    def cancelar(self, remito: Remito, usuario: Usuario, ahora: datetime,
                 reservas: ReservaService | None) -> None:
        self._transicion_invalida("cancelar")

    def _transicion_invalida(self, operacion: str) -> None:
        raise ValueError(f"No se puede {operacion} un remito en estado {self.nombre}")

    def _validar_contenido(self, remito: Remito) -> None:
        if any(detalle.solicitud.ejemplar is None for detalle in remito.detalles):
            raise ValueError("El detalle del remito no tiene un ejemplar asignado")

    @staticmethod
    def es_retorno(solicitud: SolicitudPrestamo, origen_id: int, destino_id: int) -> bool:
        ejemplar = solicitud.ejemplar
        return (
            solicitud.tipo.upper() == "INTERBIBLIOTECARIO"
            and solicitud.estado.upper() == "DEVUELTA"
            and solicitud.prestamo is not None
            and solicitud.prestamo.fecha_devolucion is not None
            and solicitud.retiro_id == origen_id
            and ejemplar is not None
            and ejemplar.sede_propietaria_id == destino_id
        )

    def _cambio_actual(self, remito: Remito) -> CambioEstadoRemito:
        abiertos = [cambio for cambio in remito.cambios_estado if cambio.sos_actual()]
        if len(abiertos) != 1 or abiertos[0].estado != self.nombre:
            raise ValueError("El historial del remito no coincide con su estado actual")
        return abiertos[0]

    def _cambiar_estado(self, remito: Remito, nuevo_estado: EstadoRemito,
                       usuario: Usuario, ahora: datetime, actual: CambioEstadoRemito) -> None:
        actual.set_fecha_hora_fin(ahora)
        cambio = CambioEstadoRemito(estado=nuevo_estado.nombre,
                                    fecha_hora_inicio=ahora, usuario=usuario)
        remito.set_estado(nuevo_estado)
        remito.agregar_cambio_estado(cambio)

    def _cancelar_contenido(self, remito: Remito, ahora: datetime,
                            reservas: ReservaService | None) -> None:
        for detalle in remito.detalles:
            solicitud = detalle.solicitud
            ejemplar = solicitud.ejemplar
            ejemplar.sede_actual_id = remito.origen_id
            if self.es_retorno(solicitud, remito.origen_id, remito.destino_id):
                ejemplar.disponible = False
            else:
                solicitud.estado = "CANCELADA"
                if solicitud.reserva is not None and reservas is not None:
                    reservas.cancelar_desde_remito(solicitud.reserva, ejemplar, ahora)
                else:
                    ejemplar.disponible = ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
                    if ejemplar.disponible and reservas is not None:
                        reservas.asignar_ejemplar_disponible(ejemplar, ahora)
