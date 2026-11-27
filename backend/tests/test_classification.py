import pytest
from pydantic import ValidationError
from unittest.mock import AsyncMock, patch

from app.schemas.classification import (
    ClassificationSchema,
    IntentCategory,
    RiskLevel,
    PriorityLevel,
    Sentiment,
)
from app.services.classification_service import ClassificationService, extract_json
from app.services.openrouter_service import OpenRouterService, OpenRouterError


def test_classification_schema_valid():
    valid_data = {
        "intent": "Payment issue",
        "confidence_score": 0.92,
        "risk_level": "High",
        "priority": "Urgent",
        "sentiment": "Frustrated",
        "requires_human_review": True,
        "extracted_entities": {"transaction_id": "TXN_123"},
        "classification_reason": "Customer was double charged on credit card.",
    }
    obj = ClassificationSchema.model_validate(valid_data)
    assert obj.intent == IntentCategory.PAYMENT_ISSUE
    assert obj.risk_level == RiskLevel.HIGH
    assert obj.priority == PriorityLevel.URGENT
    assert obj.requires_human_review is True


def test_classification_schema_rejects_invalid_intent():
    invalid_data = {
        "intent": "Crypto trading",
        "confidence_score": 0.5,
        "risk_level": "Low",
        "priority": "Low",
        "sentiment": "Neutral",
        "requires_human_review": False,
        "extracted_entities": {},
        "classification_reason": "Invalid category test.",
    }
    with pytest.raises(ValidationError):
        ClassificationSchema.model_validate(invalid_data)


def test_classification_schema_confidence_bounds():
    with pytest.raises(ValidationError):
        ClassificationSchema(
            intent=IntentCategory.GREETING,
            confidence_score=1.5,  # out of bounds
            risk_level=RiskLevel.LOW,
            priority=PriorityLevel.LOW,
            sentiment=Sentiment.POSITIVE,
            requires_human_review=False,
            extracted_entities={},
            classification_reason="Reason",
        )


def test_extract_json_with_codeblock():
    raw = """```json
    {
      "intent": "Greeting",
      "confidence_score": 0.99,
      "risk_level": "Low",
      "priority": "Low",
      "sentiment": "Positive",
      "requires_human_review": false,
      "extracted_entities": {},
      "classification_reason": "User said hello"
    }
    ```"""
    extracted = extract_json(raw)
    assert extracted["intent"] == "Greeting"
    assert extracted["risk_level"] == "Low"


@pytest.mark.asyncio
async def test_classification_service_retry_on_invalid_json():
    mock_or = AsyncMock(spec=OpenRouterService)
    mock_or.classifier_model = "test-model"

    # 1st attempt returns malformed JSON, 2nd attempt returns valid JSON
    bad_resp = {
        "choices": [{"message": {"content": "This is not JSON at all!"}}],
        "usage": {"prompt_tokens": 100, "completion_tokens": 10},
    }
    good_resp = {
        "choices": [{
            "message": {
                "content": """{
                    "intent": "Technical support",
                    "confidence_score": 0.88,
                    "risk_level": "Medium",
                    "priority": "Normal",
                    "sentiment": "Neutral",
                    "requires_human_review": false,
                    "extracted_entities": {"browser": "Chrome"},
                    "classification_reason": "User reports page freeze"
                }"""
            }
        }],
        "usage": {"prompt_tokens": 150, "completion_tokens": 40},
    }
    mock_or.chat_completion.side_effect = [bad_resp, good_resp]

    service = ClassificationService(mock_or)
    usage = {}
    result = await service.classify_message("My page is freezing on Chrome", usage=usage)

    assert result.intent == IntentCategory.TECHNICAL_SUPPORT
    assert result.extracted_entities == {"browser": "Chrome"}
    assert mock_or.chat_completion.call_count == 2
    assert usage["input_tokens"] == 150


@pytest.mark.asyncio
async def test_classification_service_fails_after_max_retries():
    mock_or = AsyncMock(spec=OpenRouterService)
    mock_or.classifier_model = "test-model"
    bad_resp = {"choices": [{"message": {"content": "INVALID"}}]}
    mock_or.chat_completion.return_value = bad_resp

    service = ClassificationService(mock_or)
    with pytest.raises(OpenRouterError) as exc_info:
        await service.classify_message("Hello")
    assert exc_info.value.status_code == 502
    assert "validation_failure" in exc_info.value.error_type
