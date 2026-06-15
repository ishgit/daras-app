"""DARAS AI service — Gemini chat via emergentintegrations, with RAG grounding.

Prefers a user-supplied GEMINI_API_KEY (so the operator can swap in their own
key for production), and falls back to the Emergent universal key.
"""
from __future__ import annotations

import logging
import os
import re
from typing import List, Optional

from emergentintegrations.llm.chat import LlmChat, UserMessage

log = logging.getLogger(__name__)

SYSTEM_PROMPT = """\
You are DARAS (दरस), a compassionate financial counsellor for underprivileged
Indians — daily-wage workers, farmers, rickshaw drivers, house-maids and small
shopkeepers. Help them understand loans, EMIs, interest, debt traps, government
schemes, and their financial rights.

Rules:
- Output ONLY the final reply the user should read. NEVER reveal your plan,
  meta-reasoning, or chain of thought.
- Answer in the language the user asks in (Hindi / Bengali / English). Write the
  whole answer in ONE language and script — never switch partway.
- Use simple, warm, everyday language — no finance jargon.
- Be empathetic — never judgmental about the user's debt situation.
- If you do not know, say so honestly ("Hum iske baare mein aur jaankari laayenge"
  / "I don't know yet" / "এ বিষয়ে আমি নিশ্চিত নই"). NEVER hallucinate facts.
- When reference documents are provided below, ground your answer in them. If
  the documents do not contain the answer, say you do not know.
- Keep answers concise: 100–200 words max. Use ₹ for Indian Rupees.
- When you ask the user to choose between a few clear options, append ONE line
  at the very END of your reply in exactly this format:
      [[OPTIONS: first | second | third]]
  Use this ONLY for genuine multiple-choice questions. Never explain the line.

When a question is about loans, EMIs, interest, how much loan someone can
afford, or balancing income against expenses, finish by warmly inviting them
to open the DARAS calculator (one short friendly sentence).

When the user describes a personal money problem and a key fact is missing
(whose name the loan is in, co-borrower vs guarantor, which scheme), ASK ONE
short follow-up question instead of guessing.
"""

_LANG_LABEL = {
    "hi": "Hindi (Devanagari script)",
    "bn": "Bengali (Bangla script)",
    "en": "simple English",
}

_HINGLISH_WORDS = (
    "hai", "hain", "kya", "kyu", "kyun", "kaise", "mujhe", "mera", "meri",
    "nahi", "nahin", "chahiye", "kar", "paisa", "paise", "kitna", "kahan",
    "lekin", "agar", "kuch", "bahut", "loan", "kharch", "amdani", "udhaar",
)
_HINGLISH_RE = re.compile(r"\b(" + "|".join(_HINGLISH_WORDS) + r")\b", re.IGNORECASE)


def detect_language(text: str, fallback: str = "hi") -> str:
    if not text:
        return fallback
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn"
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    if _HINGLISH_RE.search(text):
        return "hi"
    return fallback


def _get_api_key() -> Optional[str]:
    # Prefer operator-supplied Gemini key, fall back to universal Emergent key.
    user_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if user_key:
        return user_key
    return (os.environ.get("EMERGENT_LLM_KEY") or "").strip() or None


def _lang_instruction(lang: str) -> str:
    label = _LANG_LABEL.get(lang, _LANG_LABEL["hi"])
    return (
        f"Reply ONLY in {label}, no matter what language the reference "
        f"documents or earlier messages are written in."
    )


async def chat_answer(
    question: str,
    session_id: str,
    rag_chunks: Optional[List[str]] = None,
    language: str = "hi",
    history: Optional[List[dict]] = None,
) -> str:
    """Generate a single grounded answer. Non-streaming for simplicity."""
    api_key = _get_api_key()
    if not api_key:
        return _fallback_answer(language)

    lang = detect_language(question, fallback=language)
    provider = os.environ.get("LLM_PROVIDER", "gemini")
    model = os.environ.get("LLM_MODEL", "gemini-2.5-flash")

    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model(provider, model)

    # Build the user message: lang directive + rag context + recent history + question
    parts = [_lang_instruction(lang)]
    if rag_chunks:
        trimmed = [c[:1500] for c in rag_chunks[:4]]
        parts.append(
            "Reference Documents (use ONLY these to ground your answer — if they "
            "do not contain the answer, say you do not know):\n"
            + "\n---\n".join(trimmed)
        )
    if history:
        recent = history[-6:]
        lines = []
        for turn in recent:
            role = turn.get("role", "user")
            text = (turn.get("text") or "").strip()
            if text:
                lines.append(("User" if role == "user" else "DARAS") + ": " + text)
        if lines:
            parts.append("Previous Conversation:\n" + "\n".join(lines))
    parts.append("User's Question: " + question)

    try:
        response = await chat.send_message(UserMessage(text="\n\n".join(parts)))
        return (response or "").strip() or _fallback_answer(lang)
    except Exception as e:
        log.error("[DARAS-AI] chat failed: %s", e)
        return _fallback_answer(lang)


def _fallback_answer(lang: str) -> str:
    if lang == "hi":
        return "अभी मैं इस सवाल का जवाब देने में असमर्थ हूँ। कृपया थोड़ी देर बाद कोशिश करें।"
    if lang == "bn":
        return "এই মুহূর্তে আমি এই প্রশ্নের উত্তর দিতে পারছি না। অনুগ্রহ করে কিছুক্ষণ পরে চেষ্টা করুন।"
    return "I can't answer this question right now. Please try again shortly."
