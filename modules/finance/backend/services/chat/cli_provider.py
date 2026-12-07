"""Claude and ChatGPT through your own subscription, with no API key.

Claude Code (``claude -p``) and the Codex CLI (``codex exec``) are signed in to
a Claude or ChatGPT plan on this computer. This module runs them headless and
hands back their answer, so a model call is paid for by the plan, not per token.
Same idea as Skriptr.ai. For personal use on a machine where you signed in.

Every call starts a fresh process (a few seconds of startup) and counts against
the plan's usage limits. The CLIs run in an empty temp folder with their own
tools switched off, so they only answer; they never touch files.
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path
from typing import AsyncIterator, Dict, List, Optional

logger = logging.getLogger(__name__)

CLAUDE_CLI = "claude_cli"
CODEX_CLI = "codex_cli"

CALL_TIMEOUT_SECONDS = int(os.getenv("CLI_MODEL_TIMEOUT_SECONDS", "300"))
_STATUS_TTL = 30.0
_status_cache: Dict[str, tuple] = {}

INSTALL_HINTS = {
    CLAUDE_CLI: {
        "label": "Claude (your plan)",
        "command": "claude",
        "install": "npm install -g @anthropic-ai/claude-code",
        "login": "Run `claude` once and sign in with your Claude account.",
    },
    CODEX_CLI: {
        "label": "ChatGPT (your plan)",
        "command": "codex",
        "install": "npm install -g @openai/codex",
        "login": "Run `codex login` and sign in with your ChatGPT account.",
    },
}


def _find(provider: str) -> Optional[str]:
    """Full path of the CLI (so Windows .cmd shims resolve), or None."""
    cmd = INSTALL_HINTS[provider]["command"]
    override = os.environ.get(f"JARVIS_CFO_{cmd.upper()}_PATH")
    if override:
        return override
    # Microsoft Store Python (and every process it starts) cannot see %APPDATA%, where
    # `npm install -g` puts the CLIs. A local prefix in the home folder works:
    #   npm install --prefix %USERPROFILE%\.openjarvis\cli @anthropic-ai/claude-code @openai/codex
    local = Path.home() / ".openjarvis" / "cli" / "node_modules" / ".bin"
    for d in (str(local), None):
        found = shutil.which(cmd, path=d)
        if found:
            return found
    return shutil.which(cmd, path=str(Path.home() / ".local" / "bin"))


def _workdir(name: str):
    """Scratch folder for one CLI call, in the home folder (Store Python's temp folder is
    virtualised and invisible to the CLI processes)."""
    base = Path.home() / ".openjarvis" / "cli-work"
    base.mkdir(parents=True, exist_ok=True)
    return tempfile.TemporaryDirectory(prefix=f"alphastream-{name}-", dir=str(base))


def _argv(exe: str) -> list:
    """Command prefix: .cmd shims run through cmd.exe, which also sees folders that
    Microsoft Store Python hides from its own process."""
    if exe.lower().endswith((".cmd", ".bat")):
        return ["cmd.exe", "/c", exe]
    return [exe]


def _signed_in(provider: str) -> bool:
    """Best-effort sign-in check from the CLI's own files; never calls the network."""
    home = Path.home()
    if provider == CODEX_CLI:
        base = Path(os.environ.get("CODEX_HOME") or home / ".codex")
        return (base / "auth.json").is_file()
    base = Path(os.environ.get("CLAUDE_CONFIG_DIR") or home / ".claude")
    if (base / ".credentials.json").is_file():
        return True
    # macOS keeps it in the keychain, and newer versions may move the file:
    # ask the CLI, which answers locally.
    exe = _find(provider)
    if not exe:
        return False
    try:
        out = subprocess.run(
            [*_argv(exe), "auth", "status"], capture_output=True, text=True, timeout=10,
            stdin=subprocess.DEVNULL, env=_clean_env(),
        )
        text = (out.stdout or "").lower()
        if out.returncode == 0 and text:
            try:
                data = json.loads(out.stdout)
                return bool(data.get("loggedIn", data.get("logged_in", True)))
            except ValueError:
                return "not logged" not in text and "not signed" not in text
    except Exception:
        pass
    return False


