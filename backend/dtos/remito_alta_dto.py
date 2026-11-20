from pydantic import BaseModel


class RemitoAltaDTO(BaseModel):
    numero: str
    origen_id: int
    destino_id: int
    creador_id: int
