from sqlalchemy import select

from ..models import Socio
from .base_repository import BaseRepository


class SocioRepository(BaseRepository[Socio]):
    model = Socio

    def get_by_dni(self, dni: str) -> Socio | None:
        return self.session.scalar(select(Socio).where(Socio.dni == dni))
