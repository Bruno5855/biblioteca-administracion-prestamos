from pydantic import BaseModel, Field


class LoginDTO(BaseModel):
    nombre_usuario: str = Field(min_length=1, max_length=80)
    contraseña: str = Field(min_length=1, max_length=256)


class AdminSetupDTO(BaseModel):
    contraseña: str = Field(min_length=8, max_length=256)


class OperadorDTO(BaseModel):
    id: int
    nombre_usuario: str
