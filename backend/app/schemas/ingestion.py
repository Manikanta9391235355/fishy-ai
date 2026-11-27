from typing import List, Optional, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatTurn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant", "system"]
    content: str = Field(min_length=1, max_length=20000)


class IngestionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="User input message to ingest and process."
    )
    session_id: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=100,
        description="Optional conversation UUID. A new UUID is generated if omitted."
    )
    incognito: bool = Field(
        default=False,
        description="If true, neither message nor classification is saved to the database."
    )
    model: Optional[str] = Field(
        default=None,
        description="Optional OpenRouter model override for response generation."
    )
    history: List[ChatTurn] = Field(
        default_factory=list,
        max_length=12,
        description="Used primarily in incognito mode to supply recent turns."
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Message cannot be empty or whitespace only.")
        return trimmed


class RenameRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Updated title for the conversation."
    )

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        trimmed = " ".join(v.split())
        if not trimmed:
            raise ValueError("Title cannot be empty.")
        return trimmed
