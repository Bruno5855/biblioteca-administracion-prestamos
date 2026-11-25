from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import get_current_operator
from ..database import obtener_session
from ..dtos.auth_dto import LoginDTO, LoginResponseDTO, OperadorDTO
from ..models import Usuario
from ..services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post("/login", response_model=LoginResponseDTO)
def login(
    datos: LoginDTO,
    session: Session = Depends(obtener_session),
) -> LoginResponseDTO:
    try:
        token, usuario = AuthService(session).login(datos)
    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        ) from error

    return LoginResponseDTO(
        access_token=token,
        operador=OperadorDTO(
            id=usuario.id,
            nombre_usuario=usuario.nombre_usuario,
        ),
    )


@router.get("/me", response_model=OperadorDTO)
def me(usuario: Usuario = Depends(get_current_operator)) -> OperadorDTO:
    return OperadorDTO(id=usuario.id, nombre_usuario=usuario.nombre_usuario)
