"""Agentic tool-calling loops, one per provider SDK family.

Each runner is an async generator that drives a multi-turn loop: ask the
model (with the FMP tools from ``tools.py``) -> if it requests tool calls,
execute them and feed the results back -> repeat until the model returns a
final answer, which is streamed out.

All runners yield the same normalized event dicts so ``chat_service`` can
serialize them uniformly:
    {"tool_call": {"name": str, "arguments": dict}}   # model asked for a tool
    {"tool_result": {"name": str, "ok": bool}}        # tool finished
    {"token": str}                                     # final answer text
    {"error": str}                                     # fatal

Tool-resolution turns are non-streamed (uniform + robust across the three
SDKs); the final answer is chunked to keep a streaming feel. Swapping in true
token streaming later is local to each runner.
"""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any, AsyncIterator, Dict, List, Optional

from services.chat import tools

logger = logging.getLogger(__name__)

# Safety bound on tool round-trips before we force a final answer.
MAX_ITERATIONS = 5
# Jarvis CFO: building a Workspace report takes more rounds (plan, data reads,
# then one call per section), so build mode gets a larger budget.
BUILD_MAX_ITERATIONS = 14

# Providers whose SDK is OpenAI-compatible and share one runner.
_OPENAI_FAMILY = {"openai", "moonshot", "deepseek", "ollama"}


def _chunk(text: str, size: int = 48) -> List[str]:
    """Split text on word boundaries into ~``size``-char pieces for streaming feel."""
    if not text:
        return []
    out: List[str] = []
    buf = ""
    for word in text.split(" "):
        candidate = f"{buf} {word}".strip()
        if len(candidate) >= size:
            out.append(candidate + " ")
            buf = ""
        else:
            buf = candidate
    if buf:
        out.append(buf)
    return out


def _ok(result_json: str) -> bool:
    try:
        return "error" not in json.loads(result_json)
    except Exception:
        return True


# --------------------------------------------------------------------------- #
# OpenAI-compatible (OpenAI, Moonshot, DeepSeek)
# --------------------------------------------------------------------------- #

async def run_openai_agent(
    client: Any,
    system_prompt: str,
    history: List[Dict[str, str]],
    api_model_name: str,
    tool_names: Optional[List[str]] = None,
    max_iterations: int = MAX_ITERATIONS,
) -> AsyncIterator[Dict[str, Any]]:
    msgs: List[Dict[str, Any]] = [{"role": "system", "content": system_prompt}]
    msgs.extend({"role": m["role"], "content": m["content"]} for m in history)
    openai_tools = tools.to_openai_tools(tool_names)

    for _ in range(max_iterations):
        resp = await client.chat.completions.create(
            model=api_model_name,
            messages=msgs,
            tools=openai_tools,
            tool_choice="auto",
        )
        choice = resp.choices[0].message
        tool_calls = choice.tool_calls or []

        if not tool_calls:
            for piece in _chunk(choice.content or ""):
                yield {"token": piece}
            return

        msgs.append({
            "role": "assistant",
            "content": choice.content or "",
            "tool_calls": [
                {
                    "id": tc.id,
                    "type": "function",
                    "function": {
                        "name": tc.function.name,
                        "arguments": tc.function.arguments,
                    },
                }
                for tc in tool_calls
            ],
        })
        for tc in tool_calls:
            name = tc.function.name
            try:
                args = json.loads(tc.function.arguments or "{}")
            except json.JSONDecodeError:
                args = {}
            yield {"tool_call": {"name": name, "arguments": args}}
            result = tools.execute_tool(name, args)
            msgs.append({"role": "tool", "tool_call_id": tc.id, "content": result})
            yield {"tool_result": {"name": name, "ok": _ok(result)}}

    # Jarvis CFO: out of rounds. Ask once more with tools switched off, so the
    # user gets an answer from what was gathered instead of only an error.
    try:
        resp = await client.chat.completions.create(
            model=api_model_name,
            messages=msgs,
            tools=openai_tools,
            tool_choice="none",
        )
        text = resp.choices[0].message.content or ""
    except Exception as exc:  # noqa: BLE001 - report, do not crash the stream
        logger.warning("[AGENT] final answer after tool budget failed: %s", exc)
        text = ""
    if text.strip():
        for piece in _chunk(text):
            yield {"token": piece}
        return
    yield {"error": "Agent stopped after too many tool calls."}


