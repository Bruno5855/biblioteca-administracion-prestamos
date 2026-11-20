from ..models import Socio
from .base_repository import BaseRepository


class SocioRepository(BaseRepository[Socio]):
    model = Socio
