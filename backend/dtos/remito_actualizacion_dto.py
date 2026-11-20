from pydantic import BaseModel, field_validator


class RemitoActualizacionDTO(BaseModel):
    numero: str | None = None
    origen_id: int | None = None
    destino_id: int | None = None

    @field_validator("numero", "origen_id", "destino_id", mode="before")
    @classmethod
    def rechazar_nulos(cls, valor: object) -> object:
        if valor is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return valor
