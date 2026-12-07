import hashlib
import hmac
import ipaddress
import json
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .config import get_settings
from .database import SessionLocal, get_db
from .models import AuditLog, RateLimitBucket, RevokedToken, User

bearer_scheme = HTTPBearer(auto_error=False)

_COMMON_PASSWORDS_ALWAYS = {
    "12345678",
    "123456789",
    "1234567890",
    "00000000",
    "11111111",
    "password",
    "qwerty123",
    "qwertyui",
    "abcdefgh",
    "letmein1",
    "welcome1",
    "admin123",
    "admin1234",
    "demo1234",
    "iloveyou",
    "careerai",
}

_COMMON_PASSWORDS_PROD_EXTRA = {
    "password1",
    "password123",
    "pass1234",
    "test1234",
    "changeme",
    "changeme123",
}


def validate_password_strength(password: str, identifier_hints: tuple[str, ...] = ()) -> None:
    """Reject trivial, repeating, identifier-matching, or commonly breached passwords."""
    low = (password or "").strip().lower()
    if len(set(low)) < 3:
        raise ValueError("Password is too weak (cannot consist of repeated characters).")
    if low in _COMMON_PASSWORDS_ALWAYS:
        raise ValueError("Password is too common. Choose a stronger passphrase.")
    if get_settings().is_production and low in _COMMON_PASSWORDS_PROD_EXTRA:
        raise ValueError("Password is too common for production accounts. Choose a stronger passphrase.")
    for hint in identifier_hints:
        h = (hint or "").strip().lower()
        if len(h) >= 3 and (low == h or low == h.split("@")[0]):
            raise ValueError("Password cannot match your username or email.")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return f"{salt}:{derived}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split(":", 1)
    except ValueError:
        return False
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return hmac.compare_digest(derived, expected_hex)


def create_access_token(user: User, remember_me: bool = False) -> str:
    cfg = get_settings()
    hours = cfg.JWT_EXPIRY_HOURS * 4 if remember_me else cfg.JWT_EXPIRY_HOURS
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "tv": int(getattr(user, "token_version", 1) or 1),
        "jti": secrets.token_hex(16),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=hours)).timestamp()),
    }
    return jwt.encode(payload, cfg.JWT_SECRET, algorithm=cfg.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    cfg = get_settings()
    try:
        return jwt.decode(token, cfg.JWT_SECRET, algorithms=[cfg.JWT_ALGORITHM])
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc


def _parse_token_subject_and_claims(payload: dict) -> tuple[int, str, int]:
    raw_sub = payload.get("sub")
    if isinstance(raw_sub, bool):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.")
    try:
        user_id = int(raw_sub)
    except (TypeError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.") from exc
    if user_id <= 0:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.")

    jti = payload.get("jti")
    tv = payload.get("tv")
    if not isinstance(jti, str) or not jti.strip() or isinstance(tv, bool) or not isinstance(tv, int):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing session claims; please sign in again.",
        )
    return user_id, jti.strip(), tv


def get_current_user_with_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> tuple[User, dict]:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    payload = decode_access_token(credentials.credentials)
    user_id, jti, token_tv = _parse_token_subject_and_claims(payload)

    if db.query(RevokedToken.id).filter(RevokedToken.jti == jti).first() is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication session has been revoked.",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or deactivated.",
        )
    if token_tv != int(getattr(user, "token_version", 1) or 1):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication session has expired or been invalidated. Please sign in again.",
        )
    return user, payload


def get_current_user(
    auth_ctx: tuple[User, dict] = Depends(get_current_user_with_payload),
) -> User:
    return auth_ctx[0]


def revoke_token(db: Session, payload: dict, user_id: int) -> None:
    """Persist JWT JTI in DB revocation store (shared across all workers) and prune expired rows."""
    jti = str(payload.get("jti", "")).strip()
    if not jti:
        return
    now = datetime.now(timezone.utc)
    exp_ts = payload.get("exp")
    try:
        expires_at = datetime.fromtimestamp(int(exp_ts), tz=timezone.utc) if exp_ts else now + timedelta(days=7)
    except (TypeError, ValueError, OSError):
        expires_at = now + timedelta(days=7)

    db.query(RevokedToken).filter(RevokedToken.expires_at < now).delete(synchronize_session=False)
    existing = db.query(RevokedToken.id).filter(RevokedToken.jti == jti).first()
    if existing is None:
        db.add(RevokedToken(jti=jti, user_id=user_id, expires_at=expires_at, revoked_at=now))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    else:
        db.commit()


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required.",
        )
    return current_user


def require_student(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student account required for student-only operations.",
        )
    return current_user


def _is_trusted_proxy(peer_host: str, trusted_entries: list[str]) -> bool:
    if not peer_host:
        return False
    if "*" in trusted_entries:
        return True
    try:
        peer_ip = ipaddress.ip_address(peer_host)
    except ValueError:
        return peer_host in trusted_entries

    for entry in trusted_entries:
        try:
            if "/" in entry:
                if peer_ip in ipaddress.ip_network(entry, strict=False):
                    return True
            elif peer_ip == ipaddress.ip_address(entry):
                return True
        except ValueError:
            if peer_host == entry:
                return True
    return False


