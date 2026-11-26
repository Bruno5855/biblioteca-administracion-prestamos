from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .remito import Remito
    from .usuario import Usuario


class CambioEstadoRemito(Base):
    __tablename__ = "cambios_estado_remito"
    __table_args__ = (
        CheckConstraint(
            "estado IN ('Creado', 'Empaquetado', 'EnTransito', 'Recibido', 'Cancelado')",
            name="ck_cambios_estado_remito_estado",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    fecha_hora_inicio: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, nullable=False
    )
    fecha_hora_fin: Mapped[datetime | None] = mapped_column(DateTime)
    remito_id: Mapped[int] = mapped_column(ForeignKey("remitos.id"), nullable=False)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), nullable=False)
    estado: Mapped[str] = mapped_column(String(30), nullable=False)

    remito: Mapped[Remito] = relationship(back_populates="cambios_estado")
    usuario: Mapped[Usuario] = relationship(back_populates="cambios_estado_remito")

    def sos_actual(self) -> bool:
        return self.fecha_hora_fin is None

    def set_fecha_hora_fin(self, fecha: datetime) -> None:
        self.fecha_hora_fin = fecha
