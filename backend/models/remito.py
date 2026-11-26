from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base
from .cambio_estado_remito import CambioEstadoRemito
from ..patrones.state import obtener_estado

if TYPE_CHECKING:
    from .detalle_remito import DetalleRemito
    from .sede import Sede
    from .usuario import Usuario
    from .solicitud import SolicitudPrestamo
    from ..services.reserva_service import ReservaService
    from ..patrones.state.estado_remito import EstadoRemito


class Remito(Base):
    __tablename__ = "remitos"
    __table_args__ = (
        CheckConstraint(
            "estado_actual IN ('Creado', 'Empaquetado', 'EnTransito', 'Recibido', 'Cancelado')",
            name="ck_remitos_estado_actual",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    numero: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    origen_id: Mapped[int] = mapped_column(ForeignKey("sedes.id"), nullable=False)
    destino_id: Mapped[int] = mapped_column(ForeignKey("sedes.id"), nullable=False)
    creador_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), nullable=False)
    estado_actual: Mapped[str] = mapped_column(
        String(30), default="Creado", nullable=False
    )

    origen: Mapped[Sede] = relationship(
        back_populates="remitos_origen",
        foreign_keys=[origen_id],
    )
    destino: Mapped[Sede] = relationship(
        back_populates="remitos_destino",
        foreign_keys=[destino_id],
    )
    creador: Mapped[Usuario] = relationship(back_populates="remitos_creados")
    detalles: Mapped[list[DetalleRemito]] = relationship(
        back_populates="remito",
        cascade="all, delete-orphan",
    )
    cambios_estado: Mapped[list[CambioEstadoRemito]] = relationship(
        back_populates="remito",
        cascade="all, delete-orphan",
    )

    def __init__(
        self,
        numero: str,
        origen: Sede,
        destino: Sede,
        creador: Usuario,
    ) -> None:
        self.numero = numero
        self.origen = origen
        self.destino = destino
        self.creador = creador
        self.estado_actual = "Creado"
        self.cambios_estado = [
            CambioEstadoRemito(
                estado=self.estado_actual,
                fecha_hora_inicio=datetime.now(),
                usuario=creador,
            )
        ]

    @property
    def estado(self) -> EstadoRemito:
        if self.estado_actual is None:
            self.estado_actual = "Creado"
        return obtener_estado(self.estado_actual)

    @estado.setter
    def estado(self, nuevo_estado: EstadoRemito) -> None:
        self.estado_actual = nuevo_estado.nombre

    def set_estado(self, nuevo_estado: EstadoRemito) -> None:
        self.estado = nuevo_estado

    def agregar_cambio_estado(self, cambio: CambioEstadoRemito) -> None:
        self.cambios_estado.append(cambio)

    def empaquetar(self, usuario: Usuario, ahora: datetime) -> None:
        self.estado.empaquetar(self, usuario, ahora)

    def despachar(self, usuario: Usuario, ahora: datetime) -> None:
        self.estado.despachar(self, usuario, ahora)

    def registrar_recepcion(self, usuario: Usuario, ahora: datetime,
                            reservas: ReservaService | None = None) -> list[tuple[SolicitudPrestamo, str, str]]:
        return self.estado.registrar_recepcion(self, usuario, ahora, reservas)

    def cancelar(self, usuario: Usuario, ahora: datetime,
                 reservas: ReservaService | None = None) -> None:
        self.estado.cancelar(self, usuario, ahora, reservas)
