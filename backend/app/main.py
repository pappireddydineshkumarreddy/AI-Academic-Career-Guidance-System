from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import logging
import secrets
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from .config import get_settings
from .database import Base, SessionLocal, cross_process_init_lock, engine
from .ml.random_forest import get_model_bundle
from .routers import admin, auth, catalog, student
from .seed import seed_database

settings = get_settings()


class _JsonLogFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for attr in ("request_id", "method", "path", "status_code", "duration_ms"):
            val = getattr(record, attr, None)
            if val is not None:
                payload[attr] = val
        if record.exc_info:
            payload["exc_type"] = record.exc_info[0].__name__ if record.exc_info[0] else "Exception"
        return json.dumps(payload, ensure_ascii=False)


def _configure_logging() -> logging.Logger:
    cfg = get_settings()
    app_logger = logging.getLogger("careerai")
    if cfg.LOG_FORMAT.strip().lower() == "json" or cfg.is_production:
        if not app_logger.handlers:
            handler = logging.StreamHandler()
            handler.setFormatter(_JsonLogFormatter())
            app_logger.addHandler(handler)
        else:
            for handler in app_logger.handlers:
                handler.setFormatter(_JsonLogFormatter())
        app_logger.setLevel(logging.INFO)
        app_logger.propagate = False
    return app_logger


logger = _configure_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = get_settings()
    cfg.validate_production_safety()
    # Production runs `python scripts/prestart.py` (alembic upgrade head + single-leader seed) prior to workers.
    # Development & isolated test suites initialize safely under a cross-process lock.
    if not cfg.is_production:
        with cross_process_init_lock():
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            try:
                seed_database(db)
            finally:
                db.close()
    get_model_bundle()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="2.1.0",
    lifespan=lifespan,
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
    openapi_url=None if settings.is_production else "/openapi.json",
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts_list)


@app.middleware("http")
async def add_security_and_correlation_headers(request: Request, call_next):
    cfg = get_settings()
    incoming_id = (request.headers.get("x-request-id") or "").strip()
    req_id = incoming_id[:64] if incoming_id and incoming_id.replace("-", "").replace("_", "").isalnum() else secrets.token_hex(8)
    request.state.request_id = req_id

    started = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - started) * 1000.0, 2)

    response.headers.setdefault("X-Request-ID", req_id)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    if cfg.is_production and cfg.ENABLE_HSTS:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if request.url.path.startswith("/api/auth"):
        response.headers["Cache-Control"] = "no-store"

    if response.status_code >= 500 or cfg.LOG_FORMAT.strip().lower() == "json" or cfg.is_production:
        logger.info(
            "http_request",
            extra={
                "request_id": req_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
            },
        )
    return response


app.include_router(auth.router)
app.include_router(student.router)
app.include_router(catalog.router)
app.include_router(admin.router)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    req_id = getattr(request.state, "request_id", secrets.token_hex(8))
    logger.exception(
        "Unhandled server exception on %s %s",
        request.method,
        request.url.path,
        extra={"request_id": req_id, "method": request.method, "path": request.url.path, "status_code": 500},
    )
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred.", "request_id": req_id},
        headers={"X-Request-ID": req_id},
    )


@app.get("/api/health")
def health():
    cfg = get_settings()
    _, meta = get_model_bundle()
    return {
        "status": "ok",
        "service": cfg.APP_NAME,
        "environment": cfg.ENVIRONMENT,
        "demo_enabled": cfg.demo_enabled,
        "ml_engine": meta["classifier"],
        "model_version": meta["model_version"],
        "test_accuracy": meta["test_accuracy"],
        "gemini_configured": bool(cfg.GEMINI_API_KEY.strip()),
    }
