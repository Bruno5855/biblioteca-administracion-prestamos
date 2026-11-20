from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .iobservador import IObservador


class ISujeto:
    def suscribir(self, observador: IObservador) -> None:
        observadores = self.__dict__.setdefault("_observadores", [])
        if observador not in observadores:
            observadores.append(observador)

    def quitar(self, observador: IObservador) -> None:
        observadores = self.__dict__.setdefault("_observadores", [])
        if observador in observadores:
            observadores.remove(observador)

    def notificar(self, correo: str, evento: str) -> None:
        observadores = tuple(self.__dict__.setdefault("_observadores", []))
        for observador in observadores:
            observador.enviarNotificacion(correo, evento)