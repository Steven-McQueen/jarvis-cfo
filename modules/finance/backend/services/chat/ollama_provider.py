"""Local models through Ollama (http://127.0.0.1:11434 by default).

Ollama serves an OpenAI-compatible API under /v1, so this provider reuses the
``openai`` SDK like DeepSeek and Moonshot do. Nothing leaves the machine.
Models are not configured by hand: every model Ollama has pulled shows up in
the model picker as "<name> (local)", found through ``list_local_models``.
"""

from __future__ import annotations

import logging
import time
from typing import AsyncIterator, Dict, List

import requests

from config import OLLAMA_BASE_URL

logger = logging.getLogger(__name__)

MODEL_ID_PREFIX = "ollama:"
_CACHE_SECONDS = 30
_cache: Dict[str, object] = {"at": 0.0, "models": []}


def list_local_models() -> List[str]:
    """Names of the models Ollama has pulled; empty when Ollama is not running."""
    now = time.monotonic()
    if now - float(_cache["at"]) < _CACHE_SECONDS:
        return list(_cache["models"])  # type: ignore[arg-type]
    names: List[str] = []
    try:
        # Local traffic never goes through a system proxy.
        with requests.Session() as session:
            session.trust_env = False
            resp = session.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=0.8)
            resp.raise_for_status()
            names = sorted(m["name"] for m in resp.json().get("models", []) if m.get("name"))
    except Exception as exc:  # not running, not installed, or a bad answer
        logger.debug("[OLLAMA] no local models: %s", exc)
    _cache.update(at=now, models=names)
    return list(names)


def _get_client():
    try:
        from openai import AsyncOpenAI
    except ImportError as exc:
        raise RuntimeError("openai package is not installed. Run: pip install openai") from exc
    import httpx

    # Ollama ignores the key, but the SDK requires one. No system proxy for local traffic.
    return AsyncOpenAI(
        api_key="ollama",
        base_url=f"{OLLAMA_BASE_URL}/v1",
        http_client=httpx.AsyncClient(trust_env=False, timeout=httpx.Timeout(300.0, connect=5.0)),
    )


def _to_openai_messages(system_prompt: str, messages: List[Dict[str, str]]) -> list:
    out = [{"role": "system", "content": system_prompt}]
    out.extend({"role": m["role"], "content": m["content"]} for m in messages)
    return out


def chat(system_prompt: str, messages: List[Dict[str, str]], api_model_name: str) -> str:
    """Blocking single-shot completion."""
    try:
        from openai import OpenAI
    except ImportError as exc:
        raise RuntimeError("openai package is not installed. Run: pip install openai") from exc
    import httpx

    client = OpenAI(
        api_key="ollama",
        base_url=f"{OLLAMA_BASE_URL}/v1",
        http_client=httpx.Client(trust_env=False, timeout=httpx.Timeout(300.0, connect=5.0)),
    )
    response = client.chat.completions.create(
        model=api_model_name,
        messages=_to_openai_messages(system_prompt, messages),
    )
    text = (response.choices[0].message.content or "").strip()
    if not text:
        raise RuntimeError("The local model returned an empty response")
    return text


async def stream_chat(
    system_prompt: str,
    messages: List[Dict[str, str]],
    api_model_name: str,
) -> AsyncIterator[str]:
    """Yield text chunks from the local model."""
    client = _get_client()
    stream = await client.chat.completions.create(
        model=api_model_name,
        messages=_to_openai_messages(system_prompt, messages),
        stream=True,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta if chunk.choices else None
        if delta and delta.content:
            yield delta.content