def get_client_ip(request: Request | None) -> str:
    """Resolve client IP safely, trusting X-Forwarded-For ONLY when peer is an explicitly trusted proxy."""
    if not request or not request.client:
        return "unknown"
    peer_host = (request.client.host or "").strip() or "unknown"
    trusted = get_settings().trusted_proxy_list
    if not _is_trusted_proxy(peer_host, trusted):
        return peer_host

    xff = request.headers.get("x-forwarded-for", "").strip()
    if xff:
        parts = [p.strip() for p in xff.split(",") if p.strip()]
        # Walk backwards skipping known trusted proxy hops to prevent leftmost-spoofing bypass
        for candidate in reversed(parts):
            try:
                ipaddress.ip_address(candidate)
            except ValueError:
                continue
            if not _is_trusted_proxy(candidate, trusted):
                return candidate
        if parts:
            try:
                ipaddress.ip_address(parts[0])
                return parts[0]
            except ValueError:
                pass
    x_real = request.headers.get("x-real-ip", "").strip()
    if x_real:
        try:
            ipaddress.ip_address(x_real)
            return x_real
        except ValueError:
            pass
    return peer_host


def record_audit(
    db: Session,
    action: str,
    resource: str,
    actor: User | None = None,
    actor_email: str = "system",
    details: dict | None = None,
    request: Request | None = None,
) -> None:
    ip = get_client_ip(request)
    if ip == "unknown":
        ip = ""
    entry = AuditLog(
        actor_user_id=actor.id if actor else None,
        actor_email=actor.email if actor else actor_email,
        action=action,
        resource=resource,
        details_json=json.dumps(details or {}),
        ip_address=ip[:64],
    )
    db.add(entry)
    db.commit()


# Kept for backwards import compatibility (e.g. test fixtures); shared multi-worker limits live in RateLimitBucket DB table
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def clear_rate_limits() -> None:
    _RATE_BUCKETS.clear()
    db = SessionLocal()
    try:
        db.query(RateLimitBucket).delete(synchronize_session=False)
        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


def check_rate_limit(key: str, max_requests: int = 30, window_seconds: int = 60) -> None:
    """Multi-worker DB-backed fixed-window rate limiter with stale bucket cleanup and Retry-After support."""
    now = time.time()
    db = SessionLocal()
    try:
        if len(key) > 180:
            key = key[:180]
        # Opportunistic pruning of old rate limit entries (> 1 hour stale)
        if int(now) % 25 == 0:
            db.query(RateLimitBucket).filter(RateLimitBucket.updated_at < (now - 3600)).delete(synchronize_session=False)

        q = db.query(RateLimitBucket).filter(RateLimitBucket.bucket_key == key)
        if db.bind and db.bind.dialect.name == "postgresql":
            q = q.with_for_update()
        row = q.first()

        if row is None:
            row = RateLimitBucket(
                bucket_key=key,
                window_start=now,
                request_count=1,
                blocked_until=0.0,
                updated_at=now,
            )
            db.add(row)
            try:
                db.commit()
                return
            except IntegrityError:
                db.rollback()
                row = db.query(RateLimitBucket).filter(RateLimitBucket.bucket_key == key).first()
                if row is None:
                    return

        if row.blocked_until and now < row.blocked_until:
            retry_after = max(1, int(row.blocked_until - now))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed attempts or requests. Please wait a moment and try again.",
                headers={"Retry-After": str(retry_after)},
            )

        if (now - row.window_start) >= window_seconds:
            row.window_start = now
            row.request_count = 1
            row.blocked_until = 0.0
            row.updated_at = now
            db.commit()
            return

        if row.request_count >= max_requests:
            retry_after = max(1, int((row.window_start + window_seconds) - now))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
                headers={"Retry-After": str(retry_after)},
            )

        row.request_count += 1
        row.updated_at = now
        db.commit()
    finally:
        db.close()


def check_account_login_backoff(identifier: str) -> None:
    """Block login temporarily across workers if identifier has active progressive backoff."""
    now = time.time()
    key = f"login_acct_fail:{identifier.strip().lower()}"[:180]
    db = SessionLocal()
    try:
        row = db.query(RateLimitBucket).filter(RateLimitBucket.bucket_key == key).first()
        if row and row.blocked_until and now < row.blocked_until:
            retry_after = max(1, int(row.blocked_until - now))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts for this account. Please wait before trying again.",
                headers={"Retry-After": str(retry_after)},
            )
    finally:
        db.close()


def record_account_login_failure(identifier: str, lock_threshold: int = 5) -> None:
    """Increment account failure count in shared DB store and apply progressive cooldown."""
    now = time.time()
    window = 900.0
    key = f"login_acct_fail:{identifier.strip().lower()}"[:180]
    db = SessionLocal()
    try:
        row = db.query(RateLimitBucket).filter(RateLimitBucket.bucket_key == key).first()
        if row is None:
            db.add(RateLimitBucket(bucket_key=key, window_start=now, request_count=1, blocked_until=0.0, updated_at=now))
            try:
                db.commit()
            except IntegrityError:
                db.rollback()
            return

        if (now - row.window_start) >= window:
            row.window_start = now
            row.request_count = 1
            row.blocked_until = 0.0
        else:
            row.request_count += 1
            if row.request_count >= lock_threshold:
                exponent = min(4, row.request_count - lock_threshold)
                row.blocked_until = now + min(300.0, 15.0 * (2**exponent))
        row.updated_at = now
        db.commit()
    finally:
        db.close()


def clear_account_login_failures(identifier: str) -> None:
    key = f"login_acct_fail:{identifier.strip().lower()}"[:180]
    db = SessionLocal()
    try:
        db.query(RateLimitBucket).filter(RateLimitBucket.bucket_key == key).delete(synchronize_session=False)
        db.commit()
    finally:
        db.close()
