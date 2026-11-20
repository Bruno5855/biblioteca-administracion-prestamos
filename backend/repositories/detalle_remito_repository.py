from ..models import DetalleRemito
from .base_repository import BaseRepository


class DetalleRemitoRepository(BaseRepository[DetalleRemito]):
    model = DetalleRemito
