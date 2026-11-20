from pydantic import BaseModel, ConfigDict, Field, field_validator


class LibroCreateDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    isbn: str = Field(min_length=1, max_length=20)
    titulo: str = Field(min_length=1, max_length=255)
    autor: str = Field(min_length=1, max_length=255)
    editorial: str = Field(min_length=1, max_length=150)
    edicion: str = Field(min_length=1, max_length=100)


class LibroUpdateDTO(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    isbn: str | None = Field(default=None, min_length=1, max_length=20)
    titulo: str | None = Field(default=None, min_length=1, max_length=255)
    autor: str | None = Field(default=None, min_length=1, max_length=255)
    editorial: str | None = Field(default=None, min_length=1, max_length=150)
    edicion: str | None = Field(default=None, min_length=1, max_length=100)

    @field_validator("isbn", "titulo", "autor", "editorial", "edicion", mode="before")
    @classmethod
    def reject_null_values(cls, value: object) -> object:
        if value is None:
            raise ValueError("Los campos enviados no pueden ser nulos")
        return value


class LibroResponseDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    isbn: str
    titulo: str
    autor: str
    editorial: str
    edicion: str
    activo: bool
