from pydantic import BaseModel, field_validator


class SocioActualizacionDTO(BaseModel):
    dni: str | None = None
    nombre: str | None = None
    apellido: str | None = None
    correo: str | None = None
    activo: bool | None = None

    @field_validator("dni", "nombre", "apellido", "correo", "activo", mode="before")
    @classmethod
    def rechazar_nulos(cls, valor: object) -> object:
        if valor is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return valor
