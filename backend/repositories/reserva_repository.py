from datetime import date, datetime

from sqlalchemy import case, func, or_, select, update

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
                func.upper(Reserva.estado) == "ACTIVA",
                Reserva.ejemplar_id.is_(None),
            )
            .order_by(
                case((Reserva.sede_retiro_id == sede_id, 0), else_=1),
                Reserva.creado,
                Reserva.id,
            )
            .limit(1)
        )
        return self.session.scalar(statement)

    def has_waiting_for_site(self, libro_id: int, sede_id: int) -> bool:
        statement = (
            select(Reserva.id)
            .where(
                Reserva.libro_id == libro_id,
                Reserva.sede_retiro_id == sede_id,
                func.upper(Reserva.estado) == "ACTIVA",
                Reserva.ejemplar_id.is_(None),
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None

    def claim_for_assignment(self, reserva: Reserva, ejemplar_id: int) -> bool:
        self.session.flush()
        statement = (
            update(Reserva)
            .where(
                Reserva.id == reserva.id,
                func.upper(Reserva.estado) == "ACTIVA",
                Reserva.ejemplar_id.is_(None),
            )
            .values(ejemplar_id=ejemplar_id)
        )
        result = self.session.execute(
            statement,
            execution_options={"synchronize_session": False},
        )
        if result.rowcount != 1:
            return False
        reserva.ejemplar_id = ejemplar_id
        return True

    def count_operations(
        self,
        socio_id: int,
        exclude_reservation_id: int | None = None,
    ) -> int:
        from ..models import Prestamo, SolicitudPrestamo

        loans = (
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
        requests = (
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
        waiting_reservations = select(func.count(Reserva.id)).where(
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
        if exclude_reservation_id is not None:
            requests = requests.where(
                or_(
                    SolicitudPrestamo.reserva_id.is_(None),
                    SolicitudPrestamo.reserva_id != exclude_reservation_id,
                )
            )
            loans = loans.where(
                or_(
                    SolicitudPrestamo.reserva_id.is_(None),
                    SolicitudPrestamo.reserva_id != exclude_reservation_id,
                )
            )
            waiting_reservations = waiting_reservations.where(
                Reserva.id != exclude_reservation_id
            )
        return sum(
            int(self.session.scalar(statement) or 0)
            for statement in (loans, requests, waiting_reservations)
        )

    def has_open_operation_for_isbn(
        self,
        socio_id: int,
        libro_id: int,
        exclude_reservation_id: int | None = None,
    ) -> bool:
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
        if exclude_reservation_id is not None:
            loan = loan.where(
                or_(
                    SolicitudPrestamo.reserva_id.is_(None),
                    SolicitudPrestamo.reserva_id != exclude_reservation_id,
                )
            )
            request = request.where(
                or_(
                    SolicitudPrestamo.reserva_id.is_(None),
                    SolicitudPrestamo.reserva_id != exclude_reservation_id,
                )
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
