"""Model registry and provider resolution for chat routing.

Phase 4: load enabled models from persisted DB config with in-memory cache.
Falls back to static seed when DB is unavailable or lookup fails.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

DEFAULT_MODEL_ID = "gemini-flash"


def _provider_has_api_key(provider_display: str) -> bool:
    """True when the backend has credentials for this provider."""
    from config import (
        ANTHROPIC_API_KEY,
        DEEPSEEK_API_KEY,
        GEMINI_API_KEY,
        MOONSHOT_API_KEY,
        OPENAI_API_KEY,
    )

    if provider_display == "google":
        import jarvis_credentials

        return bool(jarvis_credentials.cloud_key("GEMINI_API_KEY") or GEMINI_API_KEY)
    if provider_display == "openai":
        import jarvis_credentials

        return bool(jarvis_credentials.cloud_key("OPENAI_API_KEY") or OPENAI_API_KEY)
    if provider_display == "anthropic":
        import jarvis_credentials

        return bool(jarvis_credentials.cloud_key("ANTHROPIC_API_KEY") or ANTHROPIC_API_KEY)
    if provider_display == "moonshot":
        import jarvis_credentials

        return bool(jarvis_credentials.cloud_key("MOONSHOT_API_KEY") or MOONSHOT_API_KEY)
    if provider_display == "deepseek":
        import jarvis_credentials

        return bool(jarvis_credentials.cloud_key("DEEPSEEK_API_KEY") or DEEPSEEK_API_KEY)
    if provider_display == "ollama":
        return True  # local, no key; only listed while Ollama is running
    return False


@dataclass(frozen=True)
class ModelSpec:
    """Resolved model entry used by chat_service for dispatch."""

    model_id: str
    provider: str  # internal module key: gemini | openai | anthropic
    api_model_name: str
    display_label: str
    provider_display: str  # API-facing: google | openai | anthropic
    enabled: bool = True
    visible: bool = True
    is_default: bool = False


_STATIC_MODELS: Dict[str, ModelSpec] = {
    "gemini-flash": ModelSpec(
        model_id="gemini-flash",
        provider="gemini",
        api_model_name="gemini-2.5-flash",
        display_label="Gemini 2.5 Flash",
        provider_display="google",
        enabled=True,
        visible=True,
        is_default=True,
    ),
    "gpt-4o": ModelSpec(
        model_id="gpt-4o",
        provider="openai",
        api_model_name="gpt-4o",
        display_label="GPT-4o",
        provider_display="openai",
        enabled=False,
        visible=False,
    ),
    "gpt-4o-mini": ModelSpec(
        model_id="gpt-4o-mini",
        provider="openai",
        api_model_name="gpt-4o-mini",
        display_label="GPT-4o Mini",
        provider_display="openai",
        enabled=False,
        visible=False,
    ),
    "claude-sonnet": ModelSpec(
        model_id="claude-sonnet",
        provider="anthropic",
        api_model_name="claude-sonnet-4-20250514",
        display_label="Claude Sonnet 4",
        provider_display="anthropic",
        enabled=False,
        visible=False,
    ),
    "kimi-k2": ModelSpec(
        model_id="kimi-k2",
        provider="moonshot",
        api_model_name="kimi-k2.6",
        display_label="Kimi K2.6",
        provider_display="moonshot",
        enabled=True,
        visible=True,
    ),
    "deepseek-v4-pro": ModelSpec(
        model_id="deepseek-v4-pro",
        provider="deepseek",
        api_model_name="deepseek-v4-pro",
        display_label="DeepSeek V4 Pro",
        provider_display="deepseek",
        enabled=True,
        visible=True,
    ),
}

_runtime_cache: Optional[Dict[str, ModelSpec]] = None


def invalidate_cache() -> None:
    """Clear cached DB models (call after PUT /api/ai-config)."""
    global _runtime_cache
    _runtime_cache = None


def _spec_from_row(row: Dict[str, Any]) -> ModelSpec:
    return ModelSpec(
        model_id=row["model_id"],
        provider=row["provider"],
        api_model_name=row["api_model_name"],
        display_label=row["display_label"],
        provider_display=row["provider_display"],
        enabled=bool(row.get("enabled", True)),
        visible=bool(row.get("visible", True)),
        is_default=bool(row.get("is_default", False)),
    )


# Jarvis CFO: when the catalog could not be read (for example the database
# was unreachable at startup), try again after this many seconds instead of
# keeping the built-in list until the backend restarts.
_DB_RETRY_SECONDS = 60.0
_db_failed_at: Optional[float] = None


def _load_runtime_models() -> Dict[str, ModelSpec]:
    global _runtime_cache, _db_failed_at
    if _runtime_cache is not None:
        return _runtime_cache

    models: Dict[str, ModelSpec] = dict(_STATIC_MODELS)
    if _db_failed_at is not None and time.monotonic() - _db_failed_at < _DB_RETRY_SECONDS:
        return models

    try:
        from database.ai_model_store import get_runtime_specs

        db_specs = get_runtime_specs()
        if not db_specs:
            # None means the database could not be reached: retry later.
            _db_failed_at = time.monotonic()
            return models
        models = {
            mid: _spec_from_row(row) for mid, row in db_specs.items()
        }
    except Exception as exc:
        logger.warning("[REGISTRY] DB load failed, using static fallback: %s", exc)
        _db_failed_at = time.monotonic()
        return models

    _db_failed_at = None
    _runtime_cache = models
    return models


def _local_models() -> Dict[str, ModelSpec]:
    """Models pulled in the local Ollama, found live (not stored in the DB)."""
    from services.chat.ollama_provider import MODEL_ID_PREFIX, list_local_models

    return {
        f"{MODEL_ID_PREFIX}{name}": ModelSpec(
            model_id=f"{MODEL_ID_PREFIX}{name}",
            provider="ollama",
            api_model_name=name,
            display_label=f"{name} (local)",
            provider_display="ollama",
        )
        for name in list_local_models()
    }


# Claude models offered whenever an Anthropic key is saved (Jarvis Settings >
# Cloud Models). Kept in code so they reach installs whose model catalog was
# seeded earlier; anything stored in the catalog under the same id wins.
_CLAUDE_MODELS = (
    ("claude-fable-5-2", "claude-fable-5-2", "Claude Fable 5.2"),
    ("claude-opus-5-5", "claude-opus-5-5", "Claude Opus 5.5"),
    ("claude-sonnet-5-5", "claude-sonnet-5-5", "Claude Sonnet 5.5"),
    ("claude-haiku-5-5", "claude-haiku-5-5", "Claude Haiku 5.5"),
)


def _claude_models() -> Dict[str, ModelSpec]:
    return {
        model_id: ModelSpec(
            model_id=model_id,
            provider="anthropic",
            api_model_name=api_name,
            display_label=label,
            provider_display="anthropic",
        )
        for model_id, api_name, label in _CLAUDE_MODELS
    }


def _plan_models() -> Dict[str, ModelSpec]:
    """Claude and ChatGPT through the CLIs signed in to the user's plans (no API key)."""
    from services.chat import cli_provider as cli

    specs: Dict[str, ModelSpec] = {}
    for models, provider, display in (
        (cli.CLAUDE_PLAN_MODELS, "claude_cli", "anthropic"),
        (cli.codex_plan_models(), "codex_cli", "openai"),
    ):
        for model_id, api_name, label in models:
            if cli.access_of(model_id) == "needs_credits":
                label += " - needs extra usage"
            specs[model_id] = ModelSpec(
                model_id=model_id, provider=provider, api_model_name=api_name,
                display_label=label, provider_display=display,
            )
    # Earlier ids keep working (hidden from the picker).
    for old, new in (("claude-plan", "claude-plan-sonnet"), ("chatgpt-plan", "chatgpt-plan")):
        if new in specs and old != new:
            specs[old] = ModelSpec(**{**specs[new].__dict__, "model_id": old, "visible": False})
    return specs


