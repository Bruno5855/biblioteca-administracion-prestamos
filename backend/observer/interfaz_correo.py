from collections.abc import Callable

from .iobservador import IObservador


class InterfazCorreo(IObservador):
    def __init__(self, enviar_correo: Callable[[str, str], None]) -> None:
        self._enviar_correo = enviar_correo

    def enviarNotificacion(self, correo: str, evento: str) -> None:
        self.enviarCorreo(correo, evento)

    def enviarCorreo(self, correo: str, evento: str) -> None:
        self._enviar_correo(correo, evento)