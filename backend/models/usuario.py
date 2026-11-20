from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .cambio_estado_remito import CambioEstadoRemito
    from .prestamo import Prestamo
    from .remito import Remito
    from .reserva import Reserva
    from .solicitud import SolicitudPrestamo


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre_usuario: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    hash_clave: Mapped[str] = mapped_column(String(255), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    reservas_creadas: Mapped[list[Reserva]] = relationship(back_populates="creador")
    solicitudes_creadas: Mapped[list[SolicitudPrestamo]] = relationship(
        back_populates="creador"
    )
    remitos_creados: Mapped[list[Remito]] = relationship(back_populates="creador")
    prestamos_entregados: Mapped[list[Prestamo]] = relationship(
        back_populates="responsable_entrega",
        foreign_keys="Prestamo.responsable_entrega_id",
    )
    prestamos_recibidos: Mapped[list[Prestamo]] = relationship(
        back_populates="responsable_devolucion",
        foreign_keys="Prestamo.responsable_devolucion_id",
    )
    cambios_estado_remito: Mapped[list[CambioEstadoRemito]] = relationship(
        back_populates="usuario"
    )