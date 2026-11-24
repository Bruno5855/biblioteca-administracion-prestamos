from pydantic import BaseModel, Field


class ReservaRetiroDTO(BaseModel):
    responsable_entrega_id: int = Field(gt=0)
