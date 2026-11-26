"""Notificaciones Observer por correo mediante Gmail SMTP."""

import logging
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path
from html import escape
from datetime import datetime
import re

from backend.models import sede

from ..patrones.observer.interfaz_correo import InterfazCorreo
from ..patrones.observer.isujeto import ISujeto

logger = logging.getLogger(__name__)


def _cargar_archivo_entorno() -> None:
    archivo_entorno = Path(__file__).resolve().parent.parent / ".env"
    if not archivo_entorno.exists():
        return

    for linea in archivo_entorno.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = linea.split("=", 1)
        clave = clave.strip()
        valor = valor.strip().strip("\"").strip("'")
        if clave:
            os.environ.setdefault(clave, valor)


_cargar_archivo_entorno()


def _obtener_asunto(mensaje: str) -> str:
    mensaje_normalizado = mensaje.lower()
    if "tu libro ya está disponible" in mensaje_normalizado:
        return "¡Tu libro ya está disponible!"
    if "reserva está lista" in mensaje_normalizado:
        return "Tu reserva está lista para retirar"
    if "reserva fue cancelada" in mensaje_normalizado:
        return "Tu reserva fue cancelada"
    if "solicitud interbibliotecaria está lista" in mensaje_normalizado:
        return "Tu solicitud interbibliotecaria está lista"
    return "Notificación de Biblioteca"


def _formatear_mensaje(mensaje: str) -> str:
    patron = r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?"

    def reemplazar_fecha(coincidencia: re.Match[str]) -> str:
        try:
            fecha = datetime.fromisoformat(coincidencia.group())
            return fecha.strftime("%d/%m/%Y a las %H:%M")
        except ValueError:
            return coincidencia.group()

    return re.sub(patron, reemplazar_fecha, mensaje)


def _crear_mensaje_html(mensaje: str) -> str:
    mensaje_seguro = escape(_formatear_mensaje(mensaje)).replace("\n", "<br>")
    asunto = escape(_obtener_asunto(mensaje))

    return f"""
<!doctype html>
<html lang="es">
  <body style="margin:0; padding:24px; background:#f3f6fb;
               font-family:Arial, Helvetica, sans-serif; color:#263244;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
           style="max-width:600px; margin:0 auto; background:#ffffff;
                  border-radius:12px; overflow:hidden;
                  box-shadow:0 4px 16px rgba(40,55,80,0.10);">
      <tr>
        <td style="padding:22px 28px; background:#2557a7; color:#ffffff;">
          <div style="font-size:14px; opacity:0.85;">Sistema de Biblioteca</div>
          <div style="margin-top:4px; font-size:22px; font-weight:bold;">
            {asunto}
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <div style="font-size:16px; line-height:1.6;">{mensaje_seguro}</div>
          <div style="margin-top:24px; padding:14px 16px;
                      background:#edf4ff; border-left:4px solid #2557a7;
                      border-radius:6px; font-size:14px; line-height:1.5;">
            Si tienes alguna consulta, comunícate con la sede de retiro.
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px; border-top:1px solid #e7ecf3;
                   color:#748197; font-size:12px;">
          Red de Bibliotecas — Notificación automática
        </td>
      </tr>
    </table>
  </body>
</html>
"""

def enviar_correo(destinatario: str, mensaje: str) -> None:
    usuario = os.getenv("GMAIL_USUARIO", "").strip()
    clave = os.getenv("GMAIL_CLAVE_APLICACION", "").replace(" ", "")
    if not usuario or not clave:
        logger.warning(
            "Correo no enviado a %s: configure GMAIL_USUARIO y "
            "GMAIL_CLAVE_APLICACION en el entorno del backend",
            destinatario,
        )
        return
    if not destinatario or "@" not in destinatario:
        logger.warning(
            "Correo no enviado: el destinatario '%s' no es una dirección válida",
            destinatario,
        )
        return

    correo = EmailMessage()
    correo["From"] = usuario
    correo["To"] = destinatario
    correo["Reply-To"] = sede.correo
    correo["Subject"] = _obtener_asunto(mensaje)
    correo.set_content(
        f"{_formatear_mensaje(mensaje)}\n\n"
        "Si tienes alguna consulta, comunicate con la sede de retiro.\n"
        "Red de Bibliotecas - Notificacion automatica"
    )
    correo.add_alternative(_crear_mensaje_html(mensaje), subtype="html")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=10) as servidor:
        servidor.login(usuario, clave)
        servidor.send_message(correo)
    logger.info("Correo enviado a %s", destinatario)


_observador_correo = InterfazCorreo(enviar_correo)

def notificar_por_correo(sujeto: ISujeto, destinatario: str, evento: str) -> None:
    """Suscribir al observador y notificar tras confirmar la transacción."""
    sujeto.suscribir(_observador_correo)
    try:
        sujeto.notificar(destinatario, evento)
    except (smtplib.SMTPException, OSError) as exc:
        # Un fallo externo de correo no deshace una operación ya confirmada.
        logger.error("No se pudo enviar el correo a %s: %s", destinatario, exc)
