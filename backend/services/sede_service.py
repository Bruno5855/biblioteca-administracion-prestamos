from ..dtos.sede_dto import (
    SedeAltaDTO,
    SedeModificacionDTO,
    SedeDTO,
)
from ..models import Sede
from ..repositories.sede_repository import SedeRepository
from .exceptions import ConflictError


class SedeService:
    def __init__(self, repository: SedeRepository) -> None:
        self.repository = repository

    def create(self, datos: SedeAltaDTO) -> SedeDTO:
        sede = Sede(
            nombre=datos.nombre,
            direccion=datos.direccion,
            contacto=datos.contacto,
            horarios=datos.horarios,
            activa=True,
        )

        return self._to_dto(self.repository.create(sede))

    def get_all(self) -> list[SedeDTO]:
        sedes = self.repository.get_all()
        return [self._to_dto(sede) for sede in sedes]

    def get_by_id(self, sede_id: int) -> SedeDTO:
        sede = self._get_site(sede_id)
        return self._to_dto(sede)

    def update(
        self,
        sede_id: int,
        datos: SedeModificacionDTO,
    ) -> SedeDTO:
        sede = self._get_site(sede_id)
        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")

        for attribute, value in cambios.items():
            setattr(sede, attribute, value)

        return self._to_dto(self.repository.update(sede))

    def activate(self, sede_id: int) -> SedeDTO:
        return self._set_active(sede_id, True)

    def deactivate(self, sede_id: int) -> SedeDTO:
        return self._set_active(sede_id, False)

    def _set_active(self, sede_id: int, activa: bool) -> SedeDTO:
        sede = self._get_site(sede_id)

        if sede.activa == activa:
            return self._to_dto(sede)

        if not activa:
            if self.repository.has_pending_operations(sede_id):
                raise ConflictError(
                    "No se puede dar de baja una sede "
                    "con operaciones pendientes"
                )

        sede.activa = activa

        return self._to_dto(self.repository.update(sede))

    def _get_site(self, sede_id: int) -> Sede:
        sede = self.repository.get_by_id(sede_id)

        if sede is None:
            raise LookupError("No existe una sede con ese ID")

        return sede

    @staticmethod
    def _to_dto(sede: Sede) -> SedeDTO:
        return SedeDTO.model_validate(sede)