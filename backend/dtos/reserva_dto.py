from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ReservaDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    estado: str
    creado: datetime
    inicio_disponibilidad: datetime | None
    fecha_limite_retiro: datetime | None
    socio_id: int
    libro_id: int
    creador_id: int
    sede_retiro_id: int
    ejemplar_id: int | None