from datetime import date, datetime

from sqlalchemy import func, select

from ..models import Reserva
from .base_repository import BaseRepository


class ReservaRepository(BaseRepository[Reserva]):
    model = Reserva

    def find_filtered(
        self,
        socio_id: int | None = None,
        estado: str | None = None,
    ) -> list[Reserva]:
        statement = select(Reserva)
        if socio_id is not None:
            statement = statement.where(Reserva.socio_id == socio_id)
        if estado is not None:
            statement = statement.where(
                func.upper(Reserva.estado) == estado.strip().upper()
            )
        statement = statement.order_by(Reserva.creado, Reserva.id)
        return list(self.session.scalars(statement).all())

    def find_next_waiting(self, libro_id: int, sede_id: int) -> Reserva | None:
        statement = (
            select(Reserva)
            .where(
                Reserva.libro_id == libro_id,
                Reserva.sede_retiro_id == sede_id,
                func.upper(Reserva.estado) == "ACTIVA",
            )
            .order_by(Reserva.creado, Reserva.id)
            .limit(1)
        )
        return self.session.scalar(statement)

    def find_expired_ready(self, now: datetime) -> list[Reserva]:
        statement = select(Reserva).where(
            func.upper(Reserva.estado) == "LISTA",
            Reserva.fecha_limite_retiro.is_not(None),
            Reserva.fecha_limite_retiro <= now,
        )
        return list(self.session.scalars(statement).all())

    def has_ready_reservation(self, ejemplar_id: int) -> bool:
        statement = (
            select(Reserva.id)
            .where(
                Reserva.ejemplar_id == ejemplar_id,
                func.upper(Reserva.estado) == "LISTA",
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None

    def count_operations(self, socio_id: int) -> int:
        from ..models import Prestamo, SolicitudPrestamo

        loans = select(func.count(Prestamo.id)).join(
            SolicitudPrestamo,
            Prestamo.solicitud_id == SolicitudPrestamo.id,
        ).where(
            SolicitudPrestamo.socio_id == socio_id,
            Prestamo.fecha_devolucion.is_(None),
        )
        requests = select(func.count(SolicitudPrestamo.id)).where(
            SolicitudPrestamo.socio_id == socio_id,
            func.upper(SolicitudPrestamo.estado).in_(
                [
                    "APROBADA",
                    "PENDIENTE_TRASLADO",
                    "EN_TRANSITO",
                    "LISTA",
                ]
            ),
        )
        return sum(
            int(self.session.scalar(statement) or 0)
            for statement in (loans, requests)
        )

    def has_overdue_loan(self, socio_id: int, today: date) -> bool:
        from ..models import Prestamo, SolicitudPrestamo

        statement = (
            select(Prestamo.id)
            .join(
                SolicitudPrestamo,
                Prestamo.solicitud_id == SolicitudPrestamo.id,
            )
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                Prestamo.fecha_devolucion.is_(None),
                Prestamo.vence_fecha < today,
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None

    def has_open_operation_for_isbn(self, socio_id: int, libro_id: int) -> bool:
        from ..models import Prestamo, SolicitudPrestamo

        loan = (
            select(Prestamo.id)
            .join(SolicitudPrestamo, Prestamo.solicitud_id == SolicitudPrestamo.id)
            .where(
                SolicitudPrestamo.socio_id == socio_id,
                SolicitudPrestamo.libro_id == libro_id,
                Prestamo.fecha_devolucion.is_(None),
            )
            .limit(1)
        )
        request = (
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
        return (
            self.session.scalar(loan) is not None
            or self.session.scalar(request) is not None
        )

    def has_open_reservation_for_isbn(
        self,
        socio_id: int,
        libro_id: int,
        exclude_id: int | None = None,
    ) -> bool:
        statement = select(Reserva.id).where(
            Reserva.socio_id == socio_id,
            Reserva.libro_id == libro_id,
            func.upper(Reserva.estado).in_(["ACTIVA", "LISTA"]),
        )
        if exclude_id is not None:
            statement = statement.where(Reserva.id != exclude_id)
        return self.session.scalar(statement.limit(1)) is not None
