from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .remito import Remito
    from .solicitud import SolicitudPrestamo


class DetalleRemito(Base):
    __tablename__ = "detalles_remito"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    remito_id: Mapped[int] = mapped_column(ForeignKey("remitos.id"), nullable=False)
    solicitud_id: Mapped[int] = mapped_column(
        ForeignKey("solicitudes_prestamo.id"), nullable=False
    )

    remito: Mapped[Remito] = relationship(back_populates="detalles")
    solicitud: Mapped[SolicitudPrestamo] = relationship()