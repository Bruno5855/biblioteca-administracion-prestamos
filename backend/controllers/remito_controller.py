from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import obtener_session
from ..repositories.remito_repository import RemitoRepository
from ..services.remito_service import RemitoService

router = APIRouter(prefix="/api/remitos", tags=["Remitos"])


@router.get("/")
def buscar_todos(
    session: Session = Depends(obtener_session),
) -> list[dict[str, int | str]]:
    repository = RemitoRepository(session)
    service = RemitoService(repository)

    remitos = service.get_all()

    return [
        {"id": remito.id, "numero": remito.numero}
        for remito in remitos
    ]