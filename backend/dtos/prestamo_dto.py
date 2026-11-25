from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class DevolucionAltaDTO(BaseModel):
    model_config = ConfigDict(extra="forbid")

    prestamo_id: int | None = Field(default=None, gt=0)
    sede_recepcion_id: int = Field(gt=0)
    condicion: str = Field(min_length=1, max_length=100)
    observacion: str = Field(default="", max_length=500)


class DevolucionDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    prestamo_id: int
    socio_id: int
    ejemplar_id: int
    sede_recepcion_id: int
    fecha_devolucion: datetime
    condicion: str
    observacion: str
    responsable_devolucion_id: int
    remito_retorno_id: int | None = None
    inhabilitacion_id: int | None = None
