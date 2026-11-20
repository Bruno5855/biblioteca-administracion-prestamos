from ..models import Libro
from ..repositories.libro_repository import LibroRepository
from .base_service import BaseService


class LibroService(BaseService[Libro]):
    def __init__(self, repository: LibroRepository) -> None:
        super().__init__(repository)
        self.repository = repository

    def find_all(self) -> list[Libro]:
        return self.repository.get_all()

    def find_by_id(self, libro_id: int) -> Libro:
        libro = self.repository.get_by_id(libro_id)
        if libro is None:
            raise ValueError(f"No existe un libro activo con id {libro_id}")
        return libro

    def find_by_titulo(self, titulo: str) -> list[Libro]:
        titulo = self._required_text(titulo, "El título")
        return self.repository.find_by_titulo(titulo)

    def find_by_autor(self, autor: str) -> list[Libro]:
        autor = self._required_text(autor, "El autor")
        return self.repository.find_by_autor(autor)

    def find_by_isbn(self, isbn: str) -> Libro:
        isbn = self._required_text(isbn, "El ISBN")
        libro = self.repository.find_by_isbn(isbn)
        if libro is None:
            raise ValueError(f"No existe un libro activo con ISBN '{isbn}'")
        return libro

    def create_libro(
        self,
        isbn: str,
        titulo: str,
        autor: str,
        editorial: str,
        edicion: str,
    ) -> Libro:
        isbn = self._required_text(isbn, "El ISBN")
        titulo = self._required_text(titulo, "El título")
        autor = self._required_text(autor, "El autor")
        editorial = self._required_text(editorial, "La editorial")
        edicion = self._required_text(edicion, "La edición")
        if self.repository.exists_isbn(isbn):
            raise ValueError(f"Ya existe un libro con ISBN '{isbn}'")
        return self.create(
            Libro(
                isbn=isbn,
                titulo=titulo,
                autor=autor,
                editorial=editorial,
                edicion=edicion,
                activo=True,
            )
        )

    def update_libro(self, libro_id: int, cambios: dict[str, object]) -> Libro:
        libro = self.find_by_id(libro_id)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")

        campos = {"isbn", "titulo", "autor", "editorial", "edicion"}
        campos_desconocidos = cambios.keys() - campos
        if campos_desconocidos:
            raise ValueError(
                f"Campos no permitidos para actualizar: "
                f"{', '.join(sorted(campos_desconocidos))}"
            )

        for atributo, valor in cambios.items():
            valor = self._required_text(valor, f"El campo {atributo}")
            if atributo == "isbn" and self.repository.exists_isbn(
                valor, exclude_id=libro_id
            ):
                raise ValueError(f"Ya existe un libro con ISBN '{valor}'")
            setattr(libro, atributo, valor)
        return self.repository.update(libro)

    def delete_libro(self, libro_id: int) -> bool:
        if not self.repository.baja_logica(libro_id):
            raise ValueError(f"No existe un libro activo con id {libro_id}")
        return True

    @staticmethod
    def _required_text(value: object, field: str) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{field} es obligatorio y no puede estar vacío")
        return value.strip()
