from ..models import Sede
from .base_repository import BaseRepository


class SedeRepository(BaseRepository[Sede]):
    model = Sede

    def get_active_by_id(self, sede_id: int) -> Sede | None:
        sede = self.get_by_id(sede_id)
        return sede if sede is not None and sede.activa else None
