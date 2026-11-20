from ..models import CambioEstadoRemito
from .base_repository import BaseRepository


class CambioEstadoRemitoRepository(BaseRepository[CambioEstadoRemito]):
    model = CambioEstadoRemito
