from pydantic import BaseModel, Field


class ReservaAltaDTO(BaseModel):
    socio_id: int = Field(gt=0)
    libro_id: int = Field(gt=0)
    creador_id: int = Field(gt=0)
    sede_retiro_id: int = Field(gt=0)