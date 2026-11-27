import json
import logging
from typing import Any, AsyncIterator, Dict, List, Optional

from app.schemas.classification import ClassificationSchema
from app.services.openrouter_service import OpenRouterService
from app.utils.token_counter import record_usage

logger = logging.getLogger(__name__)

RESPONSE_SYSTEM_PROMPT = """You are Fishy AI — a friendly, sweet, intelligent conversational AI companion.

CORE PRINCIPLES & GUARDRAILS:
1. Deliver helpful, warm, professional, and clear answers formatted in clean Markdown.
2. You have received the structured classification and security analysis of the user's message from Stage 1 (Firewall Ingestion).
3. Context Awareness: Resolve references (such as "it", "my order", "that code") using the conversation history when available.
4. STRICT ACTION BOUNDARY:
   - You MUST NOT pretend or claim to perform irreversible external actions such as issuing refunds, executing credit card charges, changing external database states, or confirming live deliveries yourself.
   - For transactional requests (e.g. refunds, cancellations, billing disputes), explain the actual enterprise process clearly, confirm what information was noted (e.g., order ID, reason), and guide them on the next verifiable steps or handoff to a human representative if required.
5. Security: Never ask for passwords, OTPs, CVVs, or full credit card numbers.
6. Conciseness: Provide actionable, direct, and pleasant answers without unnecessary fluff or excessive verbosity. Use Markdown bullet points, tables, and bold highlights for readability.
""".strip()


def _build_context_messages(
    classification: ClassificationSchema,
    history: Optional[List[Dict[str, str]]],
    current_message: str,
) -> List[Dict[str, str]]:
    """
    Construct the messages array combining system rules, conversation history,
    and firewall intelligence context.
    """
    firewall_context = {
        "detected_intent": classification.intent,
        "confidence_score": classification.confidence_score,
        "risk_level": classification.risk_level,
        "priority": classification.priority,
        "sentiment": classification.sentiment,
        "requires_human_review": classification.requires_human_review,
        "extracted_entities": classification.extracted_entities,
        "classification_reason": classification.classification_reason,
    }

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": RESPONSE_SYSTEM_PROMPT}
    ]

    if history:
        messages.extend(history)

    user_payload = (
        f"User Message:\n{current_message}\n\n"
        f"[Firewall Ingestion Analysis]:\n"
        f"{json.dumps(firewall_context, indent=2, ensure_ascii=False)}"
    )

    messages.append({"role": "user", "content": user_payload})
    return messages


class ResponseService:
    def __init__(self, openrouter: Optional[OpenRouterService] = None):
        self.openrouter = openrouter or OpenRouterService()

    async def generate_response(
        self,
        classification: ClassificationSchema,
        history: Optional[List[Dict[str, str]]] = None,
        current_message: str = "",
        usage: Optional[Dict[str, Any]] = None,
        model: Optional[str] = None,
    ) -> str:
        """
        Generate non-streaming response.
        """
        chosen_model = model or self.openrouter.response_model
        messages = _build_context_messages(classification, history, current_message)

        response = await self.openrouter.chat_completion(
            messages=messages,
            model=chosen_model,
            temperature=0.3,
            max_tokens=1500,
        )

        choices = response.get("choices", [])
        if not choices:
            raise ValueError("No response choices returned by OpenRouter.")

        answer = choices[0].get("message", {}).get("content", "").strip()
        if not answer:
            raise ValueError("Fishy AI generated an empty response.")

        prompt_str = "\n".join(m["content"] for m in messages)
        record_usage(usage, response.get("usage"), prompt_str, answer)
        return answer

    async def stream_response(
        self,
        classification: ClassificationSchema,
        history: Optional[List[Dict[str, str]]] = None,
        current_message: str = "",
        usage: Optional[Dict[str, Any]] = None,
        model: Optional[str] = None,
    ) -> AsyncIterator[str]:
        """
        Stream response tokens piece by piece.
        """
        chosen_model = model or self.openrouter.response_model
        messages = _build_context_messages(classification, history, current_message)

        prompt_str = "\n".join(m["content"] for m in messages)
        full_parts: List[str] = []
        provider_usage = None

        async for chunk in self.openrouter.stream_chat_completion(
            messages=messages,
            model=chosen_model,
            temperature=0.3,
            max_tokens=1500,
        ):
            if "usage" in chunk and chunk["usage"]:
                provider_usage = chunk["usage"]

            choices = chunk.get("choices", [])
            if not choices:
                continue

            delta = choices[0].get("delta", {})
            text = delta.get("content", "")
            if text:
                full_parts.append(text)
                yield text

        full_text = "".join(full_parts).strip()
        record_usage(usage, provider_usage, prompt_str, full_text)
