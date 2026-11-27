from datetime import datetime
from typing import Optional, Any, Dict
from sqlalchemy import BigInteger, Integer, String, Text, DateTime, ForeignKey, Float, Boolean, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, utc_now


class ClassificationResult(Base):
    __tablename__ = "classification_results"

    id: Mapped[int] = mapped_column(
        BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True
    )
    conversation_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("conversations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    message_id: Mapped[Optional[int]] = mapped_column(
        BigInteger, ForeignKey("messages.id", ondelete="CASCADE"), index=True, nullable=True
    )
    intent: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(20), nullable=False)  # Low, Medium, High, Critical
    priority: Mapped[str] = mapped_column(String(20), nullable=False)    # Low, Normal, High, Urgent
    sentiment: Mapped[str] = mapped_column(String(30), nullable=False)   # Positive, Neutral, Negative, Frustrated
    requires_human_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    extracted_entities: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    classification_reason: Mapped[str] = mapped_column(Text, nullable=False)
    raw_model: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    input_tokens: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    output_tokens: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    conversation: Mapped["Conversation"] = relationship("Conversation", back_populates="classification_results")
    message: Mapped[Optional["Message"]] = relationship("Message", back_populates="classification")
