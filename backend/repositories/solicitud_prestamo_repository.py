from ..models import SolicitudPrestamo
from .base_repository import BaseRepository


class SolicitudPrestamoRepository(BaseRepository[SolicitudPrestamo]):
    model = SolicitudPrestamo
