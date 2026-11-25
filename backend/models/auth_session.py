from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id"), nullable=False, index=True
    )
    creada_en: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    vence_en: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    invalidada_en: Mapped[datetime | None] = mapped_column(DateTime)
