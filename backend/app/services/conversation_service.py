from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy import select, update, delete, desc, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import ARCHIVE_RETENTION_DAYS, MAX_HISTORY_MESSAGES
from app.models.base import utc_now
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.classification import ClassificationResult
from app.schemas.classification import ClassificationSchema


class ConversationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def ensure_conversation(self, session_id: str, title: Optional[str] = None) -> Conversation:
        stmt = select(Conversation).where(Conversation.id == session_id)
        result = await self.db.execute(stmt)
        conv = result.scalar_one_or_none()

        if not conv:
            initial_title = (title or "New Chat")[:70].strip() or "New Chat"
            conv = Conversation(
                id=session_id,
                title=initial_title,
                created_at=utc_now(),
                updated_at=utc_now(),
            )
            self.db.add(conv)
            await self.db.flush()
        return conv

    async def add_message(
        self,
        session_id: str,
        role: str,
        content: str,
        classification: Optional[ClassificationSchema] = None,
        model_used: str = "",
        input_tokens: int = 0,
        output_tokens: int = 0,
    ) -> Message:
        # Update conversation updated_at and title if first message
        conv_stmt = select(Conversation).where(Conversation.id == session_id)
        conv_res = await self.db.execute(conv_stmt)
        conv = conv_res.scalar_one_or_none()
        if not conv:
            conv = await self.ensure_conversation(session_id, content[:70])
        else:
            conv.updated_at = utc_now()
            if conv.title == "New Chat" and role == "user":
                conv.title = content[:70].strip() or "New Chat"

        msg = Message(
            conversation_id=session_id,
            role=role,
            content=content,
            created_at=utc_now(),
        )
        self.db.add(msg)
        await self.db.flush()

        if classification:
            cls_record = ClassificationResult(
                conversation_id=session_id,
                message_id=msg.id,
                intent=classification.intent,
                confidence_score=classification.confidence_score,
                risk_level=classification.risk_level,
                priority=classification.priority,
                sentiment=classification.sentiment,
                requires_human_review=classification.requires_human_review,
                extracted_entities=classification.extracted_entities,
                classification_reason=classification.classification_reason,
                raw_model=model_used,
                input_tokens=input_tokens,
                output_tokens=output_tokens,
                created_at=utc_now(),
            )
            self.db.add(cls_record)
            await self.db.flush()

        return msg

    async def get_history(self, session_id: str, limit: int = MAX_HISTORY_MESSAGES) -> List[Dict[str, str]]:
        """
        Fetch recent messages formatted for LLM input: [{"role": "user", "content": "..."}, ...]
        """
        stmt = (
            select(Message)
            .where(Message.conversation_id == session_id)
            .order_by(desc(Message.created_at))
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        messages = list(result.scalars().all())
        # Return in chronological order
        messages.reverse()
        return [{"role": m.role, "content": m.content} for m in messages]

    async def get_conversation_messages(self, session_id: str) -> List[Dict[str, Any]]:
        """
        Fetch all messages in a conversation with classification metadata.
        """
        stmt = (
            select(Message)
            .where(Message.conversation_id == session_id)
            .options(selectinload(Message.classification))
            .order_by(Message.created_at)
        )
        result = await self.db.execute(stmt)
        messages = result.scalars().all()

        output = []
        for m in messages:
            cls_data = None
            if m.classification:
                cls_data = {
                    "intent": m.classification.intent,
                    "confidence_score": m.classification.confidence_score,
                    "risk_level": m.classification.risk_level,
                    "priority": m.classification.priority,
                    "sentiment": m.classification.sentiment,
                    "requires_human_review": m.classification.requires_human_review,
                    "extracted_entities": m.classification.extracted_entities,
                    "classification_reason": m.classification.classification_reason,
                }
            output.append({
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "created_at": m.created_at.isoformat() if m.created_at else "",
                "classification": cls_data,
            })
        return output

    async def list_conversations(self, limit: int = 50) -> List[Dict[str, Any]]:
        """
        List active (non-archived) conversations with last message preview.
        """
        stmt = (
            select(Conversation)
            .where(Conversation.archived_at.is_(None))
            .order_by(desc(Conversation.updated_at))
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        conversations = result.scalars().all()

        items = []
        for conv in conversations:
            # fetch last message for preview
            last_msg_stmt = (
                select(Message)
                .where(Message.conversation_id == conv.id)
                .order_by(desc(Message.created_at))
                .limit(1)
            )
            last_res = await self.db.execute(last_msg_stmt)
            last_msg = last_res.scalar_one_or_none()

            # count messages
            count_stmt = (
                select(func.count(Message.id))
                .where(Message.conversation_id == conv.id)
            )
            count_res = await self.db.execute(count_stmt)
            msg_count = count_res.scalar_one()

            items.append({
                "session_id": conv.id,
                "title": conv.title,
                "created_at": conv.created_at.isoformat() if conv.created_at else "",
                "updated_at": conv.updated_at.isoformat() if conv.updated_at else "",
                "preview": last_msg.content[:100] if last_msg else None,
                "message_count": msg_count,
            })
        return items

    async def list_archived_conversations(self) -> List[Dict[str, Any]]:
        """
        List archived conversations with expiration / deletion countdown.
        """
        stmt = (
            select(Conversation)
            .where(Conversation.archived_at.is_not(None))
            .order_by(desc(Conversation.archived_at))
        )
        result = await self.db.execute(stmt)
        conversations = result.scalars().all()

        items = []
        for conv in conversations:
            delete_at = conv.archived_at + timedelta(days=ARCHIVE_RETENTION_DAYS)
            items.append({
                "session_id": conv.id,
                "title": conv.title,
                "archived_at": conv.archived_at.isoformat(),
                "delete_at": delete_at.isoformat(),
            })
        return items

    async def rename_conversation(self, session_id: str, new_title: str) -> bool:
        stmt = (
            update(Conversation)
            .where(Conversation.id == session_id)
            .values(title=new_title, updated_at=utc_now())
        )
        res = await self.db.execute(stmt)
        return res.rowcount > 0

    async def archive_conversation(self, session_id: str) -> bool:
        stmt = (
            update(Conversation)
            .where(Conversation.id == session_id)
            .values(archived_at=utc_now())
        )
        res = await self.db.execute(stmt)
        return res.rowcount > 0

    async def restore_conversation(self, session_id: str) -> bool:
        stmt = (
            update(Conversation)
            .where(Conversation.id == session_id)
            .where(Conversation.archived_at.is_not(None))
            .values(archived_at=None, updated_at=utc_now())
        )
        res = await self.db.execute(stmt)
        return res.rowcount > 0

    async def delete_conversation(self, session_id: str) -> bool:
        stmt = delete(Conversation).where(Conversation.id == session_id)
        res = await self.db.execute(stmt)
        return res.rowcount > 0

    async def purge_expired_archives(self) -> int:
        cutoff = utc_now() - timedelta(days=ARCHIVE_RETENTION_DAYS)
        stmt = delete(Conversation).where(
            Conversation.archived_at.is_not(None),
            Conversation.archived_at <= cutoff,
        )
        res = await self.db.execute(stmt)
        return res.rowcount