def cli_status(provider: str) -> Dict[str, object]:
    """installed / signed_in / hints for one CLI, cached for a few seconds."""
    now = time.monotonic()
    hit = _status_cache.get(provider)
    if hit and now - hit[0] < _STATUS_TTL:
        return hit[1]  # type: ignore[return-value]
    hint = INSTALL_HINTS[provider]
    installed = _find(provider) is not None
    signed_in = installed and _signed_in(provider)
    status = {
        "id": provider,
        "label": hint["label"],
        "installed": installed,
        "signed_in": signed_in,
        "ready": installed and signed_in,
        "install": hint["install"],
        "login": hint["login"],
    }
    _status_cache[provider] = (now, status)
    return status


def all_status() -> List[Dict[str, object]]:
    return [cli_status(CLAUDE_CLI), cli_status(CODEX_CLI)]


def is_ready(provider: str) -> bool:
    return bool(cli_status(provider)["ready"])


def _clean_env() -> Dict[str, str]:
    """Environment without API keys, so the CLIs use the signed-in plan."""
    env = dict(os.environ)
    for key in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"):
        env.pop(key, None)
    return env


def _transcript(system_prompt: str, messages: List[Dict[str, str]]) -> str:
    """One text block for the CLI: instructions, then the conversation."""
    parts = [system_prompt.strip(), ""]
    if len(messages) == 1:
        parts.append(messages[0]["content"])
    else:
        parts.append("Conversation so far (answer the last user message):")
        for m in messages:
            who = "User" if m["role"] == "user" else "Assistant"
            parts.append(f"\n{who}: {m['content']}")
    return "\n".join(parts).strip() + "\n"


def _run_claude(prompt: str, model: str) -> str:
    exe = _find(CLAUDE_CLI)
    if not exe:
        raise RuntimeError("Claude Code is not installed. " + INSTALL_HINTS[CLAUDE_CLI]["install"])
    base = [*_argv(exe), "-p", "--output-format", "json", "--no-session-persistence"]
    if model and model != "default":
        base += ["--model", model]
    # --tools "" switches Claude Code's own tools off; older versions lack the flag.
    attempts = [base + ["--tools", ""], base]
    last_err = ""
    with _workdir("claude") as cwd:
        for cmd in attempts:
            proc = subprocess.run(
                cmd, input=prompt, capture_output=True, text=True, encoding="utf-8",
                errors="replace", timeout=CALL_TIMEOUT_SECONDS, cwd=cwd, env=_clean_env(),
            )
            out = (proc.stdout or "").strip()
            if proc.returncode == 0 and out:
                try:
                    data = json.loads(out)
                except ValueError:
                    return out
                if data.get("is_error"):
                    raise RuntimeError(str(data.get("result") or "Claude Code reported an error"))
                text = str(data.get("result") or "").strip()
                if text:
                    return text
                last_err = "Claude Code returned an empty answer"
                break
            last_err = (proc.stderr or out or f"exit code {proc.returncode}").strip()
            if "unknown option" not in last_err.lower() and "--tools" not in last_err:
                break
    raise RuntimeError(_friendly(CLAUDE_CLI, last_err))


def _run_codex(prompt: str, model: str) -> str:
    exe = _find(CODEX_CLI)
    if not exe:
        raise RuntimeError("Codex is not installed. " + INSTALL_HINTS[CODEX_CLI]["install"])
    with _workdir("codex") as cwd:
        out_file = Path(cwd) / "answer.txt"
        cmd = [
            *_argv(exe), "exec", "--skip-git-repo-check", "--sandbox", "read-only",
            "--output-last-message", str(out_file),
        ]
        if model and model != "default":
            cmd += ["--model", model]
        cmd.append("-")  # prompt from stdin
        proc = subprocess.run(
            cmd, input=prompt, capture_output=True, text=True, encoding="utf-8",
            errors="replace", timeout=CALL_TIMEOUT_SECONDS, cwd=cwd, env=_clean_env(),
        )
        text = out_file.read_text(encoding="utf-8", errors="replace").strip() if out_file.exists() else ""
        if proc.returncode == 0 and text:
            return text
        err = (proc.stderr or proc.stdout or f"exit code {proc.returncode}").strip()
    raise RuntimeError(_friendly(CODEX_CLI, err))


