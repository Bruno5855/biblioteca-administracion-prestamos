from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SolicitudPrestamoAltaDTO(BaseModel):
    model_config = ConfigDict(extra="forbid")

    socio_id: int = Field(gt=0)
    ejemplar_id: int = Field(gt=0)
    retiro_id: int = Field(gt=0)


class SolicitudPrestamoDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tipo: str
    estado: str
    creada: datetime
    inicio_disponibilidad: datetime | None
    socio_id: int
    libro_id: int
    creador_id: int
    ejemplar_id: int | None
    reserva_id: int | None
    origen_id: int
    retiro_id: int
