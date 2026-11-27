# Fishy AI — Backend API (FastAPI + OpenRouter + Neon PostgreSQL)

Production-grade asynchronous FastAPI backend powering **Fishy AI — Your intelligent AI companion**.

## Architecture & Responsibilities

- **Stage 1 (Classification & Ingestion Firewall)**:
  - Validates inbound messages against Pydantic v2 schemas.
  - Queries OpenRouter with structured JSON outputs.
  - Categorizes user messages into 11 strictly defined enterprise categories (`General inquiry`, `Payment issue`, `Billing issue`, `Order tracking`, `Technical support`, `Account access`, `Refund request`, `Complaint`, `Feature request`, `Greeting`, `Other`).
  - Evaluates risk (`Low`, `Medium`, `High`, `Critical`), priority, sentiment, human review flags, and extracts structured entities (e.g. order IDs, transaction numbers, emails).
  - Retries up to 3 times on invalid model outputs.
- **Stage 2 (Response Generation)**:
  - Injects Stage 1 classification metadata and conversation history into prompt context.
  - Enforces action boundary guardrails (prevents hallucinating or falsely claiming real execution of refunds/payments).
  - Streams response tokens to the frontend via Server-Sent Events (SSE).
- **Stage 3 (Conversation Persistence & Memory)**:
  - Stores conversations, messages, and classification telemetry in Neon PostgreSQL via SQLAlchemy 2.0 (asyncpg).
  - Full support for conversation creation, history retrieval, rename, archive, restore, and cascade deletion.
  - Supports incognito mode (bypasses database persistence entirely).
- **Model Flexibility**:
  - Dynamically select and route completions across OpenRouter models (Nvidia Nemotron, Llama 3.3, Gemini 2.0 Flash, Mistral, DeepSeek).

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `OPENROUTER_API_KEY` | OpenRouter API Key (`sk-or-v1-...`) | Required |
| `OPENROUTER_MODEL` | Default model identifier | `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `OPENROUTER_CLASSIFIER_MODEL` | Dedicated model for Stage 1 classification | Defaults to `OPENROUTER_MODEL` |
| `OPENROUTER_RESPONSE_MODEL` | Dedicated model for Stage 2 response generation | Defaults to `OPENROUTER_MODEL` |
| `DATABASE_URL` | Neon PostgreSQL connection string | `postgresql://...` |
| `ALLOWED_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173` |
| `APP_ENV` | Environment identifier | `development` |

## Local Development

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt

# Run migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

```bash
# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt

# Run migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

## Running Automated Tests

```bash
python -m pytest -v
```
All unit tests run with in-memory SQLite and mock external network calls for lightning-fast execution.
