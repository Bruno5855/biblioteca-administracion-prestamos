from ..dtos.socio_actualizacion_dto import SocioActualizacionDTO
from ..dtos.socio_alta_dto import SocioAltaDTO
from ..dtos.socio_dto import SocioDTO
from ..models import Socio
from ..repositories.socio_repository import SocioRepository
from .exceptions import ConflictError


class SocioService:
    def __init__(self, repository: SocioRepository) -> None:
        self.repository = repository

    def create(self, datos: SocioAltaDTO) -> SocioDTO:
        if self.repository.get_by_dni(datos.dni) is not None:
            raise ConflictError("Ya existe un socio con ese DNI")

        socio = Socio(
            dni=datos.dni,
            nombre=datos.nombre,
            apellido=datos.apellido,
            correo=datos.correo,
        )
        return self._to_dto(self.repository.create(socio))

    def get_all(self) -> list[SocioDTO]:
        return [self._to_dto(socio) for socio in self.repository.get_all()]

    def get_by_id(self, socio_id: int) -> SocioDTO | None:
        socio = self.repository.get_by_id(socio_id)
        if socio is None:
            raise LookupError("Socio no encontrado")
        return self._to_dto(socio)

    def update(
        self,
        socio_id: int,
        datos: SocioActualizacionDTO,
    ) -> SocioDTO:
        socio = self.repository.get_by_id(socio_id)
        if socio is None:
            raise LookupError("Socio no encontrado")

        cambios = datos.model_dump(exclude_unset=True)
        if not cambios:
            raise ValueError("Debe enviar al menos un campo para actualizar")
        dni = cambios.get("dni", socio.dni)
        otro_socio = self.repository.get_by_dni(dni)
        if otro_socio is not None and otro_socio.id != socio_id:
            raise ConflictError("Ya existe un socio con ese DNI")

        for attribute, value in cambios.items():
            setattr(socio, attribute, value)

        return self._to_dto(self.repository.update(socio))

    def delete(self, socio_id: int) -> bool:
        if not self.repository.delete(socio_id):
            raise LookupError("Socio no encontrado")
        return True

    def activate(self, socio_id: int) -> SocioDTO:
        return self._set_active(socio_id, True)

    def deactivate(self, socio_id: int) -> SocioDTO:
        return self._set_active(socio_id, False)

    def _set_active(self, socio_id: int, active: bool) -> SocioDTO:
        socio = self.repository.get_by_id(socio_id)
        if socio is None:
            raise LookupError("Socio no encontrado")

        if socio.activo != active:
            socio.activo = active
            socio = self.repository.update(socio)

        return self._to_dto(socio)

    @staticmethod
    def _to_dto(socio: Socio) -> SocioDTO:
        return SocioDTO(
            id=socio.id,
            dni=socio.dni,
            nombre=socio.nombre,
            apellido=socio.apellido,
            correo=socio.correo,
            activo=socio.activo,
            fecha_alta=socio.fecha_alta,
        )
