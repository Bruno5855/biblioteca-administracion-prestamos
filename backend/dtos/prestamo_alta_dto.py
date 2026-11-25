from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from .solicitud_prestamo_dto import SolicitudPrestamoDTO


class PrestamoAltaDTO(BaseModel):
    model_config = ConfigDict(populate_by_name=True, str_strip_whitespace=True)

    tipo: Literal["LOCAL", "INTERBIBLIOTECARIO"]
    socio_id: int = Field(gt=0)
    libro_id: int = Field(gt=0)
    ejemplar_id: int = Field(gt=0)
    origen_id: int = Field(gt=0)
    retiro_id: int = Field(gt=0)
    vence_fecha: date
    creador_id: int = Field(default=1, gt=0)
    reserva_id: int | None = Field(default=None, gt=0)
    generar_remito: bool = Field(default=False, alias="generarRemito")
    numero_remito: str | None = Field(default=None, max_length=80, alias="numeroRemito")


class PrestamoRegistradoDTO(BaseModel):
    id: int
    solicitud_id: int
    socio_id: int
    ejemplar_id: int
    vence_fecha: date


class RemitoCreadoDTO(BaseModel):
    id: int
    numero: str


class EntregaSolicitudAltaDTO(BaseModel):
    responsable_id: int = Field(gt=0)


class PrestamoAltaRespuestaDTO(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    solicitud: SolicitudPrestamoDTO
    prestamo: PrestamoRegistradoDTO
    remito_creado: RemitoCreadoDTO | None = Field(
        default=None,
        alias="remitoCreado",
    )
