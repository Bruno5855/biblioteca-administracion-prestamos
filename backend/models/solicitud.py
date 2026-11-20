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
    from .prestamo import Prestamo
    from .reserva import Reserva
    from .sede import Sede
    from .socio import Socio
    from .usuario import Usuario


class SolicitudPrestamo(Base, ISujeto):
    __tablename__ = "solicitudes_prestamo"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    tipo: Mapped[str] = mapped_column(String(40), nullable=False)
    estado: Mapped[str] = mapped_column(String(40), nullable=False)
    creada: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    inicio_disponibilidad: Mapped[datetime | None] = mapped_column(DateTime)
    socio_id: Mapped[int] = mapped_column(ForeignKey("socios.id"), nullable=False)
    libro_id: Mapped[int] = mapped_column(ForeignKey("libros.id"), nullable=False)
    creador_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), nullable=False)
    ejemplar_id: Mapped[int | None] = mapped_column(ForeignKey("ejemplares.id"))
    reserva_id: Mapped[int | None] = mapped_column(ForeignKey("reservas.id"))
    origen_id: Mapped[int] = mapped_column(ForeignKey("sedes.id"), nullable=False)
    retiro_id: Mapped[int] = mapped_column(ForeignKey("sedes.id"), nullable=False)

    socio: Mapped[Socio] = relationship(back_populates="solicitudes")
    libro: Mapped[Libro] = relationship(back_populates="solicitudes")
    creador: Mapped[Usuario] = relationship(back_populates="solicitudes_creadas")
    ejemplar: Mapped[Ejemplar | None] = relationship()
    reserva: Mapped[Reserva | None] = relationship()
    origen: Mapped[Sede] = relationship(
        back_populates="solicitudes_origen",
        foreign_keys=[origen_id],
    )
    retiro: Mapped[Sede] = relationship(
        back_populates="solicitudes_retiro",
        foreign_keys=[retiro_id],
    )
    prestamo: Mapped[Prestamo | None] = relationship(back_populates="solicitud")