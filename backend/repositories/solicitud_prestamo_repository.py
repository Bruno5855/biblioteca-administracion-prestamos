from sqlalchemy import func, select

from ..models import SolicitudPrestamo
from ..models.prestamo import Prestamo
from .base_repository import BaseRepository


class SolicitudPrestamoRepository(BaseRepository[SolicitudPrestamo]):
    model = SolicitudPrestamo

    def contar_operaciones_activas(self, socio_id: int) -> int:
        from ..models import Reserva

        solicitudes_activas = (
            select(func.count(SolicitudPrestamo.id))
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                func.upper(SolicitudPrestamo.estado).in_(
                    ["APROBADA", "PENDIENTE_TRASLADO", "EN_TRANSITO", "LISTA"]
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
        reservas_sin_solicitud = (
            select(func.count(Reserva.id))
            .where(
                Reserva.socio_id == socio_id,
                func.upper(Reserva.estado).in_(["ACTIVA", "LISTA"]),
                ~select(SolicitudPrestamo.id)
                .where(
                    SolicitudPrestamo.reserva_id == Reserva.id,
                    func.upper(SolicitudPrestamo.estado).not_in(
                        ["CANCELADA", "DEVUELTA"]
                    ),
                )
                .exists(),
            )
        )
        cantidad_reservas = self.session.scalar(reservas_sin_solicitud) or 0
        return cantidad_solicitudes + cantidad_prestamos + cantidad_reservas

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

    def has_open_reservation_for_isbn(self, socio_id: int, libro_id: int) -> bool:
        from ..models import Reserva

        statement = (
            select(Reserva.id)
            .where(
                Reserva.socio_id == socio_id,
                Reserva.libro_id == libro_id,
                func.upper(Reserva.estado).in_(["ACTIVA", "LISTA"]),
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None

    def find_by_reserva_id(self, reserva_id: int) -> SolicitudPrestamo | None:
        statement = (
            select(SolicitudPrestamo)
            .where(SolicitudPrestamo.reserva_id == reserva_id)
            .order_by(SolicitudPrestamo.id.desc())
            .limit(1)
        )
        return self.session.scalar(statement)
