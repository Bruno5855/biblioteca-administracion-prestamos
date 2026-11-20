from pydantic import BaseModel


class RemitoDTO(BaseModel):
    id: int
    numero: str
    origen_id: int
    destino_id: int
    creador_id: int
    estado_actual: str