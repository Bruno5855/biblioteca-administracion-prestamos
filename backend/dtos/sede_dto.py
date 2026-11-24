from pydantic import BaseModel, ConfigDict, Field, field_validator


class SedeAltaDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nombre: str = Field(min_length=1, max_length=150)
    direccion: str = Field(min_length=1, max_length=255)
    contacto: str = Field(min_length=1, max_length=255)
    horarios: str = Field(min_length=1, max_length=255)


class SedeModificacionDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nombre: str | None = Field(default=None, min_length=1, max_length=150)
    direccion: str | None = Field(default=None, min_length=1, max_length=255)
    contacto: str | None = Field(default=None, min_length=1, max_length=255)
    horarios: str | None = Field(default=None, min_length=1, max_length=255)

    @field_validator("nombre", "direccion", "contacto", "horarios", mode="before")
    @classmethod
    def reject_null_values(cls, value: object) -> object:
        if value is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return value


class SedeDTO(SedeAltaDTO):
    model_config = ConfigDict(from_attributes=True)

    id: int
    activa: bool