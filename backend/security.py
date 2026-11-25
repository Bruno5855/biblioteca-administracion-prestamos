import os
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from pwdlib import PasswordHash

password_hasher = PasswordHash.recommended()

JWT_ALGORITHM = "HS256"
JWT_LIFETIME = timedelta(hours=8)
JWT_SECRET_FILE = Path(__file__).resolve().parent / ".jwt_secret"


class InvalidAccessTokenError(ValueError):
    pass


def get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if secret is not None:
        return _validate_jwt_secret(secret, "JWT_SECRET_KEY")

    try:
        secret = JWT_SECRET_FILE.read_text(encoding="utf-8").strip()
    except FileNotFoundError:
        return _create_jwt_secret_file()
    except (OSError, UnicodeError) as error:
        raise RuntimeError(
            f"No se pudo leer la clave JWT persistida en {JWT_SECRET_FILE}"
        ) from error

    return _validate_jwt_secret(secret, f"El archivo {JWT_SECRET_FILE}")


def _validate_jwt_secret(secret: str, source: str) -> str:
    if len(secret.encode("utf-8")) < 32:
        raise RuntimeError(f"{source} debe contener al menos 32 bytes")
    return secret


def _create_jwt_secret_file() -> str:
    secret = secrets.token_urlsafe(32)
    try:
        descriptor = os.open(
            JWT_SECRET_FILE,
            os.O_WRONLY | os.O_CREAT | os.O_EXCL,
            0o600,
        )
    except FileExistsError:
        return get_jwt_secret()
    except OSError as error:
        raise RuntimeError(
            f"No se pudo crear el archivo de clave JWT {JWT_SECRET_FILE}"
        ) from error

    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as secret_file:
            secret_file.write(secret)
            secret_file.flush()
            os.fsync(secret_file.fileno())
    except OSError as error:
        raise RuntimeError(
            f"No se pudo guardar la clave JWT en {JWT_SECRET_FILE}"
        ) from error

    return secret


def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": str(user_id),
            "iat": now,
            "exp": now + JWT_LIFETIME,
        },
        get_jwt_secret(),
        algorithm=JWT_ALGORITHM,
    )


def decode_access_token(token: str) -> int:
    try:
        claims = jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
    except jwt.InvalidTokenError as error:
        raise InvalidAccessTokenError("JWT inválido o vencido") from error

    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject.isdecimal():
        raise InvalidAccessTokenError("El JWT no contiene un usuario válido")

    user_id = int(subject)
    if user_id <= 0:
        raise InvalidAccessTokenError("El JWT no contiene un usuario válido")
    return user_id
