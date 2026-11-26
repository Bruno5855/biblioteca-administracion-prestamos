from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..dtos.usuario_dto import UsuarioAltaDTO, UsuarioDTO
from ..repositories.usuario_repository import UsuarioRepository
from ..services.usuario_service import UsuarioService

router = APIRouter(prefix="/api/usuarios", tags=["Usuarios"])


@router.post("", response_model=UsuarioDTO, status_code=status.HTTP_201_CREATED)
def create(
    datos: UsuarioAltaDTO,
    session: Session = Depends(obtener_session),
) -> UsuarioDTO:
    usuario = UsuarioService(UsuarioRepository(session)).crear_usuario(datos)
    return UsuarioDTO(
        id=usuario.id,
        nombre_usuario=usuario.nombre_usuario,
        activo=usuario.activo,
    )
