from ..dtos.sede_dto import (
    SedeAltaDTO,
    SedeModificacionDTO,
    SedeDTO,
)
from ..models import Sede
from ..repositories.sede_repository import SedeRepository


class SedeService:
    def __init__(self, repository: SedeRepository) -> None:
        self.repository = repository

    def create(self, datos: SedeAltaDTO) -> SedeDTO:
        nombre, direccion, contacto, horarios = self._validar_datos(
            datos.nombre,
            datos.direccion,
            datos.contacto,
            datos.horarios,
        )

        sede = Sede(
            nombre=nombre,
            direccion=direccion,
            contacto=contacto,
            horarios=horarios,
            activa=True,
        )

        return self._to_dto(self.repository.create(sede))

    def get_all(self) -> list[SedeDTO]:
        sedes = self.repository.get_all()
        return [self._to_dto(sede) for sede in sedes]

    def get_by_id(self, sede_id: int) -> SedeDTO:
        sede = self._obtener_sede(sede_id)
        return self._to_dto(sede)

    def update(
        self,
        sede_id: int,
        datos: SedeModificacionDTO,
    ) -> SedeDTO:
        sede = self._obtener_sede(sede_id)

        nombre, direccion, contacto, horarios = self._validar_datos(
            datos.nombre,
            datos.direccion,
            datos.contacto,
            datos.horarios,
        )

        sede.nombre = nombre
        sede.direccion = direccion
        sede.contacto = contacto
        sede.horarios = horarios

        return self._to_dto(self.repository.update(sede))

    def change_state(
        self,
        sede_id: int,
        activa: bool,
    ) -> SedeDTO:
        sede = self._obtener_sede(sede_id)

        if sede.activa == activa:
            return self._to_dto(sede)

        if not activa:
            if self.repository.tiene_operaciones_pendientes(sede_id):
                raise ValueError(
                    "No se puede dar de baja una sede "
                    "con operaciones pendientes"
                )

        sede.activa = activa

        return self._to_dto(self.repository.update(sede))

    def _obtener_sede(self, sede_id: int) -> Sede:
        sede = self.repository.get_by_id(sede_id)

        if sede is None:
            raise LookupError("No existe una sede con ese ID")

        return sede

    @staticmethod
    def _validar_datos(
        nombre: str,
        direccion: str,
        contacto: str,
        horarios: str,
    ) -> tuple[str, str, str, str]:
        campos = {
            "nombre": nombre.strip(),
            "dirección": direccion.strip(),
            "contacto": contacto.strip(),
            "horarios": horarios.strip(),
        }

        for campo, valor in campos.items():
            if not valor:
                raise ValueError(
                    f"El campo {campo} es obligatorio"
                )

        return (
            campos["nombre"],
            campos["dirección"],
            campos["contacto"],
            campos["horarios"],
        )

    @staticmethod
    def _to_dto(sede: Sede) -> SedeDTO:
        return SedeDTO.model_validate(sede)