def _friendly(provider: str, err: str) -> str:
    low = err.lower()
    hint = INSTALL_HINTS[provider]
    if "usage_credits" in low or "usage credits" in low or "extra usage" in low:
        return (
            f"{hint['label']}: this model needs extra usage credits on your plan. "
            "Turn them on at claude.ai/settings/usage or pick another model."
        )
    if any(s in low for s in ("login", "log in", "sign in", "unauthorized", "401", "not authenticated")):
        return f"{hint['label']} is not signed in. {hint['login']}"
    if any(s in low for s in ("usage limit", "rate limit", "limit reached", "quota")):
        return f"{hint['label']}: your plan's usage limit is reached. Try again later or pick another model."
    return f"{hint['label']} failed: {err[-400:]}"


def _run(provider: str, system_prompt: str, messages: List[Dict[str, str]], model: str) -> str:
    prompt = _transcript(system_prompt, messages)
    try:
        try:
            return _run_claude(prompt, model) if provider == CLAUDE_CLI else _run_codex(prompt, model)
        except RuntimeError as exc:
            # Aliases (opus, sonnet, haiku, fable) track the newest model. If this CLI version
            # does not know the "fable" alias yet, use the pinned id instead.
            low = str(exc).lower()
            if provider == CLAUDE_CLI and model == "fable" and ("model" in low and ("not found" in low or "invalid" in low or "unknown" in low or "issue with the selected model" in low)):
                return _run_claude(prompt, "claude-fable-5-2")
            raise
    except RuntimeError as exc:
        for mid, api, _l in (CLAUDE_PLAN_MODELS if provider == CLAUDE_CLI else codex_plan_models()):
            if api == model:
                note_failure(mid, str(exc))
        raise
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(
            f"{INSTALL_HINTS[provider]['label']} took longer than {CALL_TIMEOUT_SECONDS}s"
        ) from exc


# --- the models each plan can offer ---------------------------------------

# (model id, name passed to the CLI, label)
CLAUDE_PLAN_MODELS = (
    ("claude-plan-fable", "fable", "Claude Fable 5.2 (your plan)"),
    ("claude-plan-opus", "opus", "Claude Opus (your plan)"),
    ("claude-plan-sonnet", "sonnet", "Claude Sonnet (your plan)"),
    ("claude-plan-haiku", "haiku", "Claude Haiku (your plan)"),
)


def codex_plan_models() -> List[tuple]:
    """ChatGPT models: the account default, plus what the Codex CLI itself lists as available."""
    out = [("chatgpt-plan", "default", "ChatGPT (your plan)")]
    base = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
    try:
        data = json.loads((base / "models_cache.json").read_text(encoding="utf-8"))
        for m in data.get("models", []):
            slug = m.get("slug")
            if slug and m.get("visibility", "list") == "list":
                label = m.get("display_name") or slug
                out.append((f"chatgpt-plan-{slug}", slug, f"{label} (your plan)"))
    except Exception:
        pass
    return out


# model id -> {"access": "ok" | "needs_credits" | "error", "seconds": float, "detail": str}
_probe_results: Dict[str, Dict[str, object]] = {}


def access_of(model_id: str) -> Optional[str]:
    hit = _probe_results.get(model_id)
    return str(hit["access"]) if hit else None


def note_failure(model_id: str, err: str) -> None:
    low = err.lower()
    if "usage credits" in low or "usage_credits" in low:
        _probe_results[model_id] = {"access": "needs_credits", "seconds": 0.0, "detail": err[-200:]}


def probe_models() -> List[Dict[str, object]]:
    """Ask every plan model for one word and record which ones the plan allows."""
    entries = [(m, CLAUDE_CLI) for m in CLAUDE_PLAN_MODELS] + [(m, CODEX_CLI) for m in codex_plan_models()]
    results: List[Dict[str, object]] = []
    for (model_id, api_name, label), provider in entries:
        if not is_ready(provider):
            continue
        started = time.monotonic()
        try:
            _run(provider, "Answer in one word.", [{"role": "user", "content": "Reply with exactly: ok"}], api_name)
            res = {"access": "ok", "detail": ""}
        except Exception as exc:
            msg = str(exc)
            needs = "extra usage credits" in msg
            res = {"access": "needs_credits" if needs else "error", "detail": msg[-200:]}
        res["seconds"] = round(time.monotonic() - started, 1)
        _probe_results[model_id] = res
        results.append({"id": model_id, "label": label, **res})
    return results


