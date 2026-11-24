from pydantic import BaseModel, Field


class CambioEstadoRemitoDTO(BaseModel):
    usuario_id: int = Field(gt=0)
