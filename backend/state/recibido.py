from .estado_remito import EstadoRemito


class Recibido(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Recibido"
