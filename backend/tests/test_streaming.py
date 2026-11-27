import json
import pytest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from app.schemas.classification import ClassificationSchema, IntentCategory, RiskLevel, PriorityLevel, Sentiment
from app.services.classification_service import ClassificationService
from app.services.response_service import ResponseService


async def fake_stream_generator(*chunks):
    for c in chunks:
        yield c


@pytest.mark.asyncio
async def test_analyze_stream_emits_sse_and_persists(client, sample_classification):
    session_id = str(uuid4())

    async def mock_stream(*args, **kwargs):
        yield "Hello! "
        yield "Your order "
        yield "is confirmed."

    with patch.object(ClassificationService, "classify_message", new_callable=AsyncMock) as mock_cls, \
         patch.object(ResponseService, "stream_response", side_effect=mock_stream):

        mock_cls.return_value = sample_classification

        payload = {
            "session_id": session_id,
            "message": "Where is my order ORD-98765?",
            "incognito": False,
        }

        response = await client.post("/api/analyze/stream", json=payload)
        assert response.status_code == 200
        assert "text/event-stream" in response.headers["content-type"]

        lines = response.text.strip().split("\n\n")
        events = []
        for line in lines:
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))

        # Check sequence: analysis -> tokens -> done
        event_types = [e["type"] for e in events]
        assert event_types[0] == "analysis"
        assert "token" in event_types
        assert event_types[-1] == "done"

        # Check classification data in analysis event
        assert events[0]["intent"] == "Order tracking"
        assert events[0]["session_id"] == session_id

        # Verify persistence
        conv_resp = await client.get(f"/api/conversations/{session_id}/messages")
        messages = conv_resp.json()["items"]
        assert len(messages) == 2
        assert messages[0]["role"] == "user"
        assert messages[1]["role"] == "assistant"
        assert messages[1]["content"] == "Hello! Your order is confirmed."


@pytest.mark.asyncio
async def test_incognito_stream_does_not_persist(client, sample_classification):
    session_id = str(uuid4())

    async def mock_stream(*args, **kwargs):
        yield "Incognito answer."

    with patch.object(ClassificationService, "classify_message", new_callable=AsyncMock) as mock_cls, \
         patch.object(ResponseService, "stream_response", side_effect=mock_stream):

        mock_cls.return_value = sample_classification

        payload = {
            "session_id": session_id,
            "message": "Secret message",
            "incognito": True,
            "history": [],
        }

        response = await client.post("/api/analyze/stream", json=payload)
        assert response.status_code == 200

        # Verify nothing persisted
        list_resp = await client.get("/api/conversations")
        assert list_resp.json()["items"] == []

        msg_resp = await client.get(f"/api/conversations/{session_id}/messages")
        assert msg_resp.json()["items"] == []
