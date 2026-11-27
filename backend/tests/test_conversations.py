import pytest
from uuid import uuid4
from datetime import timedelta

from app.models.base import utc_now
from app.services.conversation_service import ConversationService
from app.schemas.classification import ClassificationSchema, IntentCategory, RiskLevel, PriorityLevel, Sentiment


@pytest.mark.asyncio
async def test_conversation_crud_cycle(test_session):
    service = ConversationService(test_session)
    session_id = str(uuid4())

    # 1. Create / Ensure
    conv = await service.ensure_conversation(session_id, "Track shipment 100")
    assert conv.id == session_id
    assert conv.title == "Track shipment 100"

    # 2. Add user message with classification
    cls_obj = ClassificationSchema(
        intent=IntentCategory.ORDER_TRACKING,
        confidence_score=0.9,
        risk_level=RiskLevel.LOW,
        priority=PriorityLevel.LOW,
        sentiment=Sentiment.POSITIVE,
        requires_human_review=False,
        extracted_entities={"id": "100"},
        classification_reason="Order tracking test.",
    )
    user_msg = await service.add_message(
        session_id=session_id,
        role="user",
        content="Where is my parcel 100?",
        classification=cls_obj,
    )
    assert user_msg.id is not None
    assert user_msg.role == "user"

    # 3. Add assistant response
    asst_msg = await service.add_message(
        session_id=session_id,
        role="assistant",
        content="Your parcel is in transit.",
    )
    assert asst_msg.role == "assistant"

    # 4. History retrieval
    history = await service.get_history(session_id)
    assert len(history) == 2
    assert history[0]["content"] == "Where is my parcel 100?"
    assert history[1]["content"] == "Your parcel is in transit."

    # 5. Full conversation messages with classification metadata
    full_messages = await service.get_conversation_messages(session_id)
    assert len(full_messages) == 2
    assert full_messages[0]["classification"]["intent"] == "Order tracking"

    # 6. List conversations
    conv_list = await service.list_conversations()
    assert len(conv_list) == 1
    assert conv_list[0]["session_id"] == session_id
    assert conv_list[0]["message_count"] == 2

    # 7. Rename conversation
    renamed = await service.rename_conversation(session_id, "Renamed Order Query")
    assert renamed is True

    # 8. Archive conversation
    archived = await service.archive_conversation(session_id)
    assert archived is True
    # Should disappear from active list
    assert len(await service.list_conversations()) == 0
    # Should appear in archived list
    archived_list = await service.list_archived_conversations()
    assert len(archived_list) == 1
    assert archived_list[0]["session_id"] == session_id

    # 9. Restore conversation
    restored = await service.restore_conversation(session_id)
    assert restored is True
    assert len(await service.list_conversations()) == 1

    # 10. Delete conversation
    deleted = await service.delete_conversation(session_id)
    assert deleted is True
    assert len(await service.list_conversations()) == 0
