from datetime import datetime

from pydantic import BaseModel


class SocioDTO(BaseModel):
    id: int
    dni: str
    nombre: str
    apellido: str
    correo: str
    activo: bool
    fecha_alta: datetime