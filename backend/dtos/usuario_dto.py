from pydantic import BaseModel, Field, field_validator


class UsuarioAltaDTO(BaseModel):
    nombre_usuario: str = Field(min_length=1, max_length=80)
    contraseña: str = Field(min_length=8, max_length=256)

    @field_validator("nombre_usuario")
    @classmethod
    def validar_nombre_usuario(cls, value: str) -> str:
        nombre_usuario = value.strip()
        if not nombre_usuario:
            raise ValueError("El nombre de usuario es obligatorio")
        return nombre_usuario


class UsuarioDTO(BaseModel):
    id: int
    nombre_usuario: str
    activo: bool
