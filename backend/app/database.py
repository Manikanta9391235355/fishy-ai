import ssl
import re
from typing import AsyncGenerator
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
    AsyncEngine,
)
from app.config import DATABASE_URL, APP_ENV

_engine: AsyncEngine | None = None
_sessionmaker: async_sessionmaker[AsyncSession] | None = None


def get_db_url_and_args(raw_url: str):
    """
    Format standard postgresql:// URLs for asyncpg in SQLAlchemy.
    Removes incompatible query params (like channel_binding, sslmode)
    and passes SSL context in connect_args.
    """
    if not raw_url:
        # Fallback to local SQLite for testing or unconfigured local mode
        return "sqlite+aiosqlite:///./chat.db", {}

    if raw_url.startswith("postgres://"):
        raw_url = "postgresql://" + raw_url[len("postgres://"):]

    if raw_url.startswith("postgresql://"):
        # Convert to postgresql+asyncpg://
        raw_url = "postgresql+asyncpg://" + raw_url[len("postgresql://"):]

    parsed = urlparse(raw_url)
    if "asyncpg" in parsed.scheme:
        query_dict = parse_qs(parsed.query)
        # asyncpg does not take sslmode or channel_binding as query params
        has_ssl = (
            query_dict.pop("sslmode", [""])[0] in ("require", "verify-ca", "verify-full")
            or query_dict.pop("ssl", [""])[0] in ("require", "true", "1")
            or "neon.tech" in (parsed.hostname or "")
        )
        query_dict.pop("channel_binding", None)

        clean_query = urlencode(query_dict, doseq=True)
        clean_url = urlunparse((
            parsed.scheme,
            parsed.netloc,
            parsed.path,
            parsed.params,
            clean_query,
            parsed.fragment,
        ))

        connect_args = {}
        if has_ssl:
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            connect_args["ssl"] = ctx

        return clean_url, connect_args

    return raw_url, {}


def get_engine() -> AsyncEngine:
    global _engine
    if _engine is None:
        url, connect_args = get_db_url_and_args(DATABASE_URL)
        engine_kwargs = {
            "echo": False,
            "future": True,
        }
        if "sqlite" not in url:
            engine_kwargs.update({
                "pool_size": 5,
                "max_overflow": 10,
                "pool_pre_ping": True,
                "pool_recycle": 300,
            })
        if connect_args:
            engine_kwargs["connect_args"] = connect_args

        _engine = create_async_engine(url, **engine_kwargs)
    return _engine


def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    global _sessionmaker
    if _sessionmaker is None:
        engine = get_engine()
        _sessionmaker = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autoflush=False,
        )
    return _sessionmaker


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency for obtaining an async database session."""
    session_factory = get_sessionmaker()
    async with session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def init_db():
    """Create tables if they don't exist."""
    from app.models.base import Base
    import app.models  # ensure models are loaded
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def check_db_health() -> bool:
    """Check database health."""
    from sqlalchemy import text
    try:
        engine = get_engine()
        async with engine.connect() as conn:
            res = await conn.execute(text("SELECT 1;"))
            return res.scalar() == 1
    except Exception as exc:
        print(f"Database health check failed: {exc}")
        return False
