from ..models import Prestamo
from .base_repository import BaseRepository


class PrestamoRepository(BaseRepository[Prestamo]):
    model = Prestamo
