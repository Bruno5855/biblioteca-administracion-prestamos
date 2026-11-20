from ..models import Reserva
from .base_repository import BaseRepository


class ReservaRepository(BaseRepository[Reserva]):
    model = Reserva
