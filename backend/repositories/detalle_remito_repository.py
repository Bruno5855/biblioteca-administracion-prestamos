from sqlalchemy import select

from ..models import DetalleRemito, Remito
from .base_repository import BaseRepository


class DetalleRemitoRepository(BaseRepository[DetalleRemito]):
    model = DetalleRemito

    def find_by_solicitud_id(self, solicitud_id: int) -> DetalleRemito | None:
        statement = select(DetalleRemito).where(
            DetalleRemito.solicitud_id == solicitud_id
        )
        return self.session.scalar(statement)

    def exists_by_solicitud_id(self, solicitud_id: int) -> bool:
        statement = select(DetalleRemito.id).where(
            DetalleRemito.solicitud_id == solicitud_id
        )
        return self.session.scalar(statement) is not None

    def exists_by_route(
        self,
        solicitud_id: int,
        origen_id: int,
        destino_id: int,
    ) -> bool:
        statement = (
            select(DetalleRemito.id)
            .join(Remito, DetalleRemito.remito_id == Remito.id)
            .where(
                DetalleRemito.solicitud_id == solicitud_id,
                Remito.origen_id == origen_id,
                Remito.destino_id == destino_id,
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None
