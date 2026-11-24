from ..models import Libro
from ..dtos.libro_dto import LibroCreateDTO, LibroUpdateDTO
from ..repositories.libro_repository import LibroRepository
from .base_service import BaseService
from .exceptions import ConflictError


class LibroService(BaseService[Libro]):
    def __init__(self, repository: LibroRepository) -> None:
        super().__init__(repository)
        self.repository = repository

    def get_all(self) -> list[Libro]:
        return self.repository.get_all()

    def get_by_id(self, libro_id: int) -> Libro:
        libro = self.repository.get_by_id(libro_id)
        if libro is None:
            raise LookupError(f"No existe un libro activo con id {libro_id}")
        return libro

    def find_by_title(self, titulo: str) -> list[Libro]:
        titulo = self._required_text(titulo, "El título")
        return self.repository.find_by_titulo(titulo)

    def find_by_author(self, autor: str) -> list[Libro]:
        autor = self._required_text(autor, "El autor")
        return self.repository.find_by_autor(autor)

    def find_by_isbn(self, isbn: str) -> Libro:
        isbn = self._required_text(isbn, "El ISBN")
        libro = self.repository.find_by_isbn(isbn)
        if libro is None:
            raise LookupError(f"No existe un libro activo con ISBN '{isbn}'")
        return libro

    def create(self, datos: LibroCreateDTO) -> Libro:
        isbn = datos.isbn
        if self.repository.exists_isbn(isbn):
            raise ConflictError(f"Ya existe un libro con ISBN '{isbn}'")
        return super().create(
            Libro(
                isbn=datos.isbn,
                titulo=datos.titulo,
                autor=datos.autor,
                editorial=datos.editorial,
                edicion=datos.edicion,
                activo=True,
            )
        )

    def update(self, libro_id: int, datos: LibroUpdateDTO) -> Libro:
        libro = self.get_by_id(libro_id)
        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")
        if "isbn" in cambios and self.repository.exists_isbn(
            cambios["isbn"], exclude_id=libro_id
        ):
            raise ConflictError(f"Ya existe un libro con ISBN '{cambios['isbn']}'")
        for attribute, value in cambios.items():
            setattr(libro, attribute, value)
        return self.repository.update(libro)

    def delete(self, libro_id: int) -> bool:
        if not self.repository.soft_delete(libro_id):
            raise LookupError(f"No existe un libro activo con id {libro_id}")
        return True
