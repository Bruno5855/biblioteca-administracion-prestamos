from .cancelado import Cancelado
from .creado import Creado
from .empaquetado import Empaquetado
from .en_transito import EnTransito
from .estado_remito import EstadoRemito
from .recibido import Recibido

_ESTADOS = {
    estado().nombre: estado
    for estado in (Creado, Empaquetado, EnTransito, Recibido, Cancelado)
}


def obtener_estado(nombre: str) -> EstadoRemito:
    try:
        return _ESTADOS[nombre]()
    except KeyError as error:
        raise ValueError(f"Estado de remito desconocido: {nombre}") from error


__all__ = [
    "Cancelado",
    "Creado",
    "Empaquetado",
    "EnTransito",
    "EstadoRemito",
    "Recibido",
    "obtener_estado",
]
