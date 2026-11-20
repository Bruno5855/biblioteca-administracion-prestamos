from ..models import Remito
from .base_repository import BaseRepository


class RemitoRepository(BaseRepository[Remito]):
    model = Remito
