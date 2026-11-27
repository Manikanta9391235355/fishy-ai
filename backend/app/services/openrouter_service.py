import json
import logging
from typing import Any, AsyncIterator, Dict, List, Optional
import httpx
from app.config import (
    OPENROUTER_API_KEY,
    OPENROUTER_BASE_URL,
    OPENROUTER_MODEL,
    OPENROUTER_CLASSIFIER_MODEL,
    OPENROUTER_RESPONSE_MODEL,
)

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 45.0
MAX_TRANSIENT_RETRIES = 3

DEFAULT_MODEL_CATALOG = [
    {
        "id": "nvidia/nemotron-3-ultra-550b-a55b:free",
        "name": "Nvidia Nemotron 3 Ultra (Free)",
        "description": "Powerful 550B MoE model optimized for enterprise reasoning and structured tasks.",
        "context_length": 4096,
        "is_free": True,
    },
    {
        "id": "meta-llama/llama-3.3-70b-instruct:free",
        "name": "Llama 3.3 70B Instruct (Free)",
        "description": "State-of-the-art open model with high natural reasoning and coding capability.",
        "context_length": 131072,
        "is_free": True,
    },
    {
        "id": "google/gemini-2.0-flash-exp:free",
        "name": "Gemini 2.0 Flash (Free)",
        "description": "Ultra-fast multimodal model with rapid response times and structured understanding.",
        "context_length": 1048576,
        "is_free": True,
    },
    {
        "id": "mistralai/mistral-7b-instruct:free",
        "name": "Mistral 7B Instruct (Free)",
        "description": "Compact, reliable, and fast instruction-following model.",
        "context_length": 32768,
        "is_free": True,
    },
    {
        "id": "deepseek/deepseek-r1:free",
        "name": "DeepSeek R1 Reasoning (Free)",
        "description": "Specialized reasoning model with deep step-by-step problem-solving abilities.",
        "context_length": 65536,
        "is_free": True,
    },
]


class OpenRouterError(Exception):
    """Custom exception for OpenRouter API failures."""
    def __init__(self, message: str, status_code: int = 502, error_type: str = "openrouter_error"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_type = error_type


class OpenRouterService:
    def __init__(self):
        self.base_url = OPENROUTER_BASE_URL.rstrip("/")
        self.api_key = OPENROUTER_API_KEY
        self.default_model = OPENROUTER_MODEL
        self.classifier_model = OPENROUTER_CLASSIFIER_MODEL or OPENROUTER_MODEL
        self.response_model = OPENROUTER_RESPONSE_MODEL or OPENROUTER_MODEL

    def _get_headers(self) -> Dict[str, str]:
        if not self.api_key:
            raise OpenRouterError(
                "OPENROUTER_API_KEY is not configured in backend environment.",
                status_code=500,
                error_type="missing_api_key",
            )
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://fishy.ai",
            "X-Title": "Fishy AI",
        }

    def get_available_models(self) -> List[Dict[str, Any]]:
        """Return configured model options for the user interface."""
        models = list(DEFAULT_MODEL_CATALOG)
        # Ensure the configured default model is in the list
        model_ids = {m["id"] for m in models}
        if self.default_model and self.default_model not in model_ids:
            models.insert(0, {
                "id": self.default_model,
                "name": self.default_model.split("/")[-1].replace("-", " ").title(),
                "description": "Configured environment model.",
                "context_length": 8192,
                "is_free": ":free" in self.default_model,
            })
        return models

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.2,
        max_tokens: int = 1500,
        response_format: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Execute chat completion with automatic retries for transient HTTP errors.
        """
        chosen_model = model or self.default_model
        endpoint = f"{self.base_url}/chat/completions"
        payload = {
            "model": chosen_model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if response_format:
            payload["response_format"] = response_format

        headers = self._get_headers()

        last_error = None
        for attempt in range(1, MAX_TRANSIENT_RETRIES + 1):
            try:
                async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
                    response = await client.post(endpoint, headers=headers, json=payload)

                    if response.status_code == 200:
                        return response.json()

                    if response.status_code == 429:
                        raise OpenRouterError(
                            "OpenRouter rate limit reached. Please wait a moment before trying again.",
                            status_code=429,
                            error_type="rate_limited",
                        )

                    if response.status_code == 402:
                        raise OpenRouterError(
                            "OpenRouter account has insufficient credits.",
                            status_code=402,
                            error_type="insufficient_credits",
                        )

                    if response.status_code in (404, 400):
                        err_body = response.text
                        logger.error(f"OpenRouter client error {response.status_code}: {err_body}")
                        raise OpenRouterError(
                            f"Model '{chosen_model}' is unavailable or requested invalid parameters.",
                            status_code=502,
                            error_type="model_unavailable",
                        )

                    logger.warning(
                        f"OpenRouter attempt {attempt} failed with status {response.status_code}: {response.text}"
                    )
                    last_error = OpenRouterError(
                        f"OpenRouter upstream server returned status {response.status_code}.",
                        status_code=502,
                        error_type="upstream_error",
                    )

            except httpx.TimeoutException as exc:
                logger.warning(f"OpenRouter timeout on attempt {attempt}: {exc}")
                last_error = OpenRouterError(
                    "Request to OpenRouter timed out. The model may be experiencing high load.",
                    status_code=504,
                    error_type="timeout",
                )
            except httpx.RequestError as exc:
                logger.warning(f"OpenRouter network error on attempt {attempt}: {exc}")
                last_error = OpenRouterError(
                    f"Network error communicating with OpenRouter: {exc}",
                    status_code=502,
                    error_type="network_error",
                )

        if last_error:
            raise last_error
        raise OpenRouterError("Failed to communicate with OpenRouter after retries.", status_code=502)

    async def stream_chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.3,
        max_tokens: int = 1500,
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Stream chat completion tokens via SSE chunks from OpenRouter.
        """
        chosen_model = model or self.response_model
        endpoint = f"{self.base_url}/chat/completions"
        payload = {
            "model": chosen_model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True,
        }
        headers = self._get_headers()

        async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
            async with client.stream("POST", endpoint, headers=headers, json=payload) as response:
                if response.status_code != 200:
                    body = await response.aread()
                    err_msg = f"OpenRouter streaming failed with status {response.status_code}: {body.decode(errors='replace')}"
                    logger.error(err_msg)
                    if response.status_code == 429:
                        raise OpenRouterError("OpenRouter rate limit reached.", status_code=429)
                    if response.status_code == 402:
                        raise OpenRouterError("OpenRouter account insufficient credits.", status_code=402)
                    raise OpenRouterError("Upstream model failed to stream response.", status_code=502)

                async for line in response.aiter_lines():
                    clean_line = line.strip()
                    if not clean_line or clean_line.startswith(":"):
                        continue
                    if clean_line.startswith("data: "):
                        data_str = clean_line[6:].strip()
                        if data_str == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            yield chunk
                        except json.JSONDecodeError:
                            continue
