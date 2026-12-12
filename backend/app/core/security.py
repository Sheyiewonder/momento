
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from jose import jwt, JWTError
from pwdlib import PasswordHash

from app.core.config import settings

ALGORITHM = "HS256"
password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hasher.verify(password, hashed_password)


def create_token(
    subject: str,
    token_type: str,
    expires_minutes: int,
) -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes
    )

    return jwt.encode(
        {
            "sub": subject,
            "type": token_type,
            "exp": expires,
        },
        settings.SECRET_KEY,
        algorithm=ALGORITHM,
    )


def create_access_token(user_id: str) -> str:
    return create_token(
        user_id,
        "access",
        settings.ACCESS_TOKEN_EXPIRE_MINUTES,
    )


def create_password_setup_token(user_id: str) -> str:
    return create_token(user_id, "password_setup", 15)


def decode_token(token: str, expected_type: str):
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        if payload.get("type") != expected_type:
            return None

        return payload

    except JWTError:
        return None


def generate_verification_token() -> str:
    return secrets.token_urlsafe(48)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
