from pydantic import BaseModel


class SocioAltaDTO(BaseModel):
    dni: str
    nombre: str
    apellido: str
    correo: str