# --------------------------------------------------------------------------- #
# Gemini (google-genai)
# --------------------------------------------------------------------------- #

async def run_gemini_agent(
    client: Any,
    system_prompt: str,
    history: List[Dict[str, str]],
    api_model_name: str,
    tool_names: Optional[List[str]] = None,
    max_iterations: int = MAX_ITERATIONS,
) -> AsyncIterator[Dict[str, Any]]:
    from google.genai import types

    loop = asyncio.get_running_loop()
    gem_tools = [types.Tool(function_declarations=tools.to_gemini_declarations(tool_names))]
    config = types.GenerateContentConfig(
        system_instruction=system_prompt,
        tools=gem_tools,
    )

    contents: List[Any] = [
        types.Content(
            role=("model" if m["role"] == "assistant" else "user"),
            parts=[types.Part(text=m["content"])],
        )
        for m in history
    ]

    for _ in range(max_iterations):
        def _call():
            return client.models.generate_content(
                model=api_model_name, contents=contents, config=config
            )

        resp = await loop.run_in_executor(None, _call)
        candidate = resp.candidates[0] if resp.candidates else None
        parts = (candidate.content.parts if candidate and candidate.content else []) or []
        fcalls = [p.function_call for p in parts if getattr(p, "function_call", None)]

        if not fcalls:
            text = getattr(resp, "text", None) or "".join(
                getattr(p, "text", "") or "" for p in parts
            )
            for piece in _chunk(text):
                yield {"token": piece}
            return

        contents.append(candidate.content)
        response_parts = []
        for fc in fcalls:
            name = fc.name
            args = dict(fc.args) if fc.args else {}
            yield {"tool_call": {"name": name, "arguments": args}}
            result = tools.execute_tool(name, args)
            response_parts.append(
                types.Part.from_function_response(
                    name=name, response={"result": json.loads(result)}
                )
            )
            yield {"tool_result": {"name": name, "ok": _ok(result)}}
        contents.append(types.Content(role="user", parts=response_parts))

    yield {"error": "Agent stopped after too many tool calls."}


# --------------------------------------------------------------------------- #
# Anthropic
# --------------------------------------------------------------------------- #

async def run_anthropic_agent(
    client: Any,
    system_prompt: str,
    history: List[Dict[str, str]],
    api_model_name: str,
    tool_names: Optional[List[str]] = None,
    max_iterations: int = MAX_ITERATIONS,
) -> AsyncIterator[Dict[str, Any]]:
    anthro_tools = tools.to_anthropic_tools(tool_names)
    msgs: List[Dict[str, Any]] = [
        {"role": m["role"], "content": m["content"]} for m in history
    ]

    for _ in range(max_iterations):
        resp = await client.messages.create(
            model=api_model_name,
            max_tokens=4096,
            system=system_prompt,
            messages=msgs,
            tools=anthro_tools,
        )
        tool_uses = [b for b in resp.content if getattr(b, "type", None) == "tool_use"]

        if not tool_uses:
            text = "".join(
                b.text for b in resp.content if getattr(b, "type", None) == "text"
            )
            for piece in _chunk(text):
                yield {"token": piece}
            return

        # Echo the assistant turn (with tool_use blocks) back verbatim.
        msgs.append({"role": "assistant", "content": resp.content})
        tool_results = []
        for tu in tool_uses:
            args = tu.input if isinstance(tu.input, dict) else {}
            yield {"tool_call": {"name": tu.name, "arguments": args}}
            result = tools.execute_tool(tu.name, args)
            tool_results.append({
                "type": "tool_result",
                "tool_use_id": tu.id,
                "content": result,
            })
            yield {"tool_result": {"name": tu.name, "ok": _ok(result)}}
        msgs.append({"role": "user", "content": tool_results})

    yield {"error": "Agent stopped after too many tool calls."}


# --------------------------------------------------------------------------- #
# Plan CLIs (Claude Code / Codex): tools through a text protocol
# --------------------------------------------------------------------------- #

_CLI_PROTOCOL = """## Tools
You can call tools. To call one or more tools, reply with ONLY tool-call blocks and nothing else, one per tool:
<tool_call>{"name": "tool_name", "arguments": {"arg": "value"}}</tool_call>
You will then receive the results and may call more tools. Independent calls can go in the same reply.
When you have everything you need, reply with the final answer as plain text and no <tool_call> block.
Only use the tools listed below, with exactly their argument names.

"""


