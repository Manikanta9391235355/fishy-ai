import json
import logging
from uuid import UUID, uuid4
from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.config import ARCHIVE_RETENTION_DAYS, OPENROUTER_MODEL
from app.schemas.ingestion import IngestionRequest, RenameRequest
from app.schemas.assistant import AssistantResult, TokenUsage
from app.services.classification_service import ClassificationService
from app.services.response_service import ResponseService
from app.services.conversation_service import ConversationService
from app.services.openrouter_service import OpenRouterService, OpenRouterError

router = APIRouter(prefix="/api", tags=["Fishy AI"])
logger = logging.getLogger(__name__)

USER_GENERIC_ERROR = "Fishy AI could not complete the request right now. Please try again in a moment."


def validate_uuid(session_id: str, status_code: int = 400) -> None:
    try:
        UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=status_code, detail="Invalid session_id. Must be a valid UUID.")


def sse_event(data: dict) -> str:
    """Format data as Server-Sent Event (SSE)."""
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.get("/models")
async def list_models():
    """Returns available configured OpenRouter models for Fishy AI."""
    openrouter = OpenRouterService()
    return {
        "default": openrouter.default_model,
        "classifier": openrouter.classifier_model,
        "response": openrouter.response_model,
        "models": openrouter.get_available_models(),
    }


@router.get("/conversations")
async def list_conversations(db: AsyncSession = Depends(get_db)):
    conv_service = ConversationService(db)
    await conv_service.purge_expired_archives()
    items = await conv_service.list_conversations()
    return {"items": items}


@router.get("/conversations/archived")
async def list_archived_conversations(db: AsyncSession = Depends(get_db)):
    conv_service = ConversationService(db)
    await conv_service.purge_expired_archives()
    items = await conv_service.list_archived_conversations()
    return {"retention_days": ARCHIVE_RETENTION_DAYS, "items": items}


@router.get("/conversations/{session_id}/messages")
async def get_conversation_messages(session_id: str, db: AsyncSession = Depends(get_db)):
    validate_uuid(session_id, status_code=400)
    conv_service = ConversationService(db)
    messages = await conv_service.get_conversation_messages(session_id)
    return {
        "session_id": session_id,
        "items": messages,
    }


@router.patch("/conversations/{session_id}")
async def rename_conversation(
    session_id: str,
    body: RenameRequest,
    db: AsyncSession = Depends(get_db),
):
    validate_uuid(session_id, status_code=400)
    conv_service = ConversationService(db)
    renamed = await conv_service.rename_conversation(session_id, body.title)
    if not renamed:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"session_id": session_id, "title": body.title}


@router.post("/conversations/{session_id}/archive")
async def archive_conversation(session_id: str, db: AsyncSession = Depends(get_db)):
    validate_uuid(session_id, status_code=400)
    conv_service = ConversationService(db)
    archived = await conv_service.archive_conversation(session_id)
    if not archived:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"session_id": session_id, "archived": True}


@router.post("/conversations/{session_id}/restore")
async def restore_conversation(session_id: str, db: AsyncSession = Depends(get_db)):
    validate_uuid(session_id, status_code=400)
    conv_service = ConversationService(db)
    restored = await conv_service.restore_conversation(session_id)
    if not restored:
        raise HTTPException(status_code=404, detail="This conversation is not in the archive or does not exist.")
    return {"session_id": session_id, "restored": True}


