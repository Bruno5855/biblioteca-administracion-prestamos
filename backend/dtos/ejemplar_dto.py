from pydantic import BaseModel, ConfigDict, Field


class EjemplarCreateDTO(BaseModel):
    codigo: str = Field(min_length=1, max_length=80)
    condicion: str = Field(min_length=1, max_length=100)
    libro_id: int = Field(gt=0)
    sede_propietaria_id: int = Field(gt=0)
    sede_actual_id: int | None = Field(default=None, gt=0)


class EjemplarUpdateDTO(BaseModel):
    codigo: str | None = Field(default=None, min_length=1, max_length=80)
    condicion: str | None = Field(default=None, min_length=1, max_length=100)
    libro_id: int | None = Field(default=None, gt=0)
    sede_propietaria_id: int | None = Field(default=None, gt=0)
    sede_actual_id: int | None = Field(default=None, gt=0)


class EjemplarResponseDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    codigo: str
    condicion: str
    activo: bool
    disponible: bool
    libro_id: int
    sede_propietaria_id: int
    sede_actual_id: int | None
