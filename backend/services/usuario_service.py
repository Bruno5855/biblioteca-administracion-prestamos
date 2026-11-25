from ..security import password_hasher
from ..models import Usuario
from ..repositories.usuario_repository import UsuarioRepository
from .base_service import BaseService


class UsuarioService(BaseService[Usuario]):
    def __init__(self, repository: UsuarioRepository) -> None:
        super().__init__(repository)
        self.usuario_repository = repository

    def necesita_configuracion_inicial(
        self,
        usuario_id: int,
        nombre_usuario: str,
        placeholder_hash: str,
    ) -> bool:
        usuario = self.usuario_repository.get_by_id(usuario_id)
        return (
            usuario is not None
            and usuario.activo
            and usuario.nombre_usuario == nombre_usuario
            and usuario.hash_clave == placeholder_hash
        )

    def configurar_clave_inicial(
        self,
        usuario_id: int,
        nombre_usuario: str,
        placeholder_hash: str,
        contraseña: str,
    ) -> Usuario | None:
        return self.usuario_repository.set_initial_password_hash(
            usuario_id,
            nombre_usuario,
            placeholder_hash,
            password_hasher.hash(contraseña),
        )

    def autenticar(self, nombre_usuario: str, contraseña: str) -> Usuario | None:
        usuario = self.usuario_repository.get_by_nombre_usuario(nombre_usuario)
        if usuario is None or not usuario.activo:
            return None
        try:
            contraseña_valida = password_hasher.verify(
                contraseña, usuario.hash_clave
            )
        except (ValueError, TypeError):
            contraseña_valida = False
        return usuario if contraseña_valida else None
