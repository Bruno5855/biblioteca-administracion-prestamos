from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .prestamo import Prestamo
    from .usuario import Usuario


class Inhabilitacion(Base):
    __tablename__ = "inhabilitaciones"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    prestamo_id: Mapped[int] = mapped_column(
        ForeignKey("prestamos.id"), nullable=False
    )
    fecha_apertura: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    motivo: Mapped[str] = mapped_column(String(500), nullable=False)
    resuelta_en: Mapped[datetime | None] = mapped_column(DateTime)
    resuelta_por_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    motivo_resolucion: Mapped[str | None] = mapped_column(String(500))

    prestamo: Mapped[Prestamo] = relationship()
    resuelta_por: Mapped[Usuario | None] = relationship(
        foreign_keys=[resuelta_por_id]
    )
