import re

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SocioAltaDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    dni: str = Field(min_length=1, max_length=20)
    nombre: str = Field(min_length=1, max_length=100)
    apellido: str = Field(min_length=1, max_length=100)
    correo: str = Field(min_length=1, max_length=254)

    @field_validator("dni")
    @classmethod
    def validate_dni(cls, value: str) -> str:
        if re.fullmatch(r"[0-9]+", value) is None:
            raise ValueError("El DNI debe contener solo números")
        return value

    @field_validator("correo")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value) is None:
            raise ValueError("El correo no tiene un formato válido")
        return value
