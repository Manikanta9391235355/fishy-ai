import os
import pytest
import pytest_asyncio
from typing import AsyncGenerator
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from unittest.mock import AsyncMock, patch

# Override DATABASE_URL for all tests before app loads
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"

from app.database import get_db
from app.models.base import Base
import app.models  # load models
from app.main import app
from app.schemas.classification import (
    ClassificationSchema,
    IntentCategory,
    RiskLevel,
    PriorityLevel,
    Sentiment,
)

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"


@pytest_asyncio.fixture(scope="function")
async def test_engine():
    engine = create_async_engine(TEST_DB_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def test_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    session_maker = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    async with session_maker() as session:
        yield session


@pytest_asyncio.fixture(scope="function")
async def client(test_session, test_engine) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db():
        yield test_session

    app.dependency_overrides[get_db] = override_get_db

    # Patch init_db and check_db_health so tests never hit external network
    with patch("app.main.init_db", new_callable=AsyncMock), \
         patch("app.database.check_db_health", new_callable=AsyncMock, return_value=True), \
         patch("app.main.check_db_health", new_callable=AsyncMock, return_value=True):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
            yield ac

    app.dependency_overrides.clear()


@pytest.fixture
def sample_classification():
    return ClassificationSchema(
        intent=IntentCategory.ORDER_TRACKING,
        confidence_score=0.96,
        risk_level=RiskLevel.MEDIUM,
        priority=PriorityLevel.NORMAL,
        sentiment=Sentiment.NEUTRAL,
        requires_human_review=False,
        extracted_entities={"order_id": "ORD-98765"},
        classification_reason="User inquiring on transit location of placed shipment.",
    )
