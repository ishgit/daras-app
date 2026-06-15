"""JWT auth helpers — supports both authenticated and guest requests.

Guest mode: most endpoints accept no token. Endpoints that *want* a user use
``current_user_optional`` which returns ``None`` for guests.
"""
from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException, status

JWT_SECRET = os.environ.get("JWT_SECRET", "daras-jwt-secret-change-me-in-prod")
JWT_ALG = os.environ.get("JWT_ALG", "HS256")
JWT_TTL_DAYS = 30


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def make_token(user_id: str, role: str = "user") -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_TTL_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def decode_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])


def _extract_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    if authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    return None


async def current_user_optional(authorization: Optional[str] = Header(default=None)) -> Optional[dict]:
    """Return the JWT payload if present + valid, otherwise None (guest)."""
    token = _extract_token(authorization)
    if not token:
        return None
    try:
        return decode_token(token)
    except jwt.PyJWTError:
        return None


async def current_user_required(authorization: Optional[str] = Header(default=None)) -> dict:
    token = _extract_token(authorization)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    try:
        return decode_token(token)
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


async def admin_required(user: dict = Depends(current_user_required)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin privileges required")
    return user