def _cli_tool_help(tool_names: Optional[List[str]]) -> str:
    lines = []
    for t in tools.to_anthropic_tools(tool_names):
        schema = json.dumps(t.get("input_schema", {}).get("properties", {}), separators=(",", ":"))
        req = t.get("input_schema", {}).get("required", [])
        lines.append(f"- {t['name']}: {t.get('description', '')} arguments={schema} required={req}")
    return "\n".join(lines)


def _parse_cli_calls(text: str) -> List[Dict[str, Any]]:
    import re

    calls: List[Dict[str, Any]] = []
    for raw in re.findall(r"<tool_call>(.*?)</tool_call>", text, flags=re.DOTALL):
        try:
            data = json.loads(raw.strip())
        except json.JSONDecodeError:
            continue
        if isinstance(data, dict) and isinstance(data.get("name"), str):
            args = data.get("arguments")
            calls.append({"name": data["name"], "arguments": args if isinstance(args, dict) else {}})
    return calls


async def run_cli_agent(
    provider: str,
    api_model_name: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    tool_names: Optional[List[str]] = None,
    max_iterations: int = MAX_ITERATIONS,
) -> AsyncIterator[Dict[str, Any]]:
    """Tool loop for the plan CLIs, which have no native tool-calling API here."""
    from services.chat import cli_provider

    full_system = system_prompt + "\n\n" + _CLI_PROTOCOL + _cli_tool_help(tool_names)
    msgs: List[Dict[str, str]] = [dict(m) for m in history]

    for turn in range(max_iterations + 1):
        final_turn = turn == max_iterations
        system = full_system + (
            "\n\nTool budget used up: answer now in plain text, with no tool calls." if final_turn else ""
        )
        text = await asyncio.to_thread(cli_provider._run, provider, system, msgs, api_model_name)
        calls = [] if final_turn else _parse_cli_calls(text)
        if not calls:
            import re

            answer = re.sub(r"<tool_call>.*?</tool_call>", "", text, flags=re.DOTALL).strip()
            for piece in _chunk(answer or text):
                yield {"token": piece}
            return
        results = []
        for call in calls:
            name, args = call["name"], call["arguments"]
            yield {"tool_call": {"name": name, "arguments": args}}
            result = await asyncio.to_thread(tools.execute_tool, name, args)
            results.append(f"Result of {name}: {result}")
            yield {"tool_result": {"name": name, "ok": _ok(result)}}
        msgs.append({"role": "assistant", "content": text})
        msgs.append({"role": "user", "content": "Tool results:\n" + "\n".join(results)})
    yield {"error": "Agent stopped after too many tool calls."}


# --------------------------------------------------------------------------- #
# Dispatch
# --------------------------------------------------------------------------- #

def _client_for(provider: str) -> Any:
    """Reuse each provider module's existing client factory."""
    if provider == "openai":
        from services.chat.openai_provider import _get_client
    elif provider == "moonshot":
        from services.chat.moonshot_provider import _get_client
    elif provider == "deepseek":
        from services.chat.deepseek_provider import _get_client
    elif provider == "gemini":
        from services.chat.gemini_provider import _get_client
    elif provider == "anthropic":
        from services.chat.anthropic_provider import _get_client
    elif provider == "ollama":
        from services.chat.ollama_provider import _get_client
    else:
        raise ValueError(f"No agent client for provider: {provider}")
    return _get_client()


async def run_agent(
    provider: str,
    api_model_name: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    tool_names: Optional[List[str]] = None,
    max_iterations: int = MAX_ITERATIONS,
) -> AsyncIterator[Dict[str, Any]]:
    """Dispatch to the correct provider runner and relay its event stream."""
    if provider in ("claude_cli", "codex_cli"):
        async for event in run_cli_agent(
            provider, api_model_name, system_prompt, history, tool_names, max_iterations
        ):
            yield event
        return
    client = _client_for(provider)
    if provider in _OPENAI_FAMILY:
        runner = run_openai_agent
    elif provider == "gemini":
        runner = run_gemini_agent
    elif provider == "anthropic":
        runner = run_anthropic_agent
    else:
        raise ValueError(f"No agent runner for provider: {provider}")

    async for event in runner(
        client, system_prompt, history, api_model_name, tool_names, max_iterations
    ):
        yield event
