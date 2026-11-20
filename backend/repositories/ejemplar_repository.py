from ..models import Ejemplar
from .base_repository import BaseRepository


class EjemplarRepository(BaseRepository[Ejemplar]):
    model = Ejemplar
