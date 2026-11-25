from pydantic import BaseModel, ConfigDict, Field


class ReservaAltaDTO(BaseModel):
    model_config = ConfigDict(extra="forbid")

    socio_id: int = Field(gt=0)
    libro_id: int = Field(gt=0)
    sede_retiro_id: int = Field(gt=0)