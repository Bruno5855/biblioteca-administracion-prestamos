from sqlalchemy import select

from ..models import Remito
from .base_repository import BaseRepository


class RemitoRepository(BaseRepository[Remito]):
    model = Remito

    def get_by_numero(self, numero: str) -> Remito | None:
        return self.session.scalar(select(Remito).where(Remito.numero == numero))
