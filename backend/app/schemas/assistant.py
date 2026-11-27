from typing import Optional, Dict, Any, List
from datetime import datetime
from pydantic import BaseModel, Field
from app.schemas.classification import ClassificationSchema


class TokenUsageDetail(BaseModel):
    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    estimated: bool = Field(default=False)


class TokenUsage(BaseModel):
    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    estimated: bool = Field(default=False)
    classification: TokenUsageDetail = Field(default_factory=TokenUsageDetail)
    reply: TokenUsageDetail = Field(default_factory=TokenUsageDetail)

    @classmethod
    def combine(cls, classify_dict: dict, reply_dict: dict) -> "TokenUsage":
        c_in = classify_dict.get("input_tokens", 0)
        c_out = classify_dict.get("output_tokens", 0)
        c_est = classify_dict.get("estimated", False)

        r_in = reply_dict.get("input_tokens", 0)
        r_out = reply_dict.get("output_tokens", 0)
        r_est = reply_dict.get("estimated", False)

        return cls(
            input_tokens=c_in + r_in,
            output_tokens=c_out + r_out,
            estimated=c_est or r_est,
            classification=TokenUsageDetail(input_tokens=c_in, output_tokens=c_out, estimated=c_est),
            reply=TokenUsageDetail(input_tokens=r_in, output_tokens=r_out, estimated=r_est),
        )


class AssistantResult(ClassificationSchema):
    session_id: str = Field(..., description="Conversation session UUID.")
    response_markdown: str = Field(..., description="Assistant reply formatted in Markdown.")
    token_usage: Optional[TokenUsage] = Field(default=None, description="Detailed token metrics.")
    model_used: Optional[str] = Field(default=None, description="OpenRouter model name.")


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    created_at: str
    classification: Optional[ClassificationSchema] = None


class ConversationSummary(BaseModel):
    session_id: str
    title: str
    created_at: str
    updated_at: str
    preview: Optional[str] = None
    message_count: int = 0
    archived_at: Optional[str] = None
