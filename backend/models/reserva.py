from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base
from ..patrones.observer.isujeto import ISujeto

if TYPE_CHECKING:
    from .ejemplar import Ejemplar
    from .libro import Libro
    from .sede import Sede
    from .socio import Socio
    from .usuario import Usuario


class Reserva(Base, ISujeto):
    __tablename__ = "reservas"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    estado: Mapped[str] = mapped_column(String(40), nullable=False)
    creado: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    inicio_disponibilidad: Mapped[datetime | None] = mapped_column(DateTime)
    fecha_limite_retiro: Mapped[datetime | None] = mapped_column(DateTime)
    socio_id: Mapped[int] = mapped_column(ForeignKey("socios.id"), nullable=False)
    libro_id: Mapped[int] = mapped_column(ForeignKey("libros.id"), nullable=False)
    creador_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), nullable=False)
    sede_retiro_id: Mapped[int] = mapped_column(ForeignKey("sedes.id"), nullable=False)
    ejemplar_id: Mapped[int | None] = mapped_column(ForeignKey("ejemplares.id"))

    socio: Mapped[Socio] = relationship(back_populates="reservas")
    libro: Mapped[Libro] = relationship(back_populates="reservas")
    creador: Mapped[Usuario] = relationship(back_populates="reservas_creadas")
    sede_retiro: Mapped[Sede] = relationship(back_populates="reservas_retiro")
    ejemplar: Mapped[Ejemplar | None] = relationship()