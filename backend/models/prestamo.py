from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .solicitud import SolicitudPrestamo
    from .usuario import Usuario


class Prestamo(Base):
    __tablename__ = "prestamos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    vence_fecha: Mapped[date] = mapped_column(Date, nullable=False)
    fecha_devolucion: Mapped[datetime | None] = mapped_column(DateTime)
    condicion_devolucion: Mapped[str | None] = mapped_column(String(100))
    observacion_devolucion: Mapped[str | None] = mapped_column(String(500))
    solicitud_id: Mapped[int] = mapped_column(
        ForeignKey("solicitudes_prestamo.id"), unique=True, nullable=False
    )
    responsable_entrega_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id"), nullable=False
    )
    responsable_devolucion_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id")
    )

    solicitud: Mapped[SolicitudPrestamo] = relationship(back_populates="prestamo")
    responsable_entrega: Mapped[Usuario] = relationship(
        back_populates="prestamos_entregados",
        foreign_keys=[responsable_entrega_id],
    )
    responsable_devolucion: Mapped[Usuario | None] = relationship(
        back_populates="prestamos_recibidos",
        foreign_keys=[responsable_devolucion_id],
    )

    def esta_vencido(self, fecha: date) -> bool:
        return self.fecha_devolucion is None and self.vence_fecha < fecha