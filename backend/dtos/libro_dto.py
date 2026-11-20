from pydantic import BaseModel, ConfigDict, Field


class LibroCreateDTO(BaseModel):
    isbn: str = Field(min_length=1, max_length=20)
    titulo: str = Field(min_length=1, max_length=255)
    autor: str = Field(min_length=1, max_length=255)
    editorial: str = Field(min_length=1, max_length=150)
    edicion: str = Field(min_length=1, max_length=100)


class LibroUpdateDTO(BaseModel):
    isbn: str | None = Field(default=None, min_length=1, max_length=20)
    titulo: str | None = Field(default=None, min_length=1, max_length=255)
    autor: str | None = Field(default=None, min_length=1, max_length=255)
    editorial: str | None = Field(default=None, min_length=1, max_length=150)
    edicion: str | None = Field(default=None, min_length=1, max_length=100)


class LibroResponseDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    isbn: str
    titulo: str
    autor: str
    editorial: str
    edicion: str
    activo: bool
