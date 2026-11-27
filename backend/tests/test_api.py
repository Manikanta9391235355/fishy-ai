import pytest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from app.services.classification_service import ClassificationService
from app.services.response_service import ResponseService


@pytest.mark.asyncio
async def test_analyze_rejects_empty_whitespace_message(client):
    res = await client.post("/api/analyze", json={"message": "   "})
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_analyze_rejects_invalid_uuid(client):
    res = await client.post("/api/analyze", json={"message": "Hello", "session_id": "not-a-uuid"})
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_conversations_rejects_malformed_session_id(client):
    res = await client.get("/api/conversations/xyz-123/messages")
    assert res.status_code == 400


@pytest.mark.asyncio
async def test_rename_rejects_empty_title(client):
    session_id = str(uuid4())
    res = await client.patch(f"/api/conversations/{session_id}", json={"title": "   "})
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_delete_returns_404_for_nonexistent_chat(client):
    session_id = str(uuid4())
    res = await client.delete(f"/api/conversations/{session_id}")
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_analyze_sync_endpoint(client, sample_classification):
    session_id = str(uuid4())

    with patch.object(ClassificationService, "classify_message", new_callable=AsyncMock) as mock_cls, \
         patch.object(ResponseService, "generate_response", new_callable=AsyncMock) as mock_gen:

        mock_cls.return_value = sample_classification
        mock_gen.return_value = "Your package ORD-98765 is out for delivery."

        payload = {
            "session_id": session_id,
            "message": "Where is ORD-98765?",
        }
        res = await client.post("/api/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["intent"] == "Order tracking"
        assert data["response_markdown"] == "Your package ORD-98765 is out for delivery."
        assert data["session_id"] == session_id
        assert data["risk_level"] == "Medium"
