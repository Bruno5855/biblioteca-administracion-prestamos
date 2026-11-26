from sqlalchemy.exc import IntegrityError

from ..dtos.usuario_dto import UsuarioAltaDTO
from ..security import password_hasher
from ..models import Usuario
from ..repositories.usuario_repository import UsuarioRepository
from .base_service import BaseService
from .exceptions import ConflictError


class UsuarioService(BaseService[Usuario]):
    def __init__(self, repository: UsuarioRepository) -> None:
        super().__init__(repository)
        self.usuario_repository = repository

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

    def crear_usuario(self, datos: UsuarioAltaDTO) -> Usuario:
        nombre_usuario = datos.nombre_usuario
        if self.usuario_repository.get_by_nombre_usuario(nombre_usuario) is not None:
            raise ConflictError("Ya existe un usuario con ese nombre")

        usuario = Usuario(
            nombre_usuario=nombre_usuario,
            hash_clave=password_hasher.hash(datos.contraseña),
            activo=True,
        )
        try:
            return self.usuario_repository.create(usuario)
        except IntegrityError as error:
            self.usuario_repository.session.rollback()
            if (
                self.usuario_repository.get_by_nombre_usuario(nombre_usuario)
                is not None
            ):
                raise ConflictError(
                    "Ya existe un usuario con ese nombre"
                ) from error
            raise
