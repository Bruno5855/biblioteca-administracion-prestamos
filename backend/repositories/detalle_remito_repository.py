from sqlalchemy import select

from ..models import DetalleRemito
from .base_repository import BaseRepository


class DetalleRemitoRepository(BaseRepository[DetalleRemito]):
    model = DetalleRemito

    def exists_by_solicitud_id(self, solicitud_id: int) -> bool:
        statement = select(DetalleRemito.id).where(
            DetalleRemito.solicitud_id == solicitud_id
        )
        return self.session.scalar(statement) is not None
