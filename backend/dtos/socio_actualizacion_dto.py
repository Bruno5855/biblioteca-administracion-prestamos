import re

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SocioActualizacionDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    dni: str | None = Field(default=None, min_length=1, max_length=20)
    nombre: str | None = Field(default=None, min_length=1, max_length=100)
    apellido: str | None = Field(default=None, min_length=1, max_length=100)
    correo: str | None = Field(default=None, min_length=1, max_length=254)
    activo: bool | None = None

    @field_validator("dni", "nombre", "apellido", "correo", "activo", mode="before")
    @classmethod
    def reject_null_values(cls, value: object) -> object:
        if value is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return value

    @field_validator("correo")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        if value is not None and re.fullmatch(
            r"[^@\s]+@[^@\s]+\.[^@\s]+", value
        ) is None:
            raise ValueError("El correo no tiene un formato válido")
        return value
