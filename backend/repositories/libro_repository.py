from ..models import Libro
from .base_repository import BaseRepository


class LibroRepository(BaseRepository[Libro]):
    model = Libro
