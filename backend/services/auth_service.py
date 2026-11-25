from sqlalchemy.orm import Session

from ..dtos.auth_dto import LoginDTO
from ..models import Usuario
from ..repositories.usuario_repository import UsuarioRepository
from ..security import (
    InvalidAccessTokenError,
    create_access_token,
    decode_access_token,
)
from ..services.usuario_service import UsuarioService


class AuthService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.usuario_service = UsuarioService(UsuarioRepository(session))

    def login(self, datos: LoginDTO) -> tuple[str, Usuario]:
        usuario = self.usuario_service.autenticar(
            datos.nombre_usuario, datos.contraseña
        )
        if usuario is None:
            raise PermissionError("Usuario o contraseña incorrectos")
        return create_access_token(usuario.id), usuario

    def get_authenticated_user(self, token: str | None) -> Usuario | None:
        if not token:
            return None
        try:
            user_id = decode_access_token(token)
        except InvalidAccessTokenError:
            return None
        usuario = self.usuario_service.get_by_id(user_id)
        if usuario is None or not usuario.activo:
            return None
        return usuario
