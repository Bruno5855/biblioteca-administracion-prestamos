from abc import ABC, abstractmethod


class IObservador(ABC):
    @abstractmethod
    def enviarNotificacion(self, correo: str, evento: str) -> None:
        raise NotImplementedError