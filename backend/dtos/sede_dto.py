from pydantic import BaseModel, ConfigDict, Field


class SedeAltaDTO(BaseModel):
    nombre: str = Field(min_length=1, max_length=150)
    direccion: str = Field(min_length=1, max_length=255)
    contacto: str = Field(min_length=1, max_length=255)
    horarios: str = Field(min_length=1, max_length=255)


class SedeModificacionDTO(SedeAltaDTO):
    pass


class SedeEstadoDTO(BaseModel):
    activa: bool


class SedeDTO(SedeAltaDTO):
    model_config = ConfigDict(from_attributes=True)

    id: int
    activa: bool