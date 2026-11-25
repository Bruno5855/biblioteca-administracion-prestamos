import os
from datetime import datetime, timezone
from ipaddress import ip_address

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from ..auth import SESSION_COOKIE_NAME, get_current_operator
from ..database import obtener_session
from ..dtos.auth_dto import AdminSetupDTO, LoginDTO, OperadorDTO
from ..models import Usuario
from ..services.auth_service import AuthService, SESSION_DURATION

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])
COOKIE_SECURE = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"


def _set_session_cookie(
    response: Response,
    token: str,
    vence_en: datetime,
) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/api",
        max_age=int(SESSION_DURATION.total_seconds()),
        expires=vence_en.replace(tzinfo=timezone.utc),
    )


def _is_local_request(request: Request) -> bool:
    if request.client is None:
        return False
    try:
        return ip_address(request.client.host).is_loopback
    except ValueError:
        return False


@router.get("/setup-status")
def setup_status(
    request: Request,
    session: Session = Depends(obtener_session),
) -> dict[str, bool]:
    is_required = _is_local_request(request) and AuthService(
        session
    ).admin_setup_required()
    return {"configuracion_requerida": is_required}


@router.post("/setup", response_model=OperadorDTO)
def setup_admin(
    datos: AdminSetupDTO,
    request: Request,
    response: Response,
    session: Session = Depends(obtener_session),
) -> OperadorDTO:
    if not _is_local_request(request):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La configuración inicial solo está disponible localmente",
        )
    token, usuario, vence_en = AuthService(session).setup_admin(datos.contraseña)
    _set_session_cookie(response, token, vence_en)
    return OperadorDTO(id=usuario.id, nombre_usuario=usuario.nombre_usuario)


@router.post("/login", response_model=OperadorDTO)
def login(
    datos: LoginDTO,
    response: Response,
    session: Session = Depends(obtener_session),
) -> OperadorDTO:
    try:
        token, usuario, vence_en = AuthService(session).login(datos)
    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos",
        ) from error

    _set_session_cookie(response, token, vence_en)
    return OperadorDTO(id=usuario.id, nombre_usuario=usuario.nombre_usuario)


@router.get("/me", response_model=OperadorDTO)
def me(usuario: Usuario = Depends(get_current_operator)) -> OperadorDTO:
    return OperadorDTO(id=usuario.id, nombre_usuario=usuario.nombre_usuario)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    response: Response,
    session: Session = Depends(obtener_session),
) -> None:
    AuthService(session).logout(request.cookies.get(SESSION_COOKIE_NAME))
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/api",
    )
