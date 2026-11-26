from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..models import Remito, DetalleRemito, SolicitudPrestamo, Reserva
from .base_repository import BaseRepository


class RemitoRepository(BaseRepository[Remito]):
    model = Remito

    def get_by_numero(self, numero: str) -> Remito | None:
        return self.session.scalar(select(Remito).where(Remito.numero == numero))

    def get_para_transicion(self, remito_id: int) -> Remito | None:
        solicitudes = selectinload(Remito.detalles).selectinload(DetalleRemito.solicitud)
        return self.session.scalar(
            select(Remito).where(Remito.id == remito_id).options(
                selectinload(Remito.cambios_estado),
                selectinload(Remito.destino),
                solicitudes.selectinload(SolicitudPrestamo.ejemplar),
                solicitudes.selectinload(SolicitudPrestamo.prestamo),
                solicitudes.selectinload(SolicitudPrestamo.socio),
                solicitudes.selectinload(SolicitudPrestamo.libro),
                solicitudes.selectinload(SolicitudPrestamo.reserva).options(
                    selectinload(Reserva.socio),
                    selectinload(Reserva.libro),
                    selectinload(Reserva.sede_retiro),
                ),
            )
        )
