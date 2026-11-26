from collections.abc import Callable
from datetime import datetime, timedelta

from sqlalchemy.exc import SQLAlchemyError

from ..dtos.remito_actualizacion_dto import RemitoActualizacionDTO
from ..dtos.remito_alta_dto import RemitoAltaDTO
from ..dtos.remito_dto import DetalleRemitoAltaDTO, RemitoDTO
from ..models import DetalleRemito, Remito, SolicitudPrestamo, Usuario
from ..repositories.detalle_remito_repository import DetalleRemitoRepository
from ..repositories.remito_repository import RemitoRepository
from ..repositories.sede_repository import SedeRepository
from ..repositories.solicitud_prestamo_repository import SolicitudPrestamoRepository
from ..repositories.usuario_repository import UsuarioRepository
from .correo_service import notificar_por_correo
from .exceptions import ConflictError
from .reserva_service import ReservaService

Transition = Callable[[Remito, Usuario], None]


class RemitoService:
    def __init__(
        self,
        remito_repository: RemitoRepository,
        sede_repository: SedeRepository,
        usuario_repository: UsuarioRepository,
        detalle_repository: DetalleRemitoRepository,
        solicitud_repository: SolicitudPrestamoRepository,
        reserva_service: ReservaService | None = None,
    ) -> None:
        self.remito_repository = remito_repository
        self.sede_repository = sede_repository
        self.usuario_repository = usuario_repository
        self.detalle_repository = detalle_repository
        self.solicitud_repository = solicitud_repository
        self.reserva_service = reserva_service

    def create(self, datos: RemitoAltaDTO, creador_id: int) -> RemitoDTO:
        numero = datos.numero
        if self.remito_repository.get_by_numero(numero) is not None:
            raise ConflictError("Ya existe un remito con ese número")

        origen = self.sede_repository.get_active_by_id(datos.origen_id)
        if origen is None:
            raise LookupError("No existe una sede de origen activa")

        destino = self.sede_repository.get_active_by_id(datos.destino_id)
        if destino is None:
            raise LookupError("No existe una sede de destino activa")
        if origen.id == destino.id:
            raise ConflictError("El origen y destino del remito deben ser distintos")
        if not datos.solicitud_ids:
            raise ValueError("Debe asociar al menos una solicitud al remito")
        if len(set(datos.solicitud_ids)) != len(datos.solicitud_ids):
            raise ValueError("No se puede incluir dos veces la misma solicitud")

        creador = self.usuario_repository.get_by_id(creador_id)
        if creador is None or not creador.activo:
            raise LookupError("No existe un usuario creador activo")

        solicitudes = []
        for solicitud_id in datos.solicitud_ids:
            solicitud = self.solicitud_repository.get_by_id(solicitud_id)
            if solicitud is None:
                raise LookupError(f"No existe la solicitud {solicitud_id}")
            if self._es_remito_retorno(solicitud, origen.id, destino.id):
                self._validar_solicitud_retorno(solicitud, origen.id, destino.id)
            else:
                self._validar_solicitud_pendiente(solicitud, origen.id, destino.id)
            solicitudes.append(solicitud)

        remito = Remito(numero, origen, destino, creador)
        remito.detalles = [
            DetalleRemito(solicitud=solicitud)
            for solicitud in solicitudes
        ]
        try:
            created = self.remito_repository.create(remito)
        except SQLAlchemyError:
            self.remito_repository.session.rollback()
            raise
        return self._to_dto(created)

    def get_all(self) -> list[RemitoDTO]:
        return [
            self._to_dto(remito)
            for remito in self.remito_repository.get_all()
        ]

    def get_by_id(self, remito_id: int) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        return self._to_dto(remito)

    def add_detail(
        self,
        remito_id: int,
        datos: DetalleRemitoAltaDTO,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado":
            raise ConflictError(
                "Solo se pueden agregar ejemplares a remitos en estado Creado"
            )

        solicitud = self.solicitud_repository.get_by_id(datos.solicitud_id)
        if solicitud is None:
            raise LookupError("No existe la solicitud")
        if self._es_remito_retorno(
            solicitud,
            remito.origen_id,
            remito.destino_id,
        ):
            self._validar_solicitud_retorno(
                solicitud,
                remito.origen_id,
                remito.destino_id,
            )
        else:
            self._validar_solicitud_pendiente(
                solicitud,
                remito.origen_id,
                remito.destino_id,
            )

        solicitud.ejemplar.disponible = False
        remito.detalles.append(DetalleRemito(solicitud=solicitud))
        return self._to_dto(self.remito_repository.update(remito))

    def update(
        self,
        remito_id: int,
        datos: RemitoActualizacionDTO,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado":
            raise ConflictError("Solo se pueden editar remitos en estado Creado")

        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")
        numero = cambios.get("numero", remito.numero)
        if numero != remito.numero:
            otro_remito = self.remito_repository.get_by_numero(numero)
            if otro_remito is not None:
                raise ConflictError("Ya existe un remito con ese número")

        origen_id = cambios.get("origen_id", remito.origen_id)
        destino_id = cambios.get("destino_id", remito.destino_id)
        if remito.detalles and (
            origen_id != remito.origen_id
            or destino_id != remito.destino_id
        ):
            raise ConflictError(
                "No se puede cambiar el origen o destino de un remito con detalles"
            )
        origen = self.sede_repository.get_by_id(origen_id)
        if origen is None:
            raise LookupError("No existe la sede de origen")
        destino = self.sede_repository.get_by_id(destino_id)
        if destino is None:
            raise LookupError("No existe la sede de destino")

        remito.numero = numero
        remito.origen = origen
        remito.destino = destino
        return self._to_dto(self.remito_repository.update(remito))

    def delete(self, remito_id: int) -> bool:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")
        if remito.estado_actual != "Creado" or remito.detalles:
            raise ConflictError(
                "No se pueden eliminar remitos con detalles o ya procesados"
            )
        if not self.remito_repository.delete(remito_id):
            raise LookupError("Remito no encontrado")
        return True

    def pack(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(
            remito_id,
            usuario_id,
            Remito.empaquetar,
            require_details=True,
        )

    def dispatch(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(remito_id, usuario_id, Remito.despachar)

    def register_receipt(
        self,
        remito_id: int,
        usuario_id: int,
    ) -> RemitoDTO:
        return self._transition(
            remito_id,
            usuario_id,
            Remito.registrar_recepcion,
        )

    def cancel(self, remito_id: int, usuario_id: int) -> RemitoDTO:
        return self._transition(remito_id, usuario_id, Remito.cancelar)

    def _transition(
        self,
        remito_id: int,
        usuario_id: int,
        transition: Transition,
        require_details: bool = False,
    ) -> RemitoDTO:
        remito = self.remito_repository.get_by_id(remito_id)
        if remito is None:
            raise LookupError("Remito no encontrado")

        usuario = self.usuario_repository.get_by_id(usuario_id)
        if usuario is None or not usuario.activo:
            raise LookupError("No existe un usuario activo")

        if require_details and not remito.detalles:
            raise ConflictError("No se puede empaquetar un remito sin ejemplares")

        try:
            transition(remito, usuario)
            self._update_contents_for_state(remito)
            resultado = self._to_dto(self.remito_repository.update(remito))
        except ValueError as error:
            self.remito_repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise ConflictError(str(error)) from error
        except SQLAlchemyError:
            self.remito_repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise
        # Notificar solo al recibir un envío de ida, después del commit.
        if remito.estado_actual == "Recibido":
            for detalle in remito.detalles:
                solicitud = detalle.solicitud
                if solicitud.reserva_id is not None:
                    continue
                if not self._es_remito_retorno(
                    solicitud, remito.origen_id, remito.destino_id
                ):
                    fecha_limite = (
                        solicitud.inicio_disponibilidad + timedelta(hours=24)
                    )
                    notificar_por_correo(
                        solicitud,
                        solicitud.socio.correo,
                        "¡Tu libro ya está disponible para retirar!\n\n"
                        f"Libro: {solicitud.libro.titulo}\n"
                        f"Sede para retirarlo: {remito.destino.nombre}\n"
                        f"Retíralo hasta el día {fecha_limite.strftime('%d/%m/%Y')}.",
                    )
        if self.reserva_service is not None:
            self.reserva_service.publicar_notificaciones()
        return resultado

    def _validar_solicitud_pendiente(
        self,
        solicitud: SolicitudPrestamo,
        origen_id: int,
        destino_id: int,
    ) -> None:
        if solicitud.tipo.upper() != "INTERBIBLIOTECARIO":
            raise ConflictError(
                "Solo se pueden agregar solicitudes interbibliotecarias a un remito"
            )
        if solicitud.estado.upper() != "PENDIENTE_TRASLADO":
            raise ConflictError(
                "La solicitud no está pendiente de traslado"
            )
        if solicitud.prestamo is not None:
            raise ConflictError(
                "No se puede trasladar una solicitud que ya tiene un préstamo"
            )
        if (
            solicitud.reserva is not None
            and solicitud.reserva.estado.upper() != "ACTIVA"
        ):
            raise ConflictError(
                "La reserva asociada ya no está activa"
            )
        if (
            solicitud.origen_id != origen_id
            or solicitud.retiro_id != destino_id
        ):
            raise ConflictError(
                "El origen y destino de la solicitud deben coincidir con el remito"
            )
        ejemplar = solicitud.ejemplar
        if ejemplar is None or not ejemplar.activo:
            raise ConflictError(
                "La solicitud debe tener un ejemplar activo asignado"
            )
        if ejemplar.sede_actual_id != origen_id:
            raise ConflictError("El ejemplar no se encuentra en la sede de origen")
        if ejemplar.disponible:
            raise ConflictError(
                "El ejemplar asignado a la solicitud ya no está reservado para traslado"
            )
        if self.detalle_repository.exists_by_route(
            solicitud.id,
            origen_id,
            destino_id,
        ):
            raise ConflictError("La solicitud ya está asignada a un remito")

    def _es_remito_retorno(
        self,
        solicitud: SolicitudPrestamo,
        origen_id: int,
        destino_id: int,
    ) -> bool:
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

    def _validar_solicitud_retorno(
        self,
        solicitud: SolicitudPrestamo,
        origen_id: int,
        destino_id: int,
    ) -> None:
        if solicitud.tipo.upper() != "INTERBIBLIOTECARIO":
            raise ConflictError(
                "Solo se pueden generar remitos de retorno para préstamos interbibliotecarios"
            )
        if solicitud.estado.upper() != "DEVUELTA":
            raise ConflictError(
                "La solicitud debe tener una devolución registrada"
            )
        if solicitud.prestamo is None or solicitud.prestamo.fecha_devolucion is None:
            raise ConflictError(
                "La solicitud no tiene un préstamo cerrado"
            )
        ejemplar = solicitud.ejemplar
        if (
            ejemplar is None
            or not ejemplar.activo
            or ejemplar.condicion.upper() == "DAÑADO"
        ):
            raise ConflictError(
                "El ejemplar debe estar activo y apto para retornar"
            )
        if solicitud.retiro_id != origen_id:
            raise ConflictError(
                "El remito de retorno debe iniciar en la sede de devolución"
            )
        if ejemplar.sede_propietaria_id != destino_id:
            raise ConflictError(
                "El remito de retorno debe finalizar en la sede propietaria"
            )
        if self.detalle_repository.exists_by_route(
            solicitud.id,
            origen_id,
            destino_id,
        ):
            raise ConflictError("La solicitud ya tiene un remito de retorno")

    def _update_contents_for_state(self, remito: Remito) -> None:
        for detalle in remito.detalles:
            solicitud = detalle.solicitud
            ejemplar = solicitud.ejemplar
            if ejemplar is None:
                raise ConflictError("El detalle del remito no tiene un ejemplar asignado")

            es_retorno = self._es_remito_retorno(
                solicitud,
                remito.origen_id,
                remito.destino_id,
            )
            if remito.estado_actual == "Empaquetado":
                ejemplar.disponible = False
            elif remito.estado_actual == "EnTransito":
                ejemplar.sede_actual_id = None
                ejemplar.disponible = False
                if (
                    not es_retorno
                    and solicitud.estado.upper() != "CANCELADA"
                ):
                    solicitud.estado = "EN_TRANSITO"
            elif remito.estado_actual == "Recibido":
                ejemplar.sede_actual_id = remito.destino_id
                ejemplar.disponible = False
                if es_retorno:
                    ejemplar.disponible = ejemplar.condicion.upper() != "DAÑADO"
                    if ejemplar.disponible and self.reserva_service is not None:
                        self.reserva_service.assign_available_copy(ejemplar)
                elif solicitud.estado.upper() == "CANCELADA":
                    ejemplar.disponible = (
                        ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
                    )
                    if ejemplar.disponible and self.reserva_service is not None:
                        self.reserva_service.assign_available_copy(ejemplar)
                else:
                    solicitud.estado = "LISTA"
                    ahora = datetime.now()
                    solicitud.inicio_disponibilidad = ahora
                    if (
                        solicitud.reserva is not None
                        and self.reserva_service is not None
                    ):
                        self.reserva_service.mark_reservation_ready(
                            solicitud.reserva,
                            ejemplar,
                            ahora,
                        )
            elif remito.estado_actual == "Cancelado":
                ejemplar.sede_actual_id = remito.origen_id
                if es_retorno:
                    ejemplar.disponible = False
                else:
                    solicitud.estado = "CANCELADA"
                    if solicitud.reserva is not None and self.reserva_service is not None:
                        self.reserva_service.cancel_from_remito(
                            solicitud.reserva,
                            ejemplar,
                        )
                    else:
                        ejemplar.disponible = (
                            ejemplar.condicion.upper() not in {"DAÑADO", "DANADO"}
                        )
                        if ejemplar.disponible and self.reserva_service is not None:
                            self.reserva_service.assign_available_copy(ejemplar)

    @staticmethod
    def _to_dto(remito: Remito) -> RemitoDTO:
        return RemitoDTO(
            id=remito.id,
            numero=remito.numero,
            origen_id=remito.origen_id,
            destino_id=remito.destino_id,
            creador_id=remito.creador_id,
            estado_actual=remito.estado_actual,
            tipo=(
                "RETORNO"
                if remito.numero.upper().startswith("RET-")
                else "IDA"
            ),
            detalles=[
                {
                    "solicitud_id": detalle.solicitud_id,
                    "ejemplar_id": detalle.solicitud.ejemplar_id,
                }
                for detalle in remito.detalles
            ],
            cambios_estado=[
                {
                    "estado": cambio.estado,
                    "fecha_hora_inicio": cambio.fecha_hora_inicio,
                    "fecha_hora_fin": cambio.fecha_hora_fin,
                    "usuario_id": cambio.usuario_id,
                }
                for cambio in remito.cambios_estado
            ],
        )
