from pydantic import BaseModel, ConfigDict, Field, field_validator


class RemitoActualizacionDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    numero: str | None = Field(default=None, min_length=1, max_length=80)
    origen_id: int | None = Field(default=None, gt=0)
    destino_id: int | None = Field(default=None, gt=0)

    @field_validator("numero", "origen_id", "destino_id", mode="before")
    @classmethod
    def reject_null_values(cls, value: object) -> object:
        if value is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return value
