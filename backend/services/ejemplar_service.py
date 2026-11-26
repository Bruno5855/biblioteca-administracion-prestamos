from sqlalchemy.exc import SQLAlchemyError

from ..dtos.ejemplar_dto import EjemplarCreateDTO, EjemplarUpdateDTO
from ..models import Ejemplar, Libro
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.sede_repository import SedeRepository
from .base_service import BaseService
from .exceptions import ConflictError
from .reserva_service import ReservaService


class EjemplarService(BaseService[Ejemplar]):
    def __init__(
        self,
        repository: EjemplarRepository,
        libro_repository: LibroRepository,
        sede_repository: SedeRepository,
        reserva_service: ReservaService | None = None,
    ) -> None:
        super().__init__(repository)
        self.repository = repository
        self.libro_repository = libro_repository
        self.sede_repository = sede_repository
        self.reserva_service = reserva_service

    def get_all(self) -> list[Ejemplar]:
        return self.repository.get_all()

    def find_by_book(self, libro_id: int) -> list[Ejemplar]:
        self._require_libro(libro_id)
        return self.repository.find_by_libro(libro_id)

    def find_by_owner_site(self, sede_id: int) -> list[Ejemplar]:
        self._require_sede(sede_id, "propietaria")
        return self.repository.find_by_sede_propietaria(sede_id)

    def find_by_current_site(self, sede_id: int) -> list[Ejemplar]:
        self._require_sede(sede_id, "actual")
        return self.repository.find_by_sede_actual(sede_id)

    def find_books_by_owner_site(self, sede_id: int) -> list[Libro]:
        self._require_sede(sede_id, "propietaria")
        return self.repository.find_libros_by_sede_propietaria(sede_id)

    def find_by_condition(self, condicion: str) -> list[Ejemplar]:
        condicion = self._required_text(condicion, "La condición")
        return self.repository.find_by_condicion(condicion)

    def create(self, datos: EjemplarCreateDTO) -> Ejemplar:
        self._require_libro(datos.libro_id)
        self._require_sede(datos.sede_propietaria_id, "propietaria")
        sede_actual_id = datos.sede_actual_id
        if sede_actual_id is None:
            sede_actual_id = datos.sede_propietaria_id
        else:
            self._require_sede(sede_actual_id, "actual")
        if self.repository.exists_codigo(datos.codigo):
            raise ConflictError(
                f"Ya existe un ejemplar con el código '{datos.codigo}'"
            )

        ejemplar = Ejemplar(
            codigo=datos.codigo,
            condicion=datos.condicion,
            libro_id=datos.libro_id,
            sede_propietaria_id=datos.sede_propietaria_id,
            sede_actual_id=sede_actual_id,
            activo=True,
            disponible=True,
        )
        try:
            self.repository.session.add(ejemplar)
            self.repository.session.flush()
            if self.reserva_service is not None:
                self.reserva_service.assign_available_copy(ejemplar)
            self.repository.session.commit()
        except SQLAlchemyError:
            self.repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise
        self.repository.session.refresh(ejemplar)
        if self.reserva_service is not None:
            self.reserva_service.publicar_notificaciones()
        return ejemplar

    def update(self, ejemplar_id: int, datos: EjemplarUpdateDTO) -> Ejemplar:
        ejemplar = self.repository.get_by_id(ejemplar_id)
        if ejemplar is None:
            raise LookupError(f"No existe un ejemplar activo con id {ejemplar_id}")
        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")

        if "codigo" in cambios:
            codigo = cambios["codigo"]
            if self.repository.exists_codigo(codigo, exclude_id=ejemplar_id):
                raise ConflictError(f"Ya existe un ejemplar con el código '{codigo}'")
        if "libro_id" in cambios:
            self._require_libro(cambios["libro_id"])
        if "sede_propietaria_id" in cambios:
            self._require_sede(
                cambios["sede_propietaria_id"],
                "propietaria",
            )
        if "sede_actual_id" in cambios and cambios["sede_actual_id"] is not None:
            self._require_sede(
                cambios["sede_actual_id"],
                "actual",
            )

        if (
            self.reserva_service is not None
            and self.reserva_service.has_ready_reservation(ejemplar_id)
            and {
                "activo",
                "disponible",
                "libro_id",
                "sede_actual_id",
                "sede_propietaria_id",
            }.intersection(cambios)
        ):
            raise ConflictError(
                "No se puede cambiar un ejemplar asignado a una reserva lista"
            )

        for atributo, valor in cambios.items():
            setattr(ejemplar, atributo, valor)
        try:
            if ejemplar.disponible and self.reserva_service is not None:
                self.reserva_service.assign_available_copy(ejemplar)
            updated = self.repository.update(ejemplar)
        except SQLAlchemyError:
            self.repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise
        if self.reserva_service is not None:
            self.reserva_service.publicar_notificaciones()
        return updated

    def delete(self, ejemplar_id: int) -> bool:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        self._require_disponible(ejemplar)
        deleted = self.repository.soft_delete(ejemplar_id)
        if deleted is None:
            raise LookupError(f"No existe un ejemplar activo con id {ejemplar_id}")
        return True

    def reserve(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        if not ejemplar.disponible:
            raise ConflictError(
                f"El ejemplar {ejemplar_id} ya está reservado o prestado"
            )
        ejemplar.disponible = False
        return self.repository.update(ejemplar)

    def release(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        if (
            self.reserva_service is not None
            and self.reserva_service.has_ready_reservation(ejemplar_id)
        ):
            raise ConflictError(
                "El ejemplar está asignado a una reserva lista para retirar"
            )
        if ejemplar.disponible:
            raise ConflictError(f"El ejemplar {ejemplar_id} ya está disponible")
        ejemplar.disponible = True
        try:
            if self.reserva_service is not None:
                self.reserva_service.assign_available_copy(ejemplar)
            updated = self.repository.update(ejemplar)
        except SQLAlchemyError:
            self.repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise
        if self.reserva_service is not None:
            self.reserva_service.publicar_notificaciones()
        return updated

    def activate(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self.repository.get_any_by_id(ejemplar_id)
        if ejemplar is None:
            raise LookupError(f"No existe un ejemplar con id {ejemplar_id}")
        if ejemplar.activo:
            raise ConflictError(f"El ejemplar {ejemplar_id} ya está activo")
        self._require_libro(ejemplar.libro_id)
        self._require_sede(ejemplar.sede_propietaria_id, "propietaria")
        if ejemplar.sede_actual_id is not None:
            self._require_sede(ejemplar.sede_actual_id, "actual")
        ejemplar.activo = True
        try:
            if ejemplar.disponible and self.reserva_service is not None:
                self.reserva_service.assign_available_copy(ejemplar)
            updated = self.repository.update(ejemplar)
        except SQLAlchemyError:
            self.repository.session.rollback()
            if self.reserva_service is not None:
                self.reserva_service.descartar_notificaciones()
            raise
        if self.reserva_service is not None:
            self.reserva_service.publicar_notificaciones()
        return updated

    def deactivate(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        self._require_disponible(ejemplar)
        ejemplar.activo = False
        return self.repository.update(ejemplar)

    def _require_active_ejemplar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self.repository.get_by_id(ejemplar_id)
        if ejemplar is None:
            raise LookupError(f"No existe un ejemplar activo con id {ejemplar_id}")
        return ejemplar

    def _require_disponible(self, ejemplar: Ejemplar) -> None:
        if not ejemplar.disponible:
            raise ConflictError(
                f"No se puede desactivar el ejemplar {ejemplar.id} "
                "porque no está disponible"
            )

    def _require_libro(self, libro_id: int) -> None:
        if self.libro_repository.get_by_id(libro_id) is None:
            raise LookupError(f"No existe un libro activo con id {libro_id}")

    def _require_sede(self, sede_id: int, tipo: str) -> None:
        if self.sede_repository.get_active_by_id(sede_id) is None:
            raise LookupError(f"No existe una sede activa {tipo} con id {sede_id}")
