"""Ollama AI provider for local LLM inference."""

import logging
import os
import time
from typing import List, Optional

import httpx

# Load Ollama URL from environment with sensible default
# Can be overridden by OLLAMA_BASE_URL environment variable
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

logger = logging.getLogger(__name__)


class OllamaService:
    """Service for interacting with local Ollama instance."""

    def __init__(self, base_url: str = None, model: str = "llama3.2"):
        base_url = base_url or OLLAMA_BASE_URL
        self.base_url = base_url
        self.model = model
        self.timeout = 120.0  # 2 minutes for generation

    async def is_available(self) -> bool:
        """Check if Ollama is running and accessible."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/api/tags")
                return response.status_code == 200
        except Exception as e:
            logger.debug(f"Ollama not available: {e}")
            return False

    async def list_models(self) -> list[str]:
        """List available models in Ollama."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.base_url}/api/tags")
                if response.status_code == 200:
                    data = response.json()
                    return [m["name"] for m in data.get("models", [])]
        except Exception as e:
            logger.error(f"Failed to list Ollama models: {e}")
        return []

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
        temperature: float = 0.7,
    ) -> dict:
        """
        Generate text using Ollama.

        Returns dict with:
            - response: The generated text
            - model: Model used
            - generation_time_ms: Time taken
            - prompt_tokens: Estimated input tokens
            - completion_tokens: Estimated output tokens
        """
        start_time = time.time()

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json={
                        "model": self.model,
                        "messages": messages,
                        "stream": False,
                        "options": {
                            "temperature": temperature,
                            "num_predict": max_tokens,
                        },
                    },
                )
                response.raise_for_status()
                data = response.json()

                generation_time = int((time.time() - start_time) * 1000)

                return {
                    "response": data.get("message", {}).get("content", ""),
                    "model": self.model,
                    "generation_time_ms": generation_time,
                    "prompt_tokens": data.get("prompt_eval_count", 0),
                    "completion_tokens": data.get("eval_count", 0),
                }

        except httpx.ConnectError as e:
            logger.error("Ollama connection failed - is the service running?")
            raise OllamaError(
                "Ollama service not running. Start with: ollama serve"
            ) from e
        except httpx.TimeoutException as e:
            logger.error("Ollama request timed out")
            raise OllamaError(
                "Request timed out - model may be too slow or prompt too long"
            ) from e
        except Exception as e:
            logger.error(f"Ollama error: {e}")
            raise OllamaError(f"Generation failed: {str(e)}") from e

    async def chat(
        self,
        messages: List[dict],
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
        temperature: float = 0.7,
    ) -> dict:
        """
        Multi-turn chat using Ollama's /api/chat endpoint.

        Args:
            messages: List of {"role": "user"|"assistant", "content": "..."} dicts
            system_prompt: Optional system message prepended to messages
            max_tokens: Max tokens to generate
            temperature: Sampling temperature

        Returns dict with:
            - response: The generated text
            - model: Model used
            - generation_time_ms: Time taken
            - prompt_tokens: Estimated input tokens
            - completion_tokens: Estimated output tokens
        """
        start_time = time.time()

        chat_messages = []
        if system_prompt:
            chat_messages.append({"role": "system", "content": system_prompt})
        chat_messages.extend(messages)

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json={
                        "model": self.model,
                        "messages": chat_messages,
                        "stream": False,
                        "options": {
                            "temperature": temperature,
                            "num_predict": max_tokens,
                        },
                    },
                )
                response.raise_for_status()
                data = response.json()

                generation_time = int((time.time() - start_time) * 1000)

                return {
                    "response": data.get("message", {}).get("content", ""),
                    "model": self.model,
                    "generation_time_ms": generation_time,
                    "prompt_tokens": data.get("prompt_eval_count", 0),
                    "completion_tokens": data.get("eval_count", 0),
                }

        except httpx.ConnectError as e:
            logger.error("Ollama connection failed - is the service running?")
            raise OllamaError(
                "Ollama service not running. Start with: ollama serve"
            ) from e
        except httpx.TimeoutException as e:
            logger.error("Ollama request timed out")
            raise OllamaError(
                "Request timed out - model may be too slow or prompt too long"
            ) from e
        except Exception as e:
            logger.error(f"Ollama error: {e}")
            raise OllamaError(f"Generation failed: {str(e)}") from e


class OllamaError(Exception):
    """Exception for Ollama-related errors."""

    pass


# Singleton instance with default config
_default_service: Optional[OllamaService] = None


def get_ollama_service(base_url: str = None, model: str = None) -> OllamaService:
    """Get or create Ollama service instance."""
    global _default_service

    # Use environment variables or defaults
    base_url = base_url or OLLAMA_BASE_URL
    model = model or os.getenv("OLLAMA_MODEL", "llama3.2")

    if (
        _default_service is None
        or _default_service.base_url != base_url
        or _default_service.model != model
    ):
        _default_service = OllamaService(base_url=base_url, model=model)

    return _default_service
