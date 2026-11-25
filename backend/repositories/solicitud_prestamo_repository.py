from sqlalchemy import func, select

from ..models import SolicitudPrestamo
from ..models.prestamo import Prestamo
from .base_repository import BaseRepository


class SolicitudPrestamoRepository(BaseRepository[SolicitudPrestamo]):
    model = SolicitudPrestamo

    def contar_operaciones_activas(self, socio_id: int) -> int:
        solicitudes_activas = (
            select(func.count(SolicitudPrestamo.id))
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                func.upper(SolicitudPrestamo.estado).not_in(
                    ["CANCELADA", "ENTREGADA"]
                ),
                ~select(Prestamo.id)
                .where(Prestamo.solicitud_id == SolicitudPrestamo.id)
                .exists(),
            )
        )
        prestamos_activos = (
            select(func.count(Prestamo.id))
            .join(
                SolicitudPrestamo,
                Prestamo.solicitud_id == SolicitudPrestamo.id,
            )
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                Prestamo.fecha_devolucion.is_(None),
            )
        )
        cantidad_solicitudes = self.session.scalar(solicitudes_activas) or 0
        cantidad_prestamos = self.session.scalar(prestamos_activos) or 0
        return cantidad_solicitudes + cantidad_prestamos

    def has_open_operation_for_isbn(self, socio_id: int, libro_id: int) -> bool:
        requests = (
            select(SolicitudPrestamo.id)
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                SolicitudPrestamo.libro_id == libro_id,
                func.upper(SolicitudPrestamo.estado).not_in(
                    ["CANCELADA", "ENTREGADA", "DEVUELTA"]
                ),
            )
            .limit(1)
        )
        loans = (
            select(Prestamo.id)
            .join(
                SolicitudPrestamo,
                Prestamo.solicitud_id == SolicitudPrestamo.id,
            )
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                SolicitudPrestamo.libro_id == libro_id,
                Prestamo.fecha_devolucion.is_(None),
            )
            .limit(1)
        )
        return (
            self.session.scalar(requests) is not None
            or self.session.scalar(loans) is not None
        )
