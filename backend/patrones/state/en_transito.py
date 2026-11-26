from __future__ import annotations

from datetime import datetime, timedelta
from typing import TYPE_CHECKING

from .estado_remito import EstadoRemito
from .recibido import Recibido

if TYPE_CHECKING:
    from ...models.remito import Remito
    from ...models.usuario import Usuario
    from ...services.reserva_service import ReservaService
    from ...models.solicitud import SolicitudPrestamo


class EnTransito(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "EnTransito"

    def registrar_recepcion(self, remito: Remito, usuario: Usuario, ahora: datetime,
                            reservas: ReservaService | None) -> list[tuple[SolicitudPrestamo, str, str]]:
        actual = self._cambio_actual(remito)
        self._validar_contenido(remito)
        notificaciones = []
        for detalle in remito.detalles:
            solicitud = detalle.solicitud
            ejemplar = solicitud.ejemplar
            ejemplar.sede_actual_id = remito.destino_id
            ejemplar.disponible = False
            if self.es_retorno(solicitud, remito.origen_id, remito.destino_id) or solicitud.estado.upper() == "CANCELADA":
                ejemplar.disponible = ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
                if ejemplar.disponible and reservas is not None:
                    reservas.asignar_ejemplar_disponible(ejemplar, ahora)
            else:
                solicitud.estado = "LISTA"
                solicitud.inicio_disponibilidad = ahora
                if solicitud.reserva is not None and reservas is not None:
                    reservas.marcar_reserva_lista(solicitud.reserva, ejemplar, ahora)
                elif solicitud.reserva_id is None:
                    fecha_limite = ahora + timedelta(hours=24)
                    mensaje = (
                        "¡Tu libro ya está disponible para retirar!\n\n"
                        f"Libro: {solicitud.libro.titulo}\n"
                        f"Sede para retirarlo: {remito.destino.nombre}\n"
                        f"Retíralo hasta el día {fecha_limite.strftime('%d/%m/%Y')}."
                    )
                    notificaciones.append((solicitud, solicitud.socio.correo, mensaje))
        self._cambiar_estado(remito, Recibido(), usuario, ahora, actual)
        return notificaciones
