from datetime import datetime

from pydantic import BaseModel, Field


class DetalleRemitoAltaDTO(BaseModel):
    solicitud_id: int = Field(gt=0)


class DetalleRemitoDTO(BaseModel):
    solicitud_id: int
    ejemplar_id: int | None


class CambioEstadoRemitoRespuestaDTO(BaseModel):
    estado: str
    fecha_hora_inicio: datetime
    fecha_hora_fin: datetime | None
    usuario_id: int
    usuario_nombre: str


class RemitoDTO(BaseModel):
    id: int
    numero: str
    origen_id: int
    destino_id: int
    creador_id: int
    estado_actual: str
    tipo: str = "IDA"
    detalles: list[DetalleRemitoDTO]
    cambios_estado: list[CambioEstadoRemitoRespuestaDTO]