from pydantic import BaseModel


class CambioEstadoRemitoDTO(BaseModel):
    usuario_id: int
