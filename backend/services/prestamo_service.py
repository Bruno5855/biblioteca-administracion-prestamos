from datetime import date, datetime, timedelta

from sqlalchemy.exc import SQLAlchemyError

from ..dtos.prestamo_alta_dto import (
    PrestamoAltaDTO,
    PrestamoAltaRespuestaDTO,
    PrestamoRegistradoDTO,
    RemitoCreadoDTO,
)
from ..dtos.prestamo_dto import DevolucionAltaDTO, DevolucionDTO
from ..models import (
    DetalleRemito,
    Inhabilitacion,
    Prestamo,
    Remito,
    Reserva,
    SolicitudPrestamo,
)
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.prestamo_repository import PrestamoRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.reserva_repository import ReservaRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.socio_repository import SocioRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from .base_service import BaseService
from .exceptions import ConflictError
from .reserva_service import ReservaService


class PrestamoService(BaseService[Prestamo]):
    MAX_OPERACIONES = 3

    def __init__(
        self,
        repository: PrestamoRepository,
        ejemplar_repository: EjemplarRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
        libro_repository: LibroRepository,
        socio_repository: SocioRepository,
        solicitud_repository: SolicitudPrestamoRepository,
        reserva_repository: ReservaRepository,
        remito_repository: RemitoRepository,
        reserva_service: ReservaService | None = None,
    ) -> None:
        super().__init__(repository)
        self.session = repository.session
        self.ejemplar_repository = ejemplar_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository
        self.libro_repository = libro_repository
        self.socio_repository = socio_repository
        self.solicitud_repository = solicitud_repository
        self.reserva_repository = reserva_repository
        self.remito_repository = remito_repository
        self.reserva_service = reserva_service

    def registrar_prestamo(
        self,
        datos: PrestamoAltaDTO,
        creador_id: int,
    ) -> PrestamoAltaRespuestaDTO:
        if datos.tipo != "LOCAL":
            raise ConflictError(
                "El préstamo interbibliotecario se crea al entregar la solicitud lista"
            )
        if datos.vence_fecha < date.today():
            raise ValueError("La fecha de vencimiento no puede ser anterior a hoy")

        socio = self.socio_repository.get_by_id(datos.socio_id)
        if socio is None:
            raise LookupError(f"No existe un socio con id {datos.socio_id}")
        if not socio.activo:
            raise ConflictError(f"El socio {datos.socio_id} no está activo")

        libro = self.libro_repository.get_by_id(datos.libro_id)
        if libro is None:
            raise LookupError(f"No existe un libro activo con id {datos.libro_id}")

        if datos.reserva_id is None:
            if self.reserva_repository.has_open_reservation_for_isbn(
                datos.socio_id,
                datos.libro_id,
            ):
                raise ConflictError(
                    "El socio ya tiene una reserva abierta para este libro"
                )
            if self.solicitud_repository.has_open_operation_for_isbn(
                datos.socio_id,
                datos.libro_id,
            ):
                raise ConflictError(
                    "El socio ya tiene una operación abierta para este libro"
                )
        elif self.solicitud_repository.find_by_reserva_id(datos.reserva_id) is not None:
            raise ConflictError(
                "La reserva ya tiene una solicitud asociada; debe gestionarla "
                "desde el módulo de reservas"
            )

        ejemplar = self.ejemplar_repository.get_by_id(datos.ejemplar_id)
        if ejemplar is None:
            raise LookupError(
                f"No existe un ejemplar activo con id {datos.ejemplar_id}"
            )
        if ejemplar.libro_id != libro.id:
            raise ConflictError("El ejemplar no pertenece al libro indicado")
        if not ejemplar.disponible:
            raise ConflictError(
                f"El ejemplar {datos.ejemplar_id} no está disponible"
            )

        origen = self.sede_repository.get_active_by_id(datos.origen_id)
        if origen is None:
            raise LookupError(
                f"No existe una sede de origen activa con id {datos.origen_id}"
            )
        retiro = self.sede_repository.get_active_by_id(datos.retiro_id)
        if retiro is None:
            raise LookupError(
                f"No existe una sede de retiro activa con id {datos.retiro_id}"
            )
        if ejemplar.sede_actual_id != origen.id:
            raise ConflictError(
                "El ejemplar no se encuentra físicamente en la sede de origen"
            )
        if datos.tipo == "LOCAL" and origen.id != retiro.id:
            raise ConflictError(
                "En un préstamo local, la sede de origen y retiro deben coincidir"
            )
        if datos.tipo == "INTERBIBLIOTECARIO" and origen.id == retiro.id:
            raise ConflictError(
                "En un préstamo interbibliotecario, origen y retiro deben ser diferentes"
            )
        if datos.generar_remito:
            raise ValueError(
                "Los remitos solo se generan para solicitudes interbibliotecarias"
            )

        creador = self.usuario_repository.get_by_id(creador_id)
        if creador is None:
            raise LookupError(f"No existe un usuario con id {creador_id}")
        if not creador.activo:
            raise ConflictError(f"El usuario {creador_id} no está activo")

        if (
            self.solicitud_repository.contar_operaciones_activas(socio.id)
            >= self.MAX_OPERACIONES
        ):
            raise ConflictError(
                "El socio ya tiene el máximo de 3 solicitudes o préstamos activos"
            )

        reserva: Reserva | None = None
        if datos.reserva_id is not None:
            reserva = self.reserva_repository.get_by_id(datos.reserva_id)
            if reserva is None:
                raise LookupError(f"No existe una reserva con id {datos.reserva_id}")
            if (
                reserva.estado.upper() != "LISTA"
                or reserva.socio_id != socio.id
                or reserva.libro_id != libro.id
                or reserva.sede_retiro_id != retiro.id
                or reserva.ejemplar_id != ejemplar.id
            ):
                raise ConflictError(
                    "La reserva no está lista para retirar este ejemplar"
                )
            if (
                reserva.fecha_limite_retiro is not None
                and datetime.now() >= reserva.fecha_limite_retiro
            ):
                raise ConflictError(
                    "Venció el plazo de 24 horas para retirar la reserva"
                )
            if self.reserva_repository.has_open_operation_for_isbn(
                socio.id,
                libro.id,
            ):
                raise ConflictError(
                    "El socio ya tiene otra operación abierta para este libro"
                )

        remito: Remito | None = None
        numero_remito: str | None = None
        ahora = datetime.now()
        if datos.generar_remito:
            numero_remito = (datos.numero_remito or "").strip()
            if not numero_remito:
                numero_remito = f"REM-{ahora:%Y%m%d%H%M%S%f}"
            if self.remito_repository.get_by_numero(numero_remito) is not None:
                raise ConflictError("Ya existe un remito con ese número")

        solicitud = SolicitudPrestamo(
            tipo=datos.tipo,
            estado="ENTREGADA" if datos.tipo == "LOCAL" else "APROBADA",
            creada=ahora,
            inicio_disponibilidad=ahora if datos.tipo == "LOCAL" else None,
            socio_id=socio.id,
            libro_id=libro.id,
            creador_id=creador.id,
            ejemplar_id=ejemplar.id,
            reserva_id=reserva.id if reserva else None,
            origen_id=origen.id,
            retiro_id=retiro.id,
        )
        prestamo = Prestamo(
            vence_fecha=datos.vence_fecha,
            fecha_devolucion=None,
            solicitud=solicitud,
            responsable_entrega_id=creador.id,
        )
        solicitud.prestamo = prestamo
        ejemplar.disponible = False

        if reserva is not None:
            reserva.estado = "ATENDIDA"

        if datos.generar_remito:
            remito = Remito(
                numero=numero_remito,
                origen=origen,
                destino=retiro,
                creador=creador,
            )
            remito.detalles.append(DetalleRemito(solicitud=solicitud))

        try:
            self.session.add(solicitud)
            self.session.add(prestamo)
            if remito is not None:
                self.session.add(remito)
            self.session.flush()
            self.session.commit()
            self.session.refresh(solicitud)
            self.session.refresh(prestamo)
            if remito is not None:
                self.session.refresh(remito)
        except SQLAlchemyError:
            self.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise

        return PrestamoAltaRespuestaDTO(
            solicitud=solicitud,
            prestamo=PrestamoRegistradoDTO(
                id=prestamo.id,
                solicitud_id=prestamo.solicitud_id,
                socio_id=socio.id,
                ejemplar_id=ejemplar.id,
                vence_fecha=prestamo.vence_fecha,
            ),
            remito_creado=(
                RemitoCreadoDTO(id=remito.id, numero=remito.numero)
                if remito is not None
                else None
            ),
        )

    def entregar_solicitud_interbibliotecaria(
        self,
        solicitud_id: int,
        responsable_id: int,
    ) -> PrestamoRegistradoDTO:
        solicitud = self.solicitud_repository.get_by_id(solicitud_id)
        if solicitud is None:
            raise LookupError(f"No existe la solicitud {solicitud_id}")
        if solicitud.tipo.upper() != "INTERBIBLIOTECARIO":
            raise ConflictError(
                "La entrega desde este flujo solo admite solicitudes interbibliotecarias"
            )
        if solicitud.estado.upper() != "LISTA":
            raise ConflictError(
                "El ejemplar debe recibirse en la sede de retiro antes de entregarlo"
            )
        if solicitud.prestamo is not None:
            raise ConflictError("La solicitud ya tiene un préstamo asociado")
        if solicitud.inicio_disponibilidad is None:
            raise ConflictError(
                "La solicitud no tiene registrada la fecha de recepción"
            )

        ahora = datetime.now()
        if ahora >= solicitud.inicio_disponibilidad + timedelta(hours=24):
            raise ConflictError(
                "Venció el plazo de 24 horas para retirar el ejemplar"
            )

        socio = self.socio_repository.get_by_id(solicitud.socio_id)
        if socio is None:
            raise LookupError(f"No existe el socio {solicitud.socio_id}")
        if not socio.activo:
            raise ConflictError("El socio está inhabilitado y no puede retirar")

        ejemplar = self.ejemplar_repository.get_by_id(solicitud.ejemplar_id)
        if ejemplar is None or ejemplar.disponible:
            raise ConflictError(
                "El ejemplar asignado ya no está reservado para esta solicitud"
            )
        if ejemplar.sede_actual_id != solicitud.retiro_id:
            raise ConflictError(
                "El ejemplar todavía no está en la sede de retiro"
            )

        sede_retiro = self.sede_repository.get_active_by_id(solicitud.retiro_id)
        if sede_retiro is None:
            raise ConflictError("La sede de retiro está inactiva")

        operaciones_activas = self.solicitud_repository.contar_operaciones_activas(
            socio.id
        )
        if solicitud.reserva_id is not None:
            otras_operaciones = self.reserva_repository.count_operations(
                socio.id,
                exclude_reservation_id=solicitud.reserva_id,
            )
        else:
            otras_operaciones = max(0, operaciones_activas - 1)
        if otras_operaciones >= self.MAX_OPERACIONES:
            raise ConflictError(
                "El socio tiene tres operaciones activas y debe liberar cupo "
                "antes de retirar el préstamo"
            )

        responsable = self.usuario_repository.get_by_id(responsable_id)
        if responsable is None:
            raise LookupError(
                f"No existe el usuario responsable {responsable_id}"
            )
        if not responsable.activo:
            raise ConflictError("El usuario responsable está inactivo")

        prestamo = Prestamo(
            vence_fecha=ahora.date() + timedelta(days=14),
            fecha_devolucion=None,
            solicitud=solicitud,
            responsable_entrega_id=responsable.id,
        )
        solicitud.estado = "ENTREGADA"
        if solicitud.reserva is not None:
            solicitud.reserva.estado = "ATENDIDA"

        try:
            self.session.add(prestamo)
            self.session.commit()
            self.session.refresh(prestamo)
            self.session.refresh(solicitud)
        except SQLAlchemyError:
            self.session.rollback()
            raise

        return PrestamoRegistradoDTO(
            id=prestamo.id,
            solicitud_id=solicitud.id,
            socio_id=socio.id,
            ejemplar_id=ejemplar.id,
            vence_fecha=prestamo.vence_fecha,
        )

    def registrar_devolucion(
        self,
        datos: DevolucionAltaDTO,
        responsable_id: int,
    ) -> DevolucionDTO:
        if datos.prestamo_id is None:
            raise ValueError("Debe indicar el préstamo a devolver")

        prestamo = self.repository.get_by_id(datos.prestamo_id)
        if prestamo is None:
            raise LookupError(
                f"No existe un préstamo con id {datos.prestamo_id}"
            )
        if prestamo.fecha_devolucion is not None:
            raise ConflictError(
                "El préstamo ya fue devuelto; no se admite una segunda devolución"
            )

        solicitud = prestamo.solicitud
        ejemplar = solicitud.ejemplar
        if ejemplar is None:
            raise ConflictError("El préstamo no tiene un ejemplar asignado")

        sede_recepcion = self.sede_repository.get_by_id(
            datos.sede_recepcion_id
        )
        if sede_recepcion is None:
            raise LookupError("No existe la sede de recepción")
        if not sede_recepcion.activa:
            raise ConflictError("La sede de recepción está inactiva")
        if datos.sede_recepcion_id != solicitud.retiro_id:
            raise ConflictError(
                "El socio debe devolver el ejemplar en la sede donde retiró"
            )

        responsable = self.usuario_repository.get_by_id(responsable_id)
        if responsable is None:
            raise LookupError("No existe el usuario responsable")
        if not responsable.activo:
            raise ConflictError("El usuario responsable está inactivo")

        condicion_input = datos.condicion.strip()
        condicion_normalizada = (
            "DAÑADO"
            if condicion_input.upper() in {"DAÑADO", "DANADO", "DAÑADA", "DANADA"}
            else "APTO"
        )
        if not condicion_input:
            raise ValueError("Debe indicar la condición del ejemplar")

        observacion = datos.observacion.strip()
        ahora = datetime.now()
        remito_retorno_id: int | None = None
        inhabilitacion_id: int | None = None

        try:
            prestamo.fecha_devolucion = ahora
            prestamo.condicion_devolucion = condicion_input
            prestamo.observacion_devolucion = observacion or None
            prestamo.responsable_devolucion_id = responsable.id
            solicitud.estado = "DEVUELTA"

            ejemplar.sede_actual_id = sede_recepcion.id
            ejemplar.disponible = False

            if condicion_normalizada == "DAÑADO":
                ejemplar.condicion = "DAÑADO"
                ejemplar.disponible = False
                inhabilitacion = Inhabilitacion(
                    prestamo_id=prestamo.id,
                    fecha_apertura=ahora,
                    motivo=(
                        observacion
                        or "Daño registrado al recibir la devolución"
                    ),
                )
                self.session.add(inhabilitacion)
                self.session.flush()
                inhabilitacion_id = inhabilitacion.id
            else:
                ejemplar.condicion = condicion_input
                if ejemplar.sede_propietaria_id == sede_recepcion.id:
                    ejemplar.disponible = True
                    if self.reserva_service is not None:
                        self.reserva_service.assign_available_copy(ejemplar)

            if (
                condicion_normalizada == "APTO"
                and solicitud.tipo.upper() == "INTERBIBLIOTECARIO"
                and ejemplar.sede_propietaria_id != sede_recepcion.id
            ):
                remito_retorno = Remito(
                    numero=f"RET-{ahora:%Y%m%d}-{prestamo.id}",
                    origen=sede_recepcion,
                    destino=ejemplar.sede_propietaria,
                    creador=responsable,
                )
                remito_retorno.detalles = [
                    DetalleRemito(solicitud=solicitud)
                ]
                remito_retorno.estado_actual = "Creado"
                self.session.add(remito_retorno)
                self.session.flush()
                remito_retorno_id = remito_retorno.id

            self.session.commit()
            self.session.refresh(prestamo)
            if self.reserva_service is not None:
                self.reserva_service.publicar_notificaciones()
        except SQLAlchemyError:
            self.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise

        return DevolucionDTO(
            prestamo_id=prestamo.id,
            socio_id=solicitud.socio_id,
            ejemplar_id=ejemplar.id,
            sede_recepcion_id=sede_recepcion.id,
            fecha_devolucion=ahora,
            condicion=condicion_normalizada,
            observacion=observacion,
            responsable_devolucion_id=responsable.id,
            remito_retorno_id=remito_retorno_id,
            inhabilitacion_id=inhabilitacion_id,
        )

    def get_active(self) -> list[Prestamo]:
        return [
            prestamo
            for prestamo in self.repository.get_all()
            if prestamo.fecha_devolucion is None
        ]

    def get_all(self) -> list[Prestamo]:
        return self.repository.get_all()