@router.delete("/conversations/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(session_id: str, db: AsyncSession = Depends(get_db)):
    validate_uuid(session_id, status_code=400)
    conv_service = ConversationService(db)
    deleted = await conv_service.delete_conversation(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/analyze", response_model=AssistantResult)
async def analyze_message(
    request: IngestionRequest,
    db: AsyncSession = Depends(get_db),
):
    message = request.message.strip()
    session_id = request.session_id or str(uuid4())
    validate_uuid(session_id, status_code=422)

    openrouter = OpenRouterService()
    classifier = ClassificationService(openrouter)
    responder = ResponseService(openrouter)
    conv_service = ConversationService(db)

    classify_usage: dict = {}
    reply_usage: dict = {}

    target_response_model = request.model or openrouter.response_model

    try:
        # Stage 1: Classification & Ingestion Firewall
        classification = await classifier.classify_message(message, usage=classify_usage)

        # Stage 2: Context & History
        if request.incognito:
            history = [turn.model_dump() for turn in request.history]
        else:
            await conv_service.ensure_conversation(session_id, message[:70])
            history = await conv_service.get_history(session_id)

        # Stage 2: Generate response
        response_markdown = await responder.generate_response(
            classification=classification,
            history=history,
            current_message=message,
            usage=reply_usage,
            model=target_response_model,
        )

        # Stage 3: Persistent memory
        if not request.incognito:
            await conv_service.add_message(
                session_id=session_id,
                role="user",
                content=message,
                classification=classification,
                model_used=openrouter.classifier_model,
                input_tokens=classify_usage.get("input_tokens", 0),
                output_tokens=classify_usage.get("output_tokens", 0),
            )
            await conv_service.add_message(
                session_id=session_id,
                role="assistant",
                content=response_markdown,
                model_used=target_response_model,
                input_tokens=reply_usage.get("input_tokens", 0),
                output_tokens=reply_usage.get("output_tokens", 0),
            )

        token_usage = TokenUsage.combine(classify_usage, reply_usage)

        return AssistantResult(
            **classification.model_dump(),
            session_id=session_id,
            response_markdown=response_markdown,
            token_usage=token_usage,
            model_used=target_response_model,
        )

    except OpenRouterError as exc:
        logger.error(f"OpenRouter error for session {session_id}: {exc.message}")
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
    except Exception as exc:
        logger.error(f"Error in /api/analyze for session {session_id}: {exc}", exc_info=True)
        raise HTTPException(status_code=502, detail=USER_GENERIC_ERROR)


@router.post("/analyze/stream")
async def analyze_stream(
    request: IngestionRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Streaming endpoint using Server-Sent Events (SSE).
    """
    message = request.message.strip()
    session_id = request.session_id or str(uuid4())
    validate_uuid(session_id, status_code=422)

    openrouter = OpenRouterService()
    classifier = ClassificationService(openrouter)
    responder = ResponseService(openrouter)
    conv_service = ConversationService(db)

    classify_usage: dict = {}
    reply_usage: dict = {}

    target_response_model = request.model or openrouter.response_model

    # Stage 1: Classify before opening stream
    try:
        classification = await classifier.classify_message(message, usage=classify_usage)
        if request.incognito:
            history = [turn.model_dump() for turn in request.history]
        else:
            await conv_service.ensure_conversation(session_id, message[:70])
            history = await conv_service.get_history(session_id)
    except OpenRouterError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
    except Exception as exc:
        logger.error(f"Stage 1 classification error for session {session_id}: {exc}", exc_info=True)
        raise HTTPException(status_code=502, detail=USER_GENERIC_ERROR)

    async def sse_generator():
        # 1. Send classification analysis
        analysis_payload = {
            "type": "analysis",
            "session_id": session_id,
            **classification.model_dump(),
            "model": target_response_model,
        }
        yield sse_event(analysis_payload)

        collected_tokens = []
        try:
            # 2. Stream response tokens
            async for token in responder.stream_response(
                classification=classification,
                history=history,
                current_message=message,
                usage=reply_usage,
                model=target_response_model,
            ):
                collected_tokens.append(token)
                yield sse_event({"type": "token", "text": token})

            full_reply = "".join(collected_tokens).strip()
            if not full_reply:
                raise ValueError("Model completed with empty reply.")

            # 3. Save to database if not incognito
            if not request.incognito:
                await conv_service.add_message(
                    session_id=session_id,
                    role="user",
                    content=message,
                    classification=classification,
                    model_used=openrouter.classifier_model,
                    input_tokens=classify_usage.get("input_tokens", 0),
                    output_tokens=classify_usage.get("output_tokens", 0),
                )
                await conv_service.add_message(
                    session_id=session_id,
                    role="assistant",
                    content=full_reply,
                    model_used=target_response_model,
                    input_tokens=reply_usage.get("input_tokens", 0),
                    output_tokens=reply_usage.get("output_tokens", 0),
                )
                await db.commit()

            # 4. Emit done event with combined token usage
            token_usage = TokenUsage.combine(classify_usage, reply_usage)
            done_payload = {
                "type": "done",
                "session_id": session_id,
                "token_usage": token_usage.model_dump(),
                "model": target_response_model,
            }
            yield sse_event(done_payload)

        except Exception as exc:
            logger.error(f"Streaming error in session {session_id}: {exc}", exc_info=True)
            yield sse_event({
                "type": "error",
                "detail": str(exc) if isinstance(exc, OpenRouterError) else USER_GENERIC_ERROR,
            })

    return StreamingResponse(
        sse_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
