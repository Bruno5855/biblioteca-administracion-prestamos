from pydantic import BaseModel, ConfigDict, Field


class RemitoAltaDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    numero: str = Field(min_length=1, max_length=80)
    origen_id: int = Field(gt=0)
    destino_id: int = Field(gt=0)
    creador_id: int = Field(gt=0)
    solicitud_ids: list[int] = Field(default_factory=list)
