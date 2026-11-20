from .estado_remito import EstadoRemito


class Cancelado(EstadoRemito):
    @property
    def nombre(self) -> str:
        return "Cancelado"
