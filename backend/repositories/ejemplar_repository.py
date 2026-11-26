from sqlalchemy import func, select, update

from ..models import Ejemplar, Libro
from .base_repository import BaseRepository


class EjemplarRepository(BaseRepository[Ejemplar]):
    model = Ejemplar

    def get_all(self) -> list[Ejemplar]:
        statement = select(Ejemplar).where(Ejemplar.activo.is_(True))
        return list(self.session.scalars(statement).all())

    def get_by_id(self, entity_id: int) -> Ejemplar | None:
        statement = select(Ejemplar).where(
            Ejemplar.id == entity_id,
            Ejemplar.activo.is_(True),
        )
        return self.session.scalar(statement)

    def get_any_by_id(self, entity_id: int) -> Ejemplar | None:
        return self.session.get(Ejemplar, entity_id)

    def find_by_libro(self, libro_id: int) -> list[Ejemplar]:
        statement = select(Ejemplar).where(
            Ejemplar.libro_id == libro_id,
            Ejemplar.activo.is_(True),
        )
        return list(self.session.scalars(statement).all())

    def find_by_sede_propietaria(self, sede_id: int) -> list[Ejemplar]:
        statement = select(Ejemplar).where(
            Ejemplar.sede_propietaria_id == sede_id,
            Ejemplar.activo.is_(True),
        )
        return list(self.session.scalars(statement).all())

    def find_by_sede_actual(self, sede_id: int) -> list[Ejemplar]:
        statement = select(Ejemplar).where(
            Ejemplar.sede_actual_id == sede_id,
            Ejemplar.activo.is_(True),
        )
        return list(self.session.scalars(statement).all())

    def find_available_for_reservation(
        self,
        libro_id: int,
        sede_id: int,
    ) -> Ejemplar | None:
        statement = (
            select(Ejemplar)
            .where(
                Ejemplar.libro_id == libro_id,
                Ejemplar.activo.is_(True),
                Ejemplar.disponible.is_(True),
                Ejemplar.sede_actual_id == sede_id,
                func.upper(Ejemplar.condicion).not_in(["DAÑADO", "DANADO"]),
            )
            .order_by(Ejemplar.id)
            .limit(1)
        )
        return self.session.scalar(statement)

    def find_available_for_book(self, libro_id: int) -> list[Ejemplar]:
        statement = (
            select(Ejemplar)
            .where(
                Ejemplar.libro_id == libro_id,
                Ejemplar.activo.is_(True),
                Ejemplar.disponible.is_(True),
                Ejemplar.sede_actual_id.is_not(None),
                func.upper(Ejemplar.condicion).not_in(["DAÑADO", "DANADO"]),
            )
            .order_by(Ejemplar.id)
        )
        return list(self.session.scalars(statement).all())

    def claim_for_assignment(self, ejemplar: Ejemplar) -> bool:
        self.session.flush()
        statement = (
            update(Ejemplar)
            .where(
                Ejemplar.id == ejemplar.id,
                Ejemplar.activo.is_(True),
                Ejemplar.disponible.is_(True),
                Ejemplar.sede_actual_id == ejemplar.sede_actual_id,
                func.upper(Ejemplar.condicion).not_in(["DAÑADO", "DANADO"]),
            )
            .values(disponible=False)
        )
        result = self.session.execute(
            statement,
            execution_options={"synchronize_session": False},
        )
        if result.rowcount != 1:
            return False
        ejemplar.disponible = False
        return True

    def find_by_condicion(self, condicion: str) -> list[Ejemplar]:
        statement = select(Ejemplar).where(
            Ejemplar.condicion.ilike(f"%{condicion}%"),
            Ejemplar.activo.is_(True),
        )
        return list(self.session.scalars(statement).all())

    def find_libros_by_sede_propietaria(self, sede_id: int) -> list[Libro]:
        statement = (
            select(Libro)
            .join(Ejemplar, Ejemplar.libro_id == Libro.id)
            .where(
                Ejemplar.sede_propietaria_id == sede_id,
                Ejemplar.activo.is_(True),
                Libro.activo.is_(True),
            )
            .distinct()
            .order_by(Libro.titulo)
        )
        return list(self.session.scalars(statement).all())

    def exists_codigo(self, codigo: str, exclude_id: int | None = None) -> bool:
        statement = select(Ejemplar.id).where(Ejemplar.codigo == codigo)
        if exclude_id is not None:
            statement = statement.where(Ejemplar.id != exclude_id)
        return self.session.scalar(statement) is not None

    def soft_delete(self, entity_id: int) -> Ejemplar | None:
        ejemplar = self.get_by_id(entity_id)
        if ejemplar is None:
            return None
        ejemplar.activo = False
        self.session.commit()
        self.session.refresh(ejemplar)
        return ejemplar
