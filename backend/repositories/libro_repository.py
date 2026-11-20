from sqlalchemy import select

from ..models import Libro
from .base_repository import BaseRepository


class LibroRepository(BaseRepository[Libro]):
    model = Libro

    def get_all(self) -> list[Libro]:
        statement = select(Libro).where(Libro.activo.is_(True))
        return list(self.session.scalars(statement).all())

    def get_by_id(self, entity_id: int) -> Libro | None:
        statement = select(Libro).where(
            Libro.id == entity_id,
            Libro.activo.is_(True),
        )
        return self.session.scalar(statement)

    def find_by_titulo(self, titulo: str) -> list[Libro]:
        statement = (
            select(Libro)
            .where(
                Libro.activo.is_(True),
                Libro.titulo.ilike(f"%{titulo}%"),
            )
            .order_by(Libro.titulo)
        )
        return list(self.session.scalars(statement).all())

    def find_by_autor(self, autor: str) -> list[Libro]:
        statement = (
            select(Libro)
            .where(
                Libro.activo.is_(True),
                Libro.autor.ilike(f"%{autor}%"),
            )
            .order_by(Libro.autor)
        )
        return list(self.session.scalars(statement).all())

    def find_by_isbn(self, isbn: str) -> Libro | None:
        statement = select(Libro).where(
            Libro.isbn == isbn,
            Libro.activo.is_(True),
        )
        return self.session.scalar(statement)

    def exists_isbn(self, isbn: str, exclude_id: int | None = None) -> bool:
        statement = select(Libro.id).where(Libro.isbn == isbn)
        if exclude_id is not None:
            statement = statement.where(Libro.id != exclude_id)
        return self.session.scalar(statement) is not None

    def baja_logica(self, entity_id: int) -> bool:
        libro = self.get_by_id(entity_id)
        if libro is None:
            return False
        libro.activo = False
        self.session.commit()
        self.session.refresh(libro)
        return True
