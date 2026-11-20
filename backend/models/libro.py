from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .ejemplar import Ejemplar
    from .reserva import Reserva
    from .solicitud import SolicitudPrestamo


class Libro(Base):
    __tablename__ = "libros"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    isbn: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    titulo: Mapped[str] = mapped_column(String(255), nullable=False)
    autor: Mapped[str] = mapped_column(String(255), nullable=False)
    editorial: Mapped[str] = mapped_column(String(150), nullable=False)
    edicion: Mapped[str] = mapped_column(String(100), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    ejemplares: Mapped[list[Ejemplar]] = relationship(back_populates="libro")
    reservas: Mapped[list[Reserva]] = relationship(back_populates="libro")
    solicitudes: Mapped[list[SolicitudPrestamo]] = relationship(back_populates="libro")