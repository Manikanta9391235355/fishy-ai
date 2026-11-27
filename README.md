# Fishy AI — Your Intelligent AI Companion

> **A modern, minimalist conversational AI application powered by OpenRouter, featuring a structured ingestion firewall, context-aware reasoning, and persistent Neon PostgreSQL memory.**

---

## 1. Executive Summary & Brand Identity

**Fishy AI** is an intelligent conversational AI companion designed with a modern, distraction-free aesthetic inspired by ChatGPT. Beneath its calm, whitespace-driven interface lies a resilient **Structured Ingestion Firewall Architecture** that classifies user intent, detects operational risks, extracts key entities, and protects downstream workflows from hallucinated actions.

### Design Principles
- **Clean & Minimal**: Visually calm, centered chat stream (~800px max width) with an ocean-teal accent (`#0D9488`).
- **Zero Distraction**: The primary focus is the conversational canvas; administrative and security telemetry is available on-demand via a slide-over sheet.
- **Reliable Guardrails**: Enforces explicit action boundaries so the model never claims external transactional execution (refunds, payments, direct database mutations).
- **Persistent & Private**: Secure long-term memory powered by Neon PostgreSQL with one-click Incognito mode for ephemeral chats.

---

## 2. Technology Stack

### Frontend
- **Framework**: React 18 + Vite 5 + TypeScript 5
- **Styling**: Tailwind CSS 3 (Custom Light `#FFFFFF` & Dark `#212121` themes, Ocean-Teal accents)
- **Icons**: Lucide React
- **Markdown & Code**: `react-markdown` with `remark-gfm` and syntax-highlighted code blocks
- **Streaming**: Server-Sent Events (SSE) reader with instant token-by-token rendering

### Backend
- **Framework**: Python 3.12+ / FastAPI
- **Validation**: Pydantic v2 schemas with automated feedback retries
- **Database ORM**: SQLAlchemy 2.0 (Async) + `asyncpg` driver + Alembic migrations
- **HTTP Client**: HTTPX for asynchronous OpenRouter API communication
- **Testing**: Pytest with in-memory SQLite and mock fixtures

### AI Engine
- **Provider**: OpenRouter API (`https://openrouter.ai/api/v1`)
- **Default Model**: `nvidia/nemotron-3-ultra-550b-a55b:free` (configurable via environment variables or UI selector)
- **Supported Models**: Nemotron 3 Ultra, Llama 3.3 70B, Gemini 2.0 Flash, Mistral 7B, DeepSeek R1

### Database & Deployment
- **Database**: Neon Serverless PostgreSQL with SSL connection pooling
- **Frontend Hosting**: Vercel (`vercel.json` SPA configuration)
- **Backend Hosting**: Render (`render.yaml` web service configuration)

---

## 3. Core Architecture & Pipeline

```
                    ┌───────────────────────────────────────────────┐
                    │            Fishy AI Web Interface             │
                    │        (Minimalist Conversational UI)         │
                    └───────────────────────┬───────────────────────┘
                                            │
                        POST /api/analyze/stream (SSE)
                                            │
                                            ▼
                    ┌───────────────────────────────────────────────┐
                    │            FastAPI Backend Engine             │
                    │   (CORS, Rate Limiting, Request ID Tracing)   │
                    └───────┬───────────────────────────────┬───────┘
                            │                               │
         Stage 1: Classification & Ingestion                │ Stage 2: Contextual Generation
                            │                               │
                            ▼                               ▼
               ┌─────────────────────────┐     ┌─────────────────────────┐
               │    OpenRouter API       │     │     OpenRouter API      │
               │  (Classifier Model)     │     │    (Response Model)     │
               └────────────┬────────────┘     └────────────┬────────────┘
                            │                               │
                            ▼                               │
               ┌─────────────────────────┐                  │
               │   Pydantic v2 Schema    │                  │
               │  Validation & Retries   │                  │
               └────────────┬────────────┘                  │
                            │                               │
                            └───────────────┬───────────────┘
                                            │
                           Stage 3: Persistence & Memory
                                            │
                                            ▼
                           ┌─────────────────────────────────┐
                           │      Neon PostgreSQL Cloud      │
                           │ (conversations, messages,       │
                           │  classification_results)        │
                           └─────────────────────────────────┘
```

### Stage 1 — Understand & Classify
When a user sends a message:
1. Inbound payload is received and validated against `IngestionRequest`.
2. The message is sent to OpenRouter requesting a strict JSON classification output.
3. The response is validated by `ClassificationResult` (Pydantic v2).
4. If malformed, automatic retry loops repair the output up to 3 times.
5. Standard categories evaluated:
   - `General inquiry`
   - `Payment issue`
   - `Billing issue`
   - `Order tracking`
   - `Technical support`
   - `Account access`
   - `Refund request`
   - `Complaint`
   - `Feature request`
   - `Greeting`
   - `Other`
6. Telemetry captured: `intent`, `confidence_score` (0.00-1.00), `risk_level` (`Low`, `Medium`, `High`, `Critical`), `priority` (`Low`, `Normal`, `High`, `Urgent`), `sentiment`, `requires_human_review`, and `extracted_entities`.

### Stage 2 — Context-Aware Response Generation
1. Stage 1 classification metadata is injected into the context window alongside the conversation history.
2. System guardrails enforce strict action boundaries (preventing false claims of financial transactions or order modifications).
3. Tokens are streamed to the client using SSE.

