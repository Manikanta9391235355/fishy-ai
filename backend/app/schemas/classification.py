from enum import Enum
from typing import Any, Dict
from pydantic import BaseModel, ConfigDict, Field


class IntentCategory(str, Enum):
    GENERAL_INQUIRY = "General inquiry"
    PAYMENT_ISSUE = "Payment issue"
    BILLING_ISSUE = "Billing issue"
    ORDER_TRACKING = "Order tracking"
    TECHNICAL_SUPPORT = "Technical support"
    ACCOUNT_ACCESS = "Account access"
    REFUND_REQUEST = "Refund request"
    COMPLAINT = "Complaint"
    FEATURE_REQUEST = "Feature request"
    GREETING = "Greeting"
    OTHER = "Other"


class RiskLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class PriorityLevel(str, Enum):
    LOW = "Low"
    NORMAL = "Normal"
    HIGH = "High"
    URGENT = "Urgent"


class Sentiment(str, Enum):
    POSITIVE = "Positive"
    NEUTRAL = "Neutral"
    NEGATIVE = "Negative"
    FRUSTRATED = "Frustrated"


class ClassificationSchema(BaseModel):
    model_config = ConfigDict(extra="ignore", use_enum_values=True)

    intent: IntentCategory = Field(
        ...,
        description="Categorized intent of the message matching predefined categories strictly."
    )
    confidence_score: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Model confidence between 0.0 and 1.0."
    )
    risk_level: RiskLevel = Field(
        ...,
        description="Assessed risk level: Low, Medium, High, or Critical."
    )
    priority: PriorityLevel = Field(
        ...,
        description="Operational urgency: Low, Normal, High, or Urgent."
    )
    sentiment: Sentiment = Field(
        ...,
        description="User tone/sentiment: Positive, Neutral, Negative, or Frustrated."
    )
    requires_human_review: bool = Field(
        default=False,
        description="Whether this message requires manual agent escalation or human review."
    )
    extracted_entities: Dict[str, Any] = Field(
        default_factory=dict,
        description="Structured key-value entities parsed from message (e.g. order_id, email, dates, amount)."
    )
    classification_reason: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Clear rationale justifying the assigned intent, risk, and priority."
    )
