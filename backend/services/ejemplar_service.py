from ..models import Ejemplar, Libro
from ..repositories.ejemplar_repository import EjemplarRepository
from ..repositories.libro_repository import LibroRepository
from ..repositories.sede_repository import SedeRepository
from .base_service import BaseService


class EjemplarService(BaseService[Ejemplar]):
    def __init__(
        self,
        repository: EjemplarRepository,
        libro_repository: LibroRepository,
        sede_repository: SedeRepository,
    ) -> None:
        super().__init__(repository)
        self.repository = repository
        self.libro_repository = libro_repository
        self.sede_repository = sede_repository

    def find_all(self) -> list[Ejemplar]:
        return self.repository.get_all()

    def find_by_libro(self, libro_id: int) -> list[Ejemplar]:
        self._require_libro(libro_id)
        return self.repository.find_by_libro(libro_id)

    def find_by_sede_propietaria(self, sede_id: int) -> list[Ejemplar]:
        self._require_sede(sede_id, "propietaria")
        return self.repository.find_by_sede_propietaria(sede_id)

    def find_by_sede_actual(self, sede_id: int) -> list[Ejemplar]:
        self._require_sede(sede_id, "actual")
        return self.repository.find_by_sede_actual(sede_id)

    def find_libros_by_sede_propietaria(self, sede_id: int) -> list[Libro]:
        self._require_sede(sede_id, "propietaria")
        return self.repository.find_libros_by_sede_propietaria(sede_id)

    def find_by_condicion(self, condicion: str) -> list[Ejemplar]:
        condicion = self._required_text(condicion, "La condición")
        return self.repository.find_by_condicion(condicion)

    def create_ejemplar(
        self,
        codigo: str,
        condicion: str,
        libro_id: int,
        sede_propietaria_id: int,
        sede_actual_id: int | None,
    ) -> Ejemplar:
        codigo = self._required_text(codigo, "El código")
        condicion = self._required_text(condicion, "La condición")
        self._require_libro(libro_id)
        self._require_sede(sede_propietaria_id, "propietaria")
        if sede_actual_id is None:
            sede_actual_id = sede_propietaria_id
        else:
            self._require_sede(sede_actual_id, "actual")
        if self.repository.exists_codigo(codigo):
            raise ValueError(f"Ya existe un ejemplar con el código '{codigo}'")

        return self.create(
            Ejemplar(
                codigo=codigo,
                condicion=condicion,
                libro_id=libro_id,
                sede_propietaria_id=sede_propietaria_id,
                sede_actual_id=sede_actual_id,
                activo=True,
                disponible=True,
            )
        )

    def update_ejemplar(
        self,
        ejemplar_id: int,
        cambios: dict[str, object],
    ) -> Ejemplar:
        ejemplar = self.repository.get_by_id(ejemplar_id)
        if ejemplar is None:
            raise ValueError(f"No existe un ejemplar activo con id {ejemplar_id}")
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")

        cambios = dict(cambios)
        if "codigo" in cambios:
            codigo = self._required_text(cambios["codigo"], "El código")
            if self.repository.exists_codigo(codigo, exclude_id=ejemplar_id):
                raise ValueError(f"Ya existe un ejemplar con el código '{codigo}'")
            cambios["codigo"] = codigo
        if "condicion" in cambios:
            cambios["condicion"] = self._required_text(
                cambios["condicion"], "La condición"
            )
        if "libro_id" in cambios:
            self._require_libro(self._required_id(cambios["libro_id"], "El libro"))
        if "sede_propietaria_id" in cambios:
            self._require_sede(
                self._required_id(
                    cambios["sede_propietaria_id"], "La sede propietaria"
                ),
                "propietaria",
            )
        if "sede_actual_id" in cambios and cambios["sede_actual_id"] is not None:
            self._require_sede(
                self._required_id(cambios["sede_actual_id"], "La sede actual"),
                "actual",
            )

        for atributo, valor in cambios.items():
            setattr(ejemplar, atributo, valor)
        return self.repository.update(ejemplar)

    def delete_ejemplar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        self._require_disponible(ejemplar)
        deleted = self.repository.baja_logica(ejemplar_id)
        if deleted is None:
            raise ValueError(f"No existe un ejemplar activo con id {ejemplar_id}")
        return deleted

    def reservar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        if not ejemplar.disponible:
            raise ValueError(f"El ejemplar {ejemplar_id} ya está reservado o prestado")
        ejemplar.disponible = False
        return self.repository.update(ejemplar)

    def liberar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        if ejemplar.disponible:
            raise ValueError(f"El ejemplar {ejemplar_id} ya está disponible")
        ejemplar.disponible = True
        return self.repository.update(ejemplar)

    def activar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self.repository.get_any_by_id(ejemplar_id)
        if ejemplar is None:
            raise ValueError(f"No existe un ejemplar con id {ejemplar_id}")
        if ejemplar.activo:
            raise ValueError(f"El ejemplar {ejemplar_id} ya está activo")
        self._require_libro(ejemplar.libro_id)
        self._require_sede(ejemplar.sede_propietaria_id, "propietaria")
        if ejemplar.sede_actual_id is not None:
            self._require_sede(ejemplar.sede_actual_id, "actual")
        ejemplar.activo = True
        return self.repository.update(ejemplar)

    def desactivar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self._require_active_ejemplar(ejemplar_id)
        self._require_disponible(ejemplar)
        ejemplar.activo = False
        return self.repository.update(ejemplar)

    def _require_active_ejemplar(self, ejemplar_id: int) -> Ejemplar:
        ejemplar = self.repository.get_by_id(ejemplar_id)
        if ejemplar is None:
            raise ValueError(f"No existe un ejemplar activo con id {ejemplar_id}")
        return ejemplar

    def _require_disponible(self, ejemplar: Ejemplar) -> None:
        if not ejemplar.disponible:
            raise ValueError(
                f"No se puede desactivar el ejemplar {ejemplar.id} "
                "porque no está disponible"
            )

    def _require_libro(self, libro_id: int) -> None:
        if self.libro_repository.get_by_id(libro_id) is None:
            raise ValueError(f"No existe un libro activo con id {libro_id}")

    def _require_sede(self, sede_id: int, tipo: str) -> None:
        if self.sede_repository.get_active_by_id(sede_id) is None:
            raise ValueError(f"No existe una sede activa {tipo} con id {sede_id}")

    @staticmethod
    def _required_text(value: object, field: str) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{field} es obligatorio y no puede estar vacío")
        return value.strip()

    @staticmethod
    def _required_id(value: object, field: str) -> int:
        if not isinstance(value, int) or isinstance(value, bool) or value <= 0:
            raise ValueError(f"{field} debe ser un identificador positivo")
        return value
