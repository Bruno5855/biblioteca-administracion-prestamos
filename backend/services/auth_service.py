from datetime import datetime, timedelta, timezone
import hashlib
import secrets

from sqlalchemy.orm import Session

from ..dtos.auth_dto import LoginDTO
from ..models import AuthSession, Usuario
from ..repositories.auth_session_repository import AuthSessionRepository
from ..repositories.usuario_repository import UsuarioRepository
from ..services.usuario_service import UsuarioService
from .exceptions import ConflictError

SESSION_DURATION = timedelta(hours=8)
INITIAL_ADMIN_ID = 1
INITIAL_ADMIN_USERNAME = "admin_demo"
INITIAL_ADMIN_PLACEHOLDER_HASH = "hash_de_prueba_admin"


class AuthService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.usuario_service = UsuarioService(UsuarioRepository(session))
        self.auth_session_repository = AuthSessionRepository(session)

    def login(self, datos: LoginDTO) -> tuple[str, Usuario, datetime]:
        usuario = self.usuario_service.autenticar(
            datos.nombre_usuario, datos.contraseña
        )
        if usuario is None:
            raise PermissionError("Usuario o contraseña incorrectos")

        return self._create_session(usuario)

    def admin_setup_required(self) -> bool:
        return self.usuario_service.necesita_configuracion_inicial(
            INITIAL_ADMIN_ID,
            INITIAL_ADMIN_USERNAME,
            INITIAL_ADMIN_PLACEHOLDER_HASH,
        )

    def setup_admin(self, contraseña: str) -> tuple[str, Usuario, datetime]:
        usuario = self.usuario_service.configurar_clave_inicial(
            INITIAL_ADMIN_ID,
            INITIAL_ADMIN_USERNAME,
            INITIAL_ADMIN_PLACEHOLDER_HASH,
            contraseña,
        )
        if usuario is None:
            raise ConflictError(
                "La configuración inicial ya fue completada o no está disponible"
            )
        return self._create_session(usuario)

    def _create_session(self, usuario: Usuario) -> tuple[str, Usuario, datetime]:
        token = secrets.token_urlsafe(32)
        ahora = datetime.now(timezone.utc).replace(tzinfo=None)
        vence_en = ahora + SESSION_DURATION
        self.auth_session_repository.create(
            AuthSession(
                token_hash=self.hash_token(token),
                usuario_id=usuario.id,
                creada_en=ahora,
                vence_en=vence_en,
            )
        )
        return token, usuario, vence_en

    def get_authenticated_user(self, token: str | None) -> Usuario | None:
        if not token:
            return None
        auth_session = self.auth_session_repository.get_by_token_hash(
            self.hash_token(token)
        )
        ahora = datetime.now(timezone.utc).replace(tzinfo=None)
        if (
            auth_session is None
            or auth_session.invalidada_en is not None
            or auth_session.vence_en <= ahora
        ):
            return None
        usuario = self.usuario_service.get_by_id(auth_session.usuario_id)
        if usuario is None or not usuario.activo:
            return None
        return usuario

    def logout(self, token: str | None) -> None:
        if token:
            self.auth_session_repository.invalidate(
                self.hash_token(token),
                datetime.now(timezone.utc).replace(tzinfo=None),
            )

    @staticmethod
    def hash_token(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()