def _get_models() -> Dict[str, ModelSpec]:
    return {**_claude_models(), **_load_runtime_models(), **_local_models(), **_plan_models()}


class UnknownModelError(ValueError):
    """The page asked for a model id this backend does not offer."""


def resolve_model(model_id: Optional[str]) -> ModelSpec:
    """Resolve ``model_id`` to a ModelSpec.

    No id means the catalog default. Jarvis CFO: an id the catalog does not
    know is matched to a built-in model of the same name (pages that cached an
    older catalog, e.g. "kimi-k2"), and otherwise raises UnknownModelError
    instead of quietly answering with another provider.
    """
    models = _get_models()
    if model_id:
        spec = models.get(model_id)
        if spec is not None:
            return spec
        legacy = _STATIC_MODELS.get(model_id)
        if legacy is not None:
            same = next(
                (
                    m
                    for m in models.values()
                    if m.provider == legacy.provider and m.api_model_name == legacy.api_model_name
                ),
                None,
            )
            return same or legacy
        raise UnknownModelError(
            f"The model '{model_id}' is not available. Pick a model in the model menu."
        )
    default = models.get(DEFAULT_MODEL_ID)
    if default is not None:
        return default
    return _STATIC_MODELS[DEFAULT_MODEL_ID]


def get_provider_module(provider_name: str) -> Any:
    """Return the provider adapter module for ``provider_name``."""
    if provider_name == "gemini":
        from services.chat import gemini_provider

        return gemini_provider
    if provider_name == "openai":
        from services.chat import openai_provider

        return openai_provider
    if provider_name == "anthropic":
        from services.chat import anthropic_provider

        return anthropic_provider
    if provider_name == "moonshot":
        from services.chat import moonshot_provider

        return moonshot_provider
    if provider_name == "deepseek":
        from services.chat import deepseek_provider

        return deepseek_provider
    if provider_name == "ollama":
        from services.chat import ollama_provider

        return ollama_provider
    if provider_name == "claude_cli":
        from services.chat.cli_provider import claude_cli_provider

        return claude_cli_provider
    if provider_name == "codex_cli":
        from services.chat.cli_provider import codex_cli_provider

        return codex_cli_provider
    raise ValueError(f"Unknown provider: {provider_name}")


def _spec_available(spec: ModelSpec) -> bool:
    if spec.provider in ("claude_cli", "codex_cli"):
        from services.chat import cli_provider

        return cli_provider.is_ready(spec.provider)
    return _provider_has_api_key(spec.provider_display)


def list_enabled_models() -> List[Dict[str, str]]:
    """Models for composer: enabled AND visible, plus provider must have API key."""
    return [
        {
            "id": spec.model_id,
            "display_label": spec.display_label,
            "provider": spec.provider_display,
        }
        for spec in _get_models().values()
        if spec.enabled and spec.visible and _spec_available(spec)
    ]


def get_default_model_id() -> str:
    """Default model_id from catalog, or gemini-flash."""
    for spec in _get_models().values():
        if spec.is_default and spec.enabled:
            return spec.model_id
    return DEFAULT_MODEL_ID
