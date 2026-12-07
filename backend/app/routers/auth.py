from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from ..config import get_settings
from ..database import get_db
from ..models import StudentProfile, User
from ..schemas import ChangePasswordRequest, ForgotPasswordRequest, LoginRequest, RegisterRequest
from ..security import (
    check_account_login_backoff,
    check_rate_limit,
    clear_account_login_failures,
    create_access_token,
    get_client_ip,
    get_current_user,
    get_current_user_with_payload,
    hash_password,
    record_account_login_failure,
    record_audit,
    revoke_token,
    validate_password_strength,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _user_dict(u: User) -> dict:
    return {"id": u.id, "name": u.name, "username": u.username, "email": u.email, "role": u.role, "is_active": u.is_active}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    check_rate_limit(f"register:{ip}", max_requests=15, window_seconds=60)
    email = payload.email.strip().lower()
    username = payload.username.strip().lower()
    try:
        validate_password_strength(payload.password, identifier_hints=(username, email))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    existing = db.query(User).filter(or_(func.lower(User.email) == email, func.lower(User.username) == username)).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email or username is already registered.")

    user = User(
        name=payload.name.strip(),
        username=username,
        email=email,
        password_hash=hash_password(payload.password),
        role="student",
        is_active=True,
        token_version=1,
    )
    db.add(user)
    db.flush()

    db.add(StudentProfile(user_id=user.id, grade_level=payload.grade_level, stream=payload.stream))
    db.commit()
    db.refresh(user)

    record_audit(db, "USER_REGISTER", f"user:{user.id}", actor=user, details={"role": "student"}, request=request)
    token = create_access_token(user)
    return {"token": token, "user": _user_dict(user)}


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    check_rate_limit(f"login:{ip}", max_requests=25, window_seconds=60)
    ident = payload.identifier.strip().lower()
    check_account_login_backoff(ident)

    user = (
        db.query(User)
        .filter(or_(func.lower(User.email) == ident, func.lower(User.username) == ident))
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        record_account_login_failure(ident)
        record_audit(db, "LOGIN_FAILED", "auth", actor_email=ident, details={"portal": payload.portal}, request=request)
        raise HTTPException(status_code=401, detail="Invalid username/email or password.")

    clear_account_login_failures(ident)

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact administrator.")

    if payload.portal == "admin" and user.role != "admin":
        record_audit(db, "ADMIN_LOGIN_DENIED", "auth", actor=user, request=request)
        raise HTTPException(status_code=403, detail="Student accounts cannot access the Admin Portal.")

    record_audit(db, "USER_LOGIN", f"user:{user.id}", actor=user, details={"portal": payload.portal}, request=request)
    token = create_access_token(user, remember_me=payload.remember_me)
    return {"token": token, "user": _user_dict(user)}


@router.post("/logout")
def logout(
    request: Request,
    all_sessions: bool = False,
    auth_ctx: tuple[User, dict] = Depends(get_current_user_with_payload),
    db: Session = Depends(get_db),
):
    current_user, payload = auth_ctx
    revoke_token(db, payload, current_user.id)
    if all_sessions:
        current_user.token_version = int(getattr(current_user, "token_version", 1) or 1) + 1
        db.commit()
    record_audit(
        db,
        "USER_LOGOUT",
        f"user:{current_user.id}",
        actor=current_user,
        details={"all_sessions": all_sessions},
        request=request,
    )
    return {"logged_out": True, "all_sessions": all_sessions}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    cfg = get_settings()
    if not cfg.unverified_password_reset_enabled:
        raise HTTPException(
            status_code=403,
            detail="Unverified self-service password reset is disabled in this environment. Contact support or administrator recovery.",
        )
    ip = get_client_ip(request)
    check_rate_limit(f"forgot:{ip}", max_requests=10, window_seconds=60)
    ident = payload.identifier.strip().lower()
    user = (
        db.query(User)
        .filter(or_(func.lower(User.email) == ident, func.lower(User.username) == ident))
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="No account found with that email or username.")
    if user.role == "admin":
        record_audit(db, "ADMIN_RESET_BLOCKED", f"user:{user.id}", actor=user, request=request)
        raise HTTPException(status_code=403, detail="Admin password resets require CLI or verified administrator recovery.")
    try:
        validate_password_strength(payload.new_password, identifier_hints=(user.username, user.email))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    user.password_hash = hash_password(payload.new_password)
    user.token_version = int(getattr(user, "token_version", 1) or 1) + 1
    db.commit()
    record_audit(db, "PASSWORD_RESET", f"user:{user.id}", actor=user, request=request)
    return {"reset": True, "message": "Password updated successfully and prior sessions revoked. You can now sign in."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    auth_ctx: tuple[User, dict] = Depends(get_current_user_with_payload),
    db: Session = Depends(get_db),
):
    current_user, token_payload = auth_ctx
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect.")
    try:
        validate_password_strength(payload.new_password, identifier_hints=(current_user.username, current_user.email))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    revoke_token(db, token_payload, current_user.id)
    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version = int(getattr(current_user, "token_version", 1) or 1) + 1
    db.commit()
    db.refresh(current_user)

    rotated_token = create_access_token(current_user)
    record_audit(db, "PASSWORD_CHANGED", f"user:{current_user.id}", actor=current_user, request=request)
    return {
        "changed": True,
        "message": "Password updated securely. Previous sessions were revoked.",
        "token": rotated_token,
    }


@router.post("/demo")
def demo_login(portal: str = "student", request: Request = None, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.demo_enabled:
        raise HTTPException(status_code=403, detail="Demo login is disabled in production.")
    ip = get_client_ip(request)
    check_rate_limit(f"demo:{ip}", max_requests=20, window_seconds=60)
    email = "admin@guidance.edu" if portal == "admin" else "demo@student.edu"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Demo account unavailable.")
    record_audit(db, "DEMO_LOGIN", f"user:{user.id}", actor=user, details={"portal": portal}, request=request)
    return {"token": create_access_token(user), "user": _user_dict(user)}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {"user": _user_dict(current_user)}
