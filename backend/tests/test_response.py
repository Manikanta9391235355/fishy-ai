import pytest
from unittest.mock import AsyncMock

from app.schemas.classification import ClassificationSchema, IntentCategory, RiskLevel, PriorityLevel, Sentiment
from app.services.response_service import ResponseService, _build_context_messages
from app.services.openrouter_service import OpenRouterService


@pytest.fixture
def test_classification():
    return ClassificationSchema(
        intent=IntentCategory.REFUND_REQUEST,
        confidence_score=0.95,
        risk_level=RiskLevel.HIGH,
        priority=PriorityLevel.URGENT,
        sentiment=Sentiment.FRUSTRATED,
        requires_human_review=True,
        extracted_entities={"order_id": "ORD-1234"},
        classification_reason="User requesting full refund for damaged item.",
    )


def test_build_context_messages_injects_firewall_metadata(test_classification):
    history = [{"role": "user", "content": "Hello"}, {"role": "assistant", "content": "Hi there"}]
    messages = _build_context_messages(test_classification, history, "Can I get a refund for ORD-1234?")

    assert len(messages) == 4
    assert messages[0]["role"] == "system"
    assert "STRICT ACTION BOUNDARY" in messages[0]["content"]
    assert messages[1]["content"] == "Hello"
    assert "ORD-1234" in messages[3]["content"]
    assert "Refund request" in messages[3]["content"]


@pytest.mark.asyncio
async def test_generate_response_success(test_classification):
    mock_or = AsyncMock(spec=OpenRouterService)
    mock_or.response_model = "test-response-model"
    mock_or.chat_completion.return_value = {
        "choices": [{
            "message": {
                "content": "To request a refund for order **ORD-1234**, our billing department will review your request."
            }
        }],
        "usage": {"prompt_tokens": 300, "completion_tokens": 45},
    }

    service = ResponseService(mock_or)
    usage = {}
    reply = await service.generate_response(
        classification=test_classification,
        history=[],
        current_message="Can I get a refund for ORD-1234?",
        usage=usage,
    )

    assert "ORD-1234" in reply
    assert usage["input_tokens"] == 300
    assert usage["output_tokens"] == 45
