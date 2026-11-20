from sqlalchemy import or_, select, func

from ..models import (
    Sede,
    SolicitudPrestamo,
    Reserva,
    Prestamo,
    Remito,
    Ejemplar,
)
from .base_repository import BaseRepository


class SedeRepository(BaseRepository[Sede]):
    model = Sede

    def get_active_by_id(self, entity_id: int) -> Sede | None:
        statement = select(Sede).where(
            Sede.id == entity_id,
            Sede.activa.is_(True),
        )
        return self.session.scalar(statement)

    def has_pending_operations(self, sede_id: int) -> bool:
        solicitudes = select(SolicitudPrestamo.id).where(
            or_(
                SolicitudPrestamo.origen_id == sede_id,
                SolicitudPrestamo.retiro_id == sede_id,
            ),
            func.upper(SolicitudPrestamo.estado).not_in(
                ["ENTREGADA", "CANCELADA"]
            ),
        )

        reservas = select(Reserva.id).where(
            Reserva.sede_retiro_id == sede_id,
            func.upper(Reserva.estado).not_in(
                ["ATENDIDA", "CANCELADA"]
            ),
        )

        prestamos = (
            select(Prestamo.id)
            .join(
                SolicitudPrestamo,
                Prestamo.solicitud_id == SolicitudPrestamo.id,
            )
            .where(
                Prestamo.fecha_devolucion.is_(None),
                or_(
                    SolicitudPrestamo.origen_id == sede_id,
                    SolicitudPrestamo.retiro_id == sede_id,
                ),
            )
        )

        remitos = select(Remito.id).where(
            or_(
                Remito.origen_id == sede_id,
                Remito.destino_id == sede_id,
            ),
            Remito.estado_actual.not_in(
                ["Recibido", "Cancelado"]
            ),
        )

        retornos = select(Ejemplar.id).where(
            or_(
                (
                    Ejemplar.sede_propietaria_id == sede_id
                ) & or_(
                    Ejemplar.sede_actual_id.is_(None),
                    Ejemplar.sede_actual_id != sede_id,
                ),
                (
                    Ejemplar.sede_actual_id == sede_id
                ) & (
                    Ejemplar.sede_propietaria_id != sede_id
                ),
            )
        )

        consultas = (
            solicitudes,
            reservas,
            prestamos,
            remitos,
            retornos,
        )

        return any(
            self.session.scalar(consulta.limit(1)) is not None
            for consulta in consultas
        )
