from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from .database import obtener_session
from .models import Usuario
from .services.auth_service import AuthService

SESSION_COOKIE_NAME = "tpdao_session"


def get_current_operator(
    request: Request,
    session: Session = Depends(obtener_session),
) -> Usuario:
    auth_service = AuthService(session)
    usuario = auth_service.get_authenticated_user(
        request.cookies.get(SESSION_COOKIE_NAME)
    )
    if usuario is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión ausente, vencida o inválida",
        )
    return usuario
