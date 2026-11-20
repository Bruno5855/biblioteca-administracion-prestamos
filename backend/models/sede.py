from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .ejemplar import Ejemplar
    from .remito import Remito
    from .reserva import Reserva
    from .solicitud import SolicitudPrestamo


class Sede(Base):
    __tablename__ = "sedes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(150), nullable=False)
    direccion: Mapped[str] = mapped_column(String(255), nullable=False)
    contacto: Mapped[str] = mapped_column(String(255), nullable=False)
    horarios: Mapped[str] = mapped_column(String(255), nullable=False)
    activa: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    ejemplares_propios: Mapped[list[Ejemplar]] = relationship(
        back_populates="sede_propietaria",
        foreign_keys="Ejemplar.sede_propietaria_id",
    )
    ejemplares_actuales: Mapped[list[Ejemplar]] = relationship(
        back_populates="sede_actual",
        foreign_keys="Ejemplar.sede_actual_id",
    )
    reservas_retiro: Mapped[list[Reserva]] = relationship(
        back_populates="sede_retiro"
    )
    solicitudes_origen: Mapped[list[SolicitudPrestamo]] = relationship(
        back_populates="origen",
        foreign_keys="SolicitudPrestamo.origen_id",
    )
    solicitudes_retiro: Mapped[list[SolicitudPrestamo]] = relationship(
        back_populates="retiro",
        foreign_keys="SolicitudPrestamo.retiro_id",
    )
    remitos_origen: Mapped[list[Remito]] = relationship(
        back_populates="origen",
        foreign_keys="Remito.origen_id",
    )
    remitos_destino: Mapped[list[Remito]] = relationship(
        back_populates="destino",
        foreign_keys="Remito.destino_id",
    )