### Stage 3 — Conversation Persistence & Privacy
- Persistent storage of sessions, user queries, assistant replies, and classification audits in Neon PostgreSQL.
- Support for conversation creation, history retrieval, rename, archive, restore, and cascade deletion.
- **Incognito Mode**: Sessions marked incognito bypass database persistence completely.

---

## 4. Project Structure

```
.
├── backend/
│   ├── alembic/                    # Database migrations
│   │   ├── versions/
│   │   │   └── 001_initial_schema.py
│   │   └── env.py
│   ├── app/
│   │   ├── api/
│   │   │   └── routes.py           # REST endpoints & SSE streaming
│   │   ├── core/
│   │   │   └── config.py           # Application settings
│   │   ├── middleware/
│   │   │   └── request_id.py       # Distributed request ID tracing
│   │   ├── models/
│   │   │   ├── base.py
│   │   │   ├── classification.py   # Classification metadata model
│   │   │   ├── conversation.py     # Conversation table model
│   │   │   └── message.py          # Message history model
│   │   ├── schemas/
│   │   │   ├── conversation.py     # Pydantic schemas for conversations
│   │   │   └── ingestion.py        # Pydantic schemas for firewall
│   │   ├── services/
│   │   │   ├── classification_service.py # Stage 1 ingestion logic
│   │   │   ├── conversation_service.py   # Stage 3 database operations
│   │   │   ├── openrouter_service.py     # OpenRouter client & catalog
│   │   │   └── response_service.py       # Stage 2 generation logic
│   │   ├── database.py             # Neon connection pool & session factory
│   │   └── main.py                 # FastAPI application factory
│   ├── tests/
│   │   ├── conftest.py             # In-memory SQLite fixtures
│   │   ├── test_classification.py  # Stage 1 unit tests
│   │   ├── test_conversations.py   # Stage 3 CRUD & incognito tests
│   │   ├── test_health.py          # Health & model catalog tests
│   │   └── test_responses.py       # Stage 2 generation tests
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend-react/
│   ├── public/
│   │   ├── favicon.svg             # Geometric fish favicon
│   │   └── logo.svg                # Fishy AI emblem
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   │   ├── ChatMessage.tsx     # Message item with markdown & actions
│   │   │   │   ├── CodeBlock.tsx       # Syntax highlighter with copy button
│   │   │   │   ├── MessageComposer.tsx # Auto-expanding input & model pill
│   │   │   │   └── WelcomeScreen.tsx   # ChatGPT-style hero & prompt chips
│   │   │   ├── intelligence/
│   │   │   │   └── IntelligenceDetails.tsx # Slide-over inspection drawer
│   │   │   ├── settings/
│   │   │   │   └── SettingsDialog.tsx  # Multi-tab settings modal
│   │   │   ├── sidebar/
│   │   │   │   ├── AppSidebar.tsx      # Date-grouped collapsible sidebar
│   │   │   │   ├── ArchivedChatsModal.tsx
│   │   │   │   └── SearchModal.tsx
│   │   │   └── ui/
│   │   │       ├── Badge.tsx
│   │   │       ├── Button.tsx
│   │   │       ├── FishyLogo.tsx       # Reusable geometric fish logo
│   │   │       ├── Modal.tsx
│   │   │       └── Skeleton.tsx
│   │   ├── contexts/
│   │   │   ├── ChatContext.tsx     # State management & SSE streaming
│   │   │   └── ThemeContext.tsx    # Light/dark mode persistence
│   │   ├── pages/
│   │   │   └── ChatPage.tsx        # Main application layout
│   │   ├── services/
│   │   │   └── api.ts              # Backend API & SSE reader
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript interfaces
│   │   ├── index.css               # Tailwind directives & design tokens
│   │   ├── main.tsx                # React entry point
│   │   └── vite-env.d.ts
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── render.yaml                     # Render backend deployment spec
├── vercel.json                     # Vercel frontend deployment spec
└── README.md
```

---

## 5. Quickstart Guide

### Prerequisites
- Node.js 18+ and npm
- Python 3.12+
- OpenRouter API key
- Neon PostgreSQL connection string

### 1. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements-dev.txt

# Configure environment
cp .env.example .env
# Fill in OPENROUTER_API_KEY and DATABASE_URL in .env

# Run migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend-react

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

The application is now accessible at `http://localhost:5173`.

---

## 6. Automated Testing

Run the comprehensive backend pytest suite:
```bash
cd backend
python -m pytest -v
```

Run the frontend TypeScript and production bundle check:
```bash
cd frontend-react
npm run build
```

---

## 7. Deployment Guide

### Deploy Backend to Render
1. Connect your repository to [Render](https://render.com).
2. Create a new **Web Service** using `render.yaml` or manually configure:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt && alembic upgrade head`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
3. Add the required Environment Variables in Render:
   - `OPENROUTER_API_KEY`
   - `DATABASE_URL` (Neon PostgreSQL async connection string)
   - `ALLOWED_ORIGINS` (e.g. `https://your-fishy-ai.vercel.app`)

### Deploy Frontend to Vercel
1. Connect your repository to [Vercel](https://vercel.com).
2. Configure project settings:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend-react`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_URL`: Your Render backend URL (e.g. `https://fishy-ai-backend.onrender.com`)

---

## 8. License & Credits

Built with precision for enterprise conversational AI workflows. Inspired by the ProHireNetworks workshop reference architecture and evolved into a production-grade conversational experience.
