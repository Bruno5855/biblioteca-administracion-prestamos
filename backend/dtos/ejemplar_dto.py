from pydantic import BaseModel, ConfigDict, Field, field_validator


class EjemplarCreateDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    codigo: str = Field(min_length=1, max_length=80)
    condicion: str = Field(min_length=1, max_length=100)
    libro_id: int = Field(gt=0)
    sede_propietaria_id: int = Field(gt=0)
    sede_actual_id: int | None = Field(default=None, gt=0)


class EjemplarUpdateDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    codigo: str | None = Field(default=None, min_length=1, max_length=80)
    condicion: str | None = Field(default=None, min_length=1, max_length=100)
    libro_id: int | None = Field(default=None, gt=0)
    sede_propietaria_id: int | None = Field(default=None, gt=0)
    sede_actual_id: int | None = Field(default=None, gt=0)

    @field_validator(
        "codigo", "condicion", "libro_id", "sede_propietaria_id", mode="before"
    )
    @classmethod
    def reject_null_values(cls, value: object) -> object:
        if value is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return value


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