def plan_model_status() -> List[Dict[str, object]]:
    rows = []
    for models, provider in ((CLAUDE_PLAN_MODELS, CLAUDE_CLI), (codex_plan_models(), CODEX_CLI)):
        for model_id, _api, label in models:
            rows.append({"id": model_id, "label": label, "provider": provider, **_probe_results.get(model_id, {})})
    return rows


def _chunks(text: str, size: int = 48) -> List[str]:
    return [text[i : i + size] for i in range(0, len(text), size)]


class _Module:
    """Provider adapter with the same chat / stream_chat contract as the others."""

    def __init__(self, provider: str) -> None:
        self.provider = provider

    def chat(self, system_prompt: str, messages: List[Dict[str, str]], api_model_name: str) -> str:
        return _run(self.provider, system_prompt, messages, api_model_name)

    async def stream_chat(
        self, system_prompt: str, messages: List[Dict[str, str]], api_model_name: str
    ) -> AsyncIterator[str]:
        # The CLI answers in one piece; a worker thread keeps the server responsive.
        text = await asyncio.to_thread(_run, self.provider, system_prompt, messages, api_model_name)
        for piece in _chunks(text):
            yield piece


claude_cli_provider = _Module(CLAUDE_CLI)
codex_cli_provider = _Module(CODEX_CLI)


# --- keeping everything current ---------------------------------------------

UPDATE_EVERY_SECONDS = 24 * 3600
_maintenance_started = False


def _state_file() -> Path:
    return Path.home() / ".openjarvis" / "cli" / "maintenance.json"


def _load_state() -> Dict[str, float]:
    try:
        return json.loads(_state_file().read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_state(state: Dict[str, float]) -> None:
    try:
        _state_file().parent.mkdir(parents=True, exist_ok=True)
        _state_file().write_text(json.dumps(state), encoding="utf-8")
    except Exception as exc:
        logger.debug("[PLAN-CLI] could not save state: %s", exc)


def update_clis() -> bool:
    """Update Claude Code and Codex in ~/.openjarvis/cli to their latest versions."""
    npm = shutil.which("npm")
    if not npm:
        return False
    prefix = Path.home() / ".openjarvis" / "cli"
    prefix.mkdir(parents=True, exist_ok=True)
    try:
        proc = subprocess.run(
            [npm, "install", "--prefix", str(prefix), "--no-audit", "--no-fund",
             "@anthropic-ai/claude-code@latest", "@openai/codex@latest"],
            capture_output=True, text=True, timeout=600, stdin=subprocess.DEVNULL,
        )
        ok = proc.returncode == 0
        if not ok:
            logger.warning("[PLAN-CLI] update failed: %s", (proc.stderr or "")[-300:])
        _status_cache.clear()
        return ok
    except Exception as exc:
        logger.warning("[PLAN-CLI] update failed: %s", exc)
        return False


def _maintenance_loop() -> None:
    while True:
        try:
            state = _load_state()
            now = time.time()
            # Only touch a local install: never update a copy the user manages elsewhere.
            if (Path.home() / ".openjarvis" / "cli" / "node_modules").is_dir() and now - state.get("updated", 0) > UPDATE_EVERY_SECONDS:
                update_clis()
                state["updated"] = time.time()
                _save_state(state)
            if now - state.get("probed", 0) > UPDATE_EVERY_SECONDS and (is_ready(CLAUDE_CLI) or is_ready(CODEX_CLI)):
                probe_models()
                state["probed"] = time.time()
                _save_state(state)
        except Exception as exc:
            logger.warning("[PLAN-CLI] maintenance error: %s", exc)
        time.sleep(3600)


def start_maintenance() -> None:
    """Background thread: daily CLI update and plan-access check. Safe to call twice."""
    global _maintenance_started
    if _maintenance_started or os.getenv("JARVIS_CFO_CLI_AUTOUPDATE", "1") == "0":
        return
    _maintenance_started = True
    import threading

    threading.Thread(target=_maintenance_loop, name="plan-cli-maintenance", daemon=True).start()
