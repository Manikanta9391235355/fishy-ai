import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Response, status
from fastapi.middleware.cors import CORSMiddleware

from app.config import (
    ALLOWED_ORIGINS,
    OPENROUTER_API_KEY,
    OPENROUTER_MODEL,
    OPENROUTER_CLASSIFIER_MODEL,
    OPENROUTER_RESPONSE_MODEL,
)
from app.database import init_db, check_db_health, get_engine
from app.middleware.request_id import RequestIdAndLoggingMiddleware
from app.middleware.rate_limit import RateLimitMiddleware
from app.api.routes import router as api_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("fishy.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing Fishy AI database schema...")
    try:
        await init_db()
        logger.info("Database schema initialized successfully.")
    except Exception as exc:
        logger.warning(f"Database initialization warning (will retry on query): {exc}")
    yield
    engine = get_engine()
    await engine.dispose()
    logger.info("Database engine connections disposed.")


app = FastAPI(
    title="Fishy AI API — Intelligent Conversational Assistant",
    description="Fishy AI is an intelligent conversational AI application powered by OpenRouter with a structured ingestion firewall and persistent Neon PostgreSQL memory.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Custom Middlewares
app.add_middleware(RequestIdAndLoggingMiddleware)
app.add_middleware(RateLimitMiddleware, requests_per_minute=120)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)

# Include API endpoints
app.include_router(api_router)


@app.get("/", tags=["Health & Status"])
async def root():
    """Service status confirmation for Fishy AI."""
    return {
        "service": "Fishy AI API",
        "status": "online",
        "brand": "Fishy AI",
        "tagline": "Your intelligent AI companion.",
        "documentation": "/docs",
    }


@app.get("/health", tags=["Health & Status"])
async def health_check(response: Response):
    """
    Non-secretive health check for Render, Vercel, and internal monitors.
    """
    db_ok = await check_db_health()
    if not db_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "healthy" if db_ok else "unhealthy",
        "brand": "Fishy AI",
        "database_ok": db_ok,
        "openrouter_configured": bool(OPENROUTER_API_KEY),
        "models": {
            "default": OPENROUTER_MODEL,
            "classifier": OPENROUTER_CLASSIFIER_MODEL,
            "response": OPENROUTER_RESPONSE_MODEL,
        },
    }
