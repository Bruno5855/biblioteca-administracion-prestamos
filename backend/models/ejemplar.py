from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .libro import Libro
    from .sede import Sede


class Ejemplar(Base):
    __tablename__ = "ejemplares"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    codigo: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    condicion: Mapped[str] = mapped_column(String(100), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    disponible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    libro_id: Mapped[int] = mapped_column(ForeignKey("libros.id"), nullable=False)
    sede_propietaria_id: Mapped[int] = mapped_column(
        ForeignKey("sedes.id"), nullable=False
    )
    sede_actual_id: Mapped[int | None] = mapped_column(
        ForeignKey("sedes.id"), nullable=True
    )

    libro: Mapped[Libro] = relationship(back_populates="ejemplares")
    sede_propietaria: Mapped[Sede] = relationship(
        back_populates="ejemplares_propios",
        foreign_keys=[sede_propietaria_id],
    )
    sede_actual: Mapped[Sede | None] = relationship(
        back_populates="ejemplares_actuales",
        foreign_keys=[sede_actual_id],
    )