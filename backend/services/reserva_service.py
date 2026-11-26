from datetime import date, datetime, timedelta

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from ..dtos.reserva_alta_dto import ReservaAltaDTO
from ..models import Ejemplar, Prestamo, Reserva, SolicitudPrestamo
from ..repositories.detalle_remito_repository import DetalleRemitoRepository
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.reserva_repository import ReservaRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.socio_repository import SocioRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from .correo_service import notificar_por_correo
from .base_service import BaseService
from .exceptions import ConflictError


class ReservaService(BaseService[Reserva]):
    MAX_OPERACIONES = 3
    ESTADOS_ACTIVOS = ("ACTIVA", "LISTA")

    def __init__(
        self,
        repository: ReservaRepository,
        ejemplar_repository: EjemplarRepository,
        socio_repository: SocioRepository,
        libro_repository: LibroRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
        solicitud_repository: SolicitudPrestamoRepository | None = None,
        detalle_remito_repository: DetalleRemitoRepository | None = None,
        remito_repository: RemitoRepository | None = None,
    ) -> None:
        super().__init__(repository)
        self.repository = repository
        self.ejemplar_repository = ejemplar_repository
        self.socio_repository = socio_repository
        self.libro_repository = libro_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository
        self.solicitud_repository = solicitud_repository
        self.detalle_remito_repository = detalle_remito_repository
        self.remito_repository = remito_repository
        self._notificaciones_pendientes: list[tuple[Reserva, str, str]] = []

    @property
    def session(self) -> Session:
        return self.repository.session

    def create(self, datos: ReservaAltaDTO, creador_id: int) -> Reserva:
        self.regularize_expired_reservations()
        socio = self.socio_repository.get_by_id(datos.socio_id)
        if socio is None:
            raise LookupError(f"No existe el socio {datos.socio_id}")
        if not socio.activo:
            raise ConflictError(f"El socio {datos.socio_id} está inhabilitado")

        libro = self.libro_repository.get_by_id(datos.libro_id)
        if libro is None or not libro.activo:
            raise LookupError(f"No existe un libro activo con id {datos.libro_id}")

        creador = self.usuario_repository.get_by_id(creador_id)
        if creador is None or not creador.activo:
            raise LookupError(
                f"No existe un usuario activo con id {creador_id}"
            )

        if self.sede_repository.get_active_by_id(datos.sede_retiro_id) is None:
            raise LookupError(
                f"No existe una sede activa con id {datos.sede_retiro_id}"
            )

        if self.repository.has_overdue_loan(datos.socio_id, date.today()):
            raise ConflictError(
                "El socio tiene préstamos vencidos y no puede reservar"
            )
        if self.repository.has_open_reservation_for_isbn(
            datos.socio_id,
            datos.libro_id,
        ):
            raise ConflictError(
                "El socio ya tiene una reserva activa o lista para este libro"
            )
        if self.repository.has_open_operation_for_isbn(
            datos.socio_id,
            datos.libro_id,
        ):
            raise ConflictError(
                "El socio ya tiene una operación abierta para este libro"
            )
        if self.repository.count_operations(datos.socio_id) >= self.MAX_OPERACIONES:
            raise ConflictError(
                "El socio ya tiene tres operaciones activas y debe liberar cupo"
            )

        disponible = self.ejemplar_repository.find_available_for_reservation(
            datos.libro_id,
            datos.sede_retiro_id,
        )
        if disponible is not None:
            raise ConflictError(
                "Hay un ejemplar disponible en la sede; no corresponde crear "
                "una reserva"
            )

        reserva = Reserva(
            estado="ACTIVA",
            socio_id=datos.socio_id,
            libro_id=datos.libro_id,
            creador_id=creador.id,
            sede_retiro_id=datos.sede_retiro_id,
        )
        try:
            self.session.add(reserva)
            self.session.flush()
            self._assign_available_for_book(datos.libro_id)
            self.session.commit()
        except SQLAlchemyError:
            self.session.rollback()
            self.descartar_notificaciones()
            raise

        self.publicar_notificaciones()
        self.session.refresh(reserva)
        return reserva

    def get_all(
        self,
        socio_id: int | None = None,
        estado: str | None = None,
    ) -> list[Reserva]:
        self.regularize_expired_reservations()
        if estado is not None and estado.strip().upper() not in {
            "ACTIVA",
            "LISTA",
            "ATENDIDA",
            "CANCELADA",
        }:
            raise ValueError(f"Estado de reserva no válido: {estado}")
        return self.repository.find_filtered(socio_id, estado)

    def get_by_id(self, reserva_id: int) -> Reserva:
        self.regularize_expired_reservations()
        reserva = self.repository.get_by_id(reserva_id)
        if reserva is None:
            raise LookupError(f"No existe la reserva {reserva_id}")
        return reserva

    def assign_available_copy(
        self,
        ejemplar: Ejemplar,
        now: datetime | None = None,
        local_only: bool = False,
    ) -> Reserva | None:
        if (
            not ejemplar.activo
            or not ejemplar.disponible
            or ejemplar.sede_actual_id is None
            or ejemplar.condicion.upper() in {"DAÑADO", "DANADO"}
        ):
            return None

        current_time = now or datetime.now()
        while True:
            if (
                local_only
                and not self.repository.has_waiting_for_site(
                    ejemplar.libro_id,
                    ejemplar.sede_actual_id,
                )
            ):
                return None

            reserva = self.repository.find_next_waiting(
                ejemplar.libro_id,
                ejemplar.sede_actual_id,
            )
            if reserva is None:
                return None
            if local_only and reserva.sede_retiro_id != ejemplar.sede_actual_id:
                return None

            if not self._socio_habilitado(reserva.socio_id, current_time.date()):
                reserva.estado = "CANCELADA"
                reserva.ejemplar_id = None
                self.session.flush()
                self._notificaciones_pendientes.append(
                    (
                        reserva,
                        reserva.socio.correo,
                        "La reserva fue cancelada porque el socio no está habilitado",
                    )
                )
                continue

            if (
                self.repository.count_operations(
                    reserva.socio_id,
                    exclude_reservation_id=reserva.id,
                )
                >= self.MAX_OPERACIONES
                or self.repository.has_open_operation_for_isbn(
                    reserva.socio_id,
                    reserva.libro_id,
                )
                or self.repository.has_open_reservation_for_isbn(
                    reserva.socio_id,
                    reserva.libro_id,
                    exclude_id=reserva.id,
                )
            ):
                reserva.estado = "CANCELADA"
                reserva.ejemplar_id = None
                self.session.flush()
                self._notificaciones_pendientes.append(
                    (
                        reserva,
                        reserva.socio.correo,
                        "La reserva fue cancelada por tener otra operación abierta "
                        "para el mismo libro",
                    )
                )
                continue

            if reserva.sede_retiro_id != ejemplar.sede_actual_id:
                if self.solicitud_repository is None:
                    raise RuntimeError(
                        "Se requiere SolicitudPrestamoRepository para asignar "
                        "reservas entre sedes"
                    )
                if (
                    self.solicitud_repository.find_by_reserva_id(reserva.id)
                    is not None
                ):
                    raise ConflictError(
                        "La reserva ya tiene una solicitud interbibliotecaria asociada"
                    )

            if not self.ejemplar_repository.claim_for_assignment(ejemplar):
                return None

            if not self.repository.claim_for_assignment(reserva, ejemplar.id):
                ejemplar.disponible = True
                self.session.flush()
                return None

            if reserva.sede_retiro_id == ejemplar.sede_actual_id:
                self._mark_ready(reserva, ejemplar, current_time)
            else:
                solicitud = SolicitudPrestamo(
                    tipo="INTERBIBLIOTECARIO",
                    estado="PENDIENTE_TRASLADO",
                    creada=current_time,
                    socio_id=reserva.socio_id,
                    libro_id=reserva.libro_id,
                    creador_id=reserva.creador_id,
                    ejemplar_id=ejemplar.id,
                    reserva_id=reserva.id,
                    origen_id=ejemplar.sede_actual_id,
                    retiro_id=reserva.sede_retiro_id,
                )
                self.session.add(solicitud)
            self.session.flush()
            return reserva

    def mark_reservation_ready(
        self,
        reserva: Reserva,
        ejemplar: Ejemplar,
        now: datetime | None = None,
    ) -> None:
        if (
            reserva.estado.upper() != "ACTIVA"
            or reserva.ejemplar_id != ejemplar.id
            or ejemplar.sede_actual_id != reserva.sede_retiro_id
        ):
            raise ConflictError(
                "La reserva no puede quedar lista con este ejemplar"
            )
        self._mark_ready(reserva, ejemplar, now or datetime.now())

    def cancel_from_remito(
        self,
        reserva: Reserva,
        ejemplar: Ejemplar,
        now: datetime | None = None,
    ) -> None:
        current_time = now or datetime.now()
        if reserva.estado.upper() in self.ESTADOS_ACTIVOS:
            reserva.estado = "CANCELADA"
            reserva.fecha_limite_retiro = None
            self._notificaciones_pendientes.append(
                (
                    reserva,
                    reserva.socio.correo,
                    "La reserva fue cancelada porque se canceló su traslado.",
                )
            )
        ejemplar.disponible = (
            ejemplar.sede_actual_id is not None
            and ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
        )
        self.session.flush()
        if ejemplar.disponible:
            self.assign_available_copy(ejemplar, current_time)

    def cancel(self, reserva_id: int) -> Reserva:
        self.regularize_expired_reservations()
        reserva = self.repository.get_by_id(reserva_id)
        if reserva is None:
            raise LookupError(f"No existe la reserva {reserva_id}")
        if reserva.estado not in self.ESTADOS_ACTIVOS:
            raise ConflictError(
                f"No se puede cancelar una reserva en estado {reserva.estado}"
            )

        self._cancel_reservation(
            reserva,
            datetime.now(),
            "La reserva fue cancelada.",
        )
        self._commit()
        self.session.refresh(reserva)
        return reserva

    def withdraw(
        self,
        reserva_id: int,
        responsable_entrega_id: int,
        now: datetime | None = None,
    ) -> Reserva:
        current_time = now or datetime.now()
        self.regularize_expired_reservations(current_time)
        reserva = self.repository.get_by_id(reserva_id)
        if reserva is None:
            raise LookupError(f"No existe la reserva {reserva_id}")
        if reserva.estado != "LISTA":
            raise ConflictError("La reserva no está lista para retirar")

        if (
            reserva.fecha_limite_retiro is None
            or current_time >= reserva.fecha_limite_retiro
        ):
            self._cancel_ready_reservation(reserva, current_time)
            self._commit()
            raise ConflictError("Venció el plazo de retiro de la reserva")

        responsable = self.usuario_repository.get_by_id(responsable_entrega_id)
        if responsable is None or not responsable.activo:
            raise LookupError(
                f"No existe un usuario activo con id {responsable_entrega_id}"
            )

        socio = self.socio_repository.get_by_id(reserva.socio_id)
        if socio is None or not self._socio_habilitado(
            reserva.socio_id,
            current_time.date(),
        ):
            self._cancel_ready_reservation(reserva, current_time)
            self._commit()
            raise ConflictError(
                "El socio ya no está habilitado para retirar la reserva"
            )

        if (
            self.repository.count_operations(
                reserva.socio_id,
                exclude_reservation_id=reserva.id,
            )
            >= self.MAX_OPERACIONES
        ):
            raise ConflictError(
                "El socio tiene tres operaciones activas y debe liberar cupo "
                "antes de retirar la reserva"
            )

        if self.repository.has_open_operation_for_isbn(
            reserva.socio_id,
            reserva.libro_id,
            exclude_reservation_id=reserva.id,
        ):
            raise ConflictError(
                "El socio ya tiene otra operación abierta para este libro"
            )

        ejemplar = (
            self.ejemplar_repository.get_by_id(reserva.ejemplar_id)
            if reserva.ejemplar_id is not None
            else None
        )
        if ejemplar is None or ejemplar.disponible:
            raise ConflictError("El ejemplar reservado ya no está disponible")

        solicitud = (
            self.solicitud_repository.find_by_reserva_id(reserva.id)
            if self.solicitud_repository is not None
            else None
        )
        if solicitud is not None:
            if (
                solicitud.ejemplar_id != ejemplar.id
                or solicitud.estado.upper() != "LISTA"
                or solicitud.prestamo is not None
            ):
                raise ConflictError(
                    "La solicitud asociada a la reserva no está lista para entregar"
                )
            solicitud.estado = "ENTREGADA"
        else:
            tipo = (
                "INTERBIBLIOTECARIO"
                if ejemplar.sede_propietaria_id != reserva.sede_retiro_id
                else "LOCAL"
            )
            solicitud = SolicitudPrestamo(
                tipo=tipo,
                estado="ENTREGADA",
                creada=current_time,
                inicio_disponibilidad=current_time,
                socio_id=reserva.socio_id,
                libro_id=reserva.libro_id,
                creador_id=responsable_entrega_id,
                ejemplar_id=ejemplar.id,
                reserva_id=reserva.id,
                origen_id=reserva.sede_retiro_id,
                retiro_id=reserva.sede_retiro_id,
            )
            self.session.add(solicitud)
        try:
            self.session.flush()
            self.session.add(
                Prestamo(
                    vence_fecha=current_time.date() + timedelta(days=14),
                    solicitud_id=solicitud.id,
                    responsable_entrega_id=responsable_entrega_id,
                )
            )
            reserva.estado = "ATENDIDA"
            self._commit()
        except SQLAlchemyError:
            self.session.rollback()
            raise

        self.session.refresh(reserva)
        return reserva

    def regularize_expired_reservations(
        self,
        now: datetime | None = None,
    ) -> int:
        current_time = now or datetime.now()
        vencidas = self.repository.find_expired_ready(current_time)
        if not vencidas:
            return 0

        for reserva in vencidas:
            self._cancel_reservation(
                reserva,
                current_time,
                "La reserva fue cancelada por vencimiento del plazo de retiro",
            )
        self._commit()
        return len(vencidas)

    def has_ready_reservation(self, ejemplar_id: int) -> bool:
        return self.repository.has_ready_reservation(ejemplar_id)

    def _cancel_ready_reservation(
        self,
        reserva: Reserva,
        now: datetime,
    ) -> None:
        self._cancel_reservation(
            reserva,
            now,
            "La reserva fue cancelada por vencimiento del plazo de retiro",
        )

    def _assign_available_for_book(self, libro_id: int) -> None:
        disponibles = self.ejemplar_repository.find_available_for_book(libro_id)

        for ejemplar in disponibles:
            if (
                ejemplar.sede_actual_id is not None
                and self.repository.has_waiting_for_site(
                    libro_id,
                    ejemplar.sede_actual_id,
                )
            ):
                self.assign_available_copy(ejemplar, local_only=True)

        for ejemplar in disponibles:
            if ejemplar.disponible:
                self.assign_available_copy(ejemplar)

    def _mark_ready(
        self,
        reserva: Reserva,
        ejemplar: Ejemplar,
        now: datetime,
    ) -> None:
        reserva.estado = "LISTA"
        reserva.ejemplar_id = ejemplar.id
        reserva.inicio_disponibilidad = now
        reserva.fecha_limite_retiro = now + timedelta(hours=24)
        ejemplar.disponible = False
        self._notificaciones_pendientes.append(
            (
                reserva,
                reserva.socio.correo,
                "¡Tu reserva está lista para retirar!\n\n"
                f"Libro: {reserva.libro.titulo}\n"
                f"Sede para retirarlo: {reserva.sede_retiro.nombre}\n"
                "Retíralo hasta el "
                f"{reserva.fecha_limite_retiro.strftime('%d/%m/%Y a las %H:%M')}.",
            )
        )

    def _cancel_reservation(
        self,
        reserva: Reserva,
        now: datetime,
        mensaje: str,
    ) -> None:
        solicitud = (
            self.solicitud_repository.find_by_reserva_id(reserva.id)
            if self.solicitud_repository is not None
            else None
        )
        remito = None
        detalle = None
        if solicitud is not None and self.detalle_remito_repository is not None:
            detalle = self.detalle_remito_repository.find_by_solicitud_id(
                solicitud.id
            )
            if detalle is not None and self.remito_repository is not None:
                remito = self.remito_repository.get_by_id(detalle.remito_id)

        reserva.estado = "CANCELADA"
        reserva.fecha_limite_retiro = None
        if solicitud is not None:
            solicitud.estado = "CANCELADA"

        if (
            detalle is not None
            and remito is not None
            and remito.estado_actual == "Creado"
        ):
            self.session.delete(detalle)
            if len(remito.detalles) == 1:
                self.session.delete(remito)

        ejemplar = (
            self.ejemplar_repository.get_any_by_id(reserva.ejemplar_id)
            if reserva.ejemplar_id is not None
            else None
        )
        self.session.flush()
        traslado_en_curso = (
            remito is not None
            and remito.estado_actual in {"Empaquetado", "EnTransito"}
        )
        if (
            ejemplar is not None
            and not traslado_en_curso
            and ejemplar.sede_actual_id is not None
            and ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
        ):
            ejemplar.disponible = True
            self.assign_available_copy(ejemplar, now)

        self._notificaciones_pendientes.append(
            (reserva, reserva.socio.correo, mensaje)
        )

    def _socio_habilitado(self, socio_id: int, today: date) -> bool:
        socio = self.socio_repository.get_by_id(socio_id)
        return (
            socio is not None
            and socio.activo
            and not self.repository.has_overdue_loan(socio_id, today)
        )

    def _commit(self) -> None:
        try:
            self.session.commit()
        except SQLAlchemyError:
            self.session.rollback()
            self.descartar_notificaciones()
            raise
        self.publicar_notificaciones()

    def descartar_notificaciones(self) -> None:
        self._notificaciones_pendientes.clear()

    def publicar_notificaciones(self) -> None:
        pendientes = self._notificaciones_pendientes
        self._notificaciones_pendientes = []
        for reserva, correo, evento in pendientes:
            notificar_por_correo(reserva, correo, evento)


def build_reserva_service(session: Session) -> ReservaService:
    return ReservaService(
        ReservaRepository(session),
        EjemplarRepository(session),
        SocioRepository(session),
        LibroRepository(session),
        SedeRepository(session),
        UsuarioRepository(session),
        SolicitudPrestamoRepository(session),
        DetalleRemitoRepository(session),
        RemitoRepository(session),
    )
