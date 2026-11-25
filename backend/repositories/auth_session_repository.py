from datetime import datetime

from sqlalchemy import select

from ..models import AuthSession
from .base_repository import BaseRepository


class AuthSessionRepository(BaseRepository[AuthSession]):
    model = AuthSession

    def get_by_token_hash(self, token_hash: str) -> AuthSession | None:
        statement = select(AuthSession).where(
            AuthSession.token_hash == token_hash
        )
        return self.session.scalar(statement)

    def invalidate(self, token_hash: str, invalidated_at: datetime) -> None:
        auth_session = self.get_by_token_hash(token_hash)
        if auth_session is None or auth_session.invalidada_en is not None:
            return
        auth_session.invalidada_en = invalidated_at
        self.session.commit()
