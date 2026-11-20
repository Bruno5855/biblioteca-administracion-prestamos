from ..models import Sede
from .base_repository import BaseRepository


class SedeRepository(BaseRepository[Sede]):
    model = Sede
