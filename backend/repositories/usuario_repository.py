from sqlalchemy import select, update

from ..models import Usuario
from .base_repository import BaseRepository


class UsuarioRepository(BaseRepository[Usuario]):
    model = Usuario

    def get_by_nombre_usuario(self, nombre_usuario: str) -> Usuario | None:
        statement = select(Usuario).where(
            Usuario.nombre_usuario == nombre_usuario
        )
        return self.session.scalar(statement)

    def set_initial_password_hash(
        self,
        usuario_id: int,
        nombre_usuario: str,
        placeholder_hash: str,
        password_hash: str,
    ) -> Usuario | None:
        statement = (
            update(Usuario)
            .where(
                Usuario.id == usuario_id,
                Usuario.nombre_usuario == nombre_usuario,
                Usuario.activo.is_(True),
                Usuario.hash_clave == placeholder_hash,
            )
            .values(hash_clave=password_hash)
        )
        result = self.session.execute(statement)
        if result.rowcount != 1:
            self.session.rollback()
            return None
        self.session.commit()
        return self.session.get(Usuario, usuario_id)
