import re

from ..dtos.socio_actualizacion_dto import SocioActualizacionDTO
from ..dtos.socio_alta_dto import SocioAltaDTO
from ..dtos.socio_dto import SocioDTO
from ..models import Socio
from ..repositories.socio_repository import SocioRepository


class SocioService:
    def __init__(self, repository: SocioRepository) -> None:
        self.repository = repository

    def create(self, datos: SocioAltaDTO) -> SocioDTO:
        dni, nombre, apellido, correo = self._validar_datos(
            datos.dni,
            datos.nombre,
            datos.apellido,
            datos.correo,
        )

        if self.repository.get_by_dni(dni) is not None:
            raise ValueError("Ya existe un socio con ese DNI")

        socio = Socio(
            dni=dni,
            nombre=nombre,
            apellido=apellido,
            correo=correo,
        )
        return self._to_dto(self.repository.create(socio))

    def get_all(self) -> list[SocioDTO]:
        return [self._to_dto(socio) for socio in self.repository.get_all()]

    def get_by_id(self, socio_id: int) -> SocioDTO | None:
        socio = self.repository.get_by_id(socio_id)
        return self._to_dto(socio) if socio is not None else None

    def update(
        self,
        socio_id: int,
        datos: SocioActualizacionDTO,
    ) -> SocioDTO | None:
        socio = self.repository.get_by_id(socio_id)
        if socio is None:
            return None

        dni = datos.dni if datos.dni is not None else socio.dni
        nombre = datos.nombre if datos.nombre is not None else socio.nombre
        apellido = datos.apellido if datos.apellido is not None else socio.apellido
        correo = datos.correo if datos.correo is not None else socio.correo
        dni, nombre, apellido, correo = self._validar_datos(
            dni,
            nombre,
            apellido,
            correo,
        )

        otro_socio = self.repository.get_by_dni(dni)
        if otro_socio is not None and otro_socio.id != socio_id:
            raise ValueError("Ya existe un socio con ese DNI")

        socio.dni = dni
        socio.nombre = nombre
        socio.apellido = apellido
        socio.correo = correo
        if datos.activo is not None:
            socio.activo = datos.activo

        return self._to_dto(self.repository.update(socio))

    def delete(self, socio_id: int) -> bool:
        return self.repository.delete(socio_id)

    def activate(self, socio_id: int) -> SocioDTO | None:
        return self._set_active(socio_id, True)

    def deactivate(self, socio_id: int) -> SocioDTO | None:
        return self._set_active(socio_id, False)

    def _set_active(self, socio_id: int, active: bool) -> SocioDTO | None:
        socio = self.repository.get_by_id(socio_id)
        if socio is None:
            return None

        if socio.activo != active:
            socio.activo = active
            socio = self.repository.update(socio)

        return self._to_dto(socio)

    @staticmethod
    def _validar_datos(
        dni: str,
        nombre: str,
        apellido: str,
        correo: str,
    ) -> tuple[str, str, str, str]:
        dni = dni.strip()
        nombre = nombre.strip()
        apellido = apellido.strip()
        correo = correo.strip()

        if not dni:
            raise ValueError("El DNI es obligatorio")
        if len(dni) > 20:
            raise ValueError("El DNI no puede superar los 20 caracteres")
        if not nombre:
            raise ValueError("El nombre es obligatorio")
        if len(nombre) > 100:
            raise ValueError("El nombre no puede superar los 100 caracteres")
        if not apellido:
            raise ValueError("El apellido es obligatorio")
        if len(apellido) > 100:
            raise ValueError("El apellido no puede superar los 100 caracteres")
        if not correo:
            raise ValueError("El correo es obligatorio")
        if len(correo) > 254:
            raise ValueError("El correo no puede superar los 254 caracteres")
        if re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", correo) is None:
            raise ValueError("El correo no tiene un formato válido")

        return dni, nombre, apellido, correo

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
