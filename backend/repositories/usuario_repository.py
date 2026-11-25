from sqlalchemy import select

from ..models import Usuario
from .base_repository import BaseRepository


class UsuarioRepository(BaseRepository[Usuario]):
    model = Usuario

    def get_by_nombre_usuario(self, nombre_usuario: str) -> Usuario | None:
        statement = select(Usuario).where(
            Usuario.nombre_usuario == nombre_usuario
        )
        return self.session.scalar(statement)
