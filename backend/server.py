"""DARAS backend — FastAPI app.

Endpoints (all under /api):
  auth:   POST /auth/register, /auth/login, GET /auth/me
  content: GET /learn, GET /learn/{slug}, GET /schemes, GET /schemes/{slug}, GET /categories
  calculator: POST /calculator/run
  chat:   POST /chat                     (RAG-grounded, optional auth)
  admin:  POST /admin/login, GET /admin/stats, GET /admin/chat-logs,
          GET /admin/users, POST /admin/reindex
  health: GET / and GET /health
"""
from __future__ import annotations

import asyncio
import logging
import os
import time
import uuid
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from ai import chat_answer, detect_language  # noqa: E402
from auth import (  # noqa: E402
    admin_required,
    current_user_optional,
    current_user_required,
    hash_password,
    make_token,
    verify_password,
)
from calculator import (  # noqa: E402
    calc_cross_check,
    calc_kul_jama,
    run_calculator,
    summarize_existing_loans,
    validate_affordability,
)
from catalog import (  # noqa: E402
    CATEGORIES,
    LEARN_TOPICS,
    SCHEMES,
    excerpt,
    get_scheme,
    get_topic,
    load_body,
)
from rag import get_engine  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
log = logging.getLogger("daras")

# ---------------------------------------------------------------------------
# Mongo
# ---------------------------------------------------------------------------
mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
db_name = os.environ.get("DB_NAME", "daras_db")
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

app = FastAPI(title="DARAS API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static (logo)
static_dir = ROOT_DIR / "static"
if static_dir.exists():
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


# ---------------------------------------------------------------------------
# Simple per-IP rate limiter for /chat (in-memory; resets on restart)
# ---------------------------------------------------------------------------
_chat_buckets: dict[str, deque] = {}
CHAT_RATE_LIMIT = 30  # requests
CHAT_RATE_WINDOW = 60  # seconds


def _check_rate_limit(key: str) -> bool:
    now = time.time()
    bucket = _chat_buckets.setdefault(key, deque())
    while bucket and now - bucket[0] > CHAT_RATE_WINDOW:
        bucket.popleft()
    if len(bucket) >= CHAT_RATE_LIMIT:
        return False
    bucket.append(now)
    return True


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1, max_length=80)
    language: str = Field(default="hi")


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class AdminLoginIn(BaseModel):
    email: EmailStr
    password: str


class CalcLoanIn(BaseModel):
    amount: float = 0
    tenure_months: int = 0
    interest_rate: Optional[float] = None
    monthly_payment: Optional[float] = None
    total_return: Optional[float] = None
    remaining: Optional[float] = None


class CalcIn(BaseModel):
    income: float
    expenses: float
    loan_amount: float
    interest_rate: float
    tenure_months: int
    remaining: Optional[float] = None
    actual_monthly_emi: Optional[float] = None
    existing_loans: List[CalcLoanIn] = Field(default_factory=list)


class ChatTurn(BaseModel):
    role: str
    text: str


class ChatIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="hi")
    session_id: Optional[str] = None
    history: List[ChatTurn] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Startup — index KB, seed admin
# ---------------------------------------------------------------------------
@app.on_event("startup")
async def on_startup() -> None:
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.chat_logs.create_index([("created_at", -1)])

    # Seed admin if missing
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@daras.in").strip().lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "daras-admin-2026")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "_id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "DARAS Admin",
            "role": "admin",
            "language": "en",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        log.info("[DARAS] Seeded admin user %s", admin_email)

    # Index KB on a background thread so startup doesn't block
    loop = asyncio.get_event_loop()
    loop.run_in_executor(None, get_engine().index)


@app.on_event("shutdown")
async def on_shutdown() -> None:
    client.close()


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
@app.get("/api/")
async def root():
    return {"app": "DARAS API", "version": "1.0.0", "status": "ok"}


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "rag": get_engine().stats(),
        "time": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/logo")
async def logo():
    logo_path = static_dir / "Logo.webp"
    if logo_path.exists():
        return FileResponse(str(logo_path), media_type="image/webp")
    raise HTTPException(404)


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
def _user_public(u: dict) -> dict:
    return {
        "id": u["_id"],
        "email": u["email"],
        "name": u.get("name", ""),
        "role": u.get("role", "user"),
        "language": u.get("language", "hi"),
    }


@app.post("/api/auth/register")
async def auth_register(data: RegisterIn):
    email = data.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    uid = str(uuid.uuid4())
    await db.users.insert_one({
        "_id": uid,
        "email": email,
        "name": data.name.strip(),
        "language": data.language,
        "password_hash": hash_password(data.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    user = await db.users.find_one({"_id": uid}, {"password_hash": 0})
    return {"token": make_token(uid, "user"), "user": _user_public(user)}


@app.post("/api/auth/login")
async def auth_login(data: LoginIn):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"token": make_token(user["_id"], user.get("role", "user")), "user": _user_public(user)}


@app.get("/api/auth/me")
async def auth_me(payload: dict = Depends(current_user_required)):
    user = await db.users.find_one({"_id": payload["sub"]}, {"password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user": _user_public(user)}


# ---------------------------------------------------------------------------
# Content — Learn + Schemes
# ---------------------------------------------------------------------------
@app.get("/api/categories")
async def list_categories():
    return {"categories": CATEGORIES}


@app.get("/api/learn")
async def list_learn(language: str = "en"):
    items = []
    for t in LEARN_TOPICS:
        items.append({
            "slug": t["slug"],
            "icon": t["icon"],
            "color": t["color"],
            "title": t["title"].get(language) or t["title"]["en"],
            "summary": t["summary"].get(language) or t["summary"]["en"],
        })
    return {"items": items, "language": language}


@app.get("/api/learn/{slug}")
async def get_learn(slug: str, language: str = "en"):
    topic = get_topic(slug)
    if not topic:
        raise HTTPException(404, "Topic not found")
    content = load_body(slug, language)
    if not content:
        raise HTTPException(404, "Content not available")
    return {
        "slug": slug,
        "icon": topic["icon"],
        "color": topic["color"],
        "title": topic["title"].get(language) or topic["title"]["en"],
        "summary": topic["summary"].get(language) or topic["summary"]["en"],
        "body": content["body"],
        "language_resolved": content["language_resolved"],
    }


@app.get("/api/schemes")
async def list_schemes(language: str = "en", category: Optional[str] = None):
    items = []
    for s in SCHEMES:
        if category and category != "all" and s["category"] != category:
            continue
        body = load_body(s["slug"], language)
        items.append({
            "slug": s["slug"],
            "category": s["category"],
            "icon": s["icon"],
            "color": s["color"],
            "title": s["title"].get(language) or s["title"]["en"],
            "summary": s["summary"].get(language) or s["summary"]["en"],
            "excerpt": excerpt(body["body"]) if body else "",
        })
    return {"items": items, "language": language, "category": category or "all"}


@app.get("/api/schemes/{slug}")
async def get_scheme_detail(slug: str, language: str = "en"):
    s = get_scheme(slug)
    if not s:
        raise HTTPException(404, "Scheme not found")
    content = load_body(slug, language)
    if not content:
        raise HTTPException(404, "Content not available")
    return {
        "slug": slug,
        "category": s["category"],
        "icon": s["icon"],
        "color": s["color"],
        "title": s["title"].get(language) or s["title"]["en"],
        "summary": s["summary"].get(language) or s["summary"]["en"],
        "body": content["body"],
        "language_resolved": content["language_resolved"],
    }


# ---------------------------------------------------------------------------
# Calculator — wraps the EXACT formulas in calculator.py
# ---------------------------------------------------------------------------
@app.post("/api/calculator/run")
async def calculator_run(
    data: CalcIn,
    payload: Optional[dict] = Depends(current_user_optional),
):
    existing = [loan.model_dump() for loan in data.existing_loans]
    summary = summarize_existing_loans(existing)
    affordability = validate_affordability(max(data.income - data.expenses, 0), existing)

    result = run_calculator(
        income=data.income,
        expenses=data.expenses,
        loan=data.loan_amount,
        rate=data.interest_rate,
        months=data.tenure_months,
        remaining=data.remaining,
        actual_monthly_emi=data.actual_monthly_emi,
    )

    kul_jama = calc_kul_jama(
        monthly_savings=result["monthly_savings"],
        new_tenure_months=data.tenure_months,
        loans_summary=summary,
    )
    cross_check = calc_cross_check(
        kul_jama=kul_jama,
        new_loan_interest=result["total_interest"],
        new_loan_principal=result["emi_principal"],
    )

    record = {
        "_id": str(uuid.uuid4()),
        "user_id": payload["sub"] if payload else None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "input": data.model_dump(),
        "result": result,
        "summary": summary,
        "affordability": affordability,
        "kul_jama": kul_jama,
        "cross_check": cross_check,
    }
    await db.calc_runs.insert_one(record)

    return {
        "result": result,
        "summary": summary,
        "affordability": affordability,
        "kul_jama": kul_jama,
        "cross_check": cross_check,
    }


# ---------------------------------------------------------------------------
# Chat — RAG + Gemini
# ---------------------------------------------------------------------------
def _is_unsafe_topic(_text: str) -> bool:
    return False  # placeholder — extend with content moderation if needed


@app.post("/api/chat")
async def chat(
    data: ChatIn,
    request: Request,
    payload: Optional[dict] = Depends(current_user_optional),
):
    ip = request.client.host if request.client else "anon"
    if not _check_rate_limit(ip):
        raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")

    session_id = data.session_id or str(uuid.uuid4())

    # Detect language from the actual question (script-based) — falls back to UI choice.
    effective_lang = detect_language(data.question, fallback=data.language)

    # Retrieve relevant KB chunks (multilingual embeddings)
    engine = get_engine()
    hits = engine.search(data.question, n=4, language=effective_lang)
    rag_chunks = [h["text"] for h in hits]
    sources = [
        {
            "topic": h["meta"].get("topic"),
            "lang": h["meta"].get("lang"),
            "title": h["meta"].get("title") or h["meta"].get("topic"),
            "score": round(h["score"], 3),
        }
        for h in hits
    ]

    # Generate answer
    answer = await chat_answer(
        question=data.question,
        session_id=session_id,
        rag_chunks=rag_chunks,
        language=effective_lang,
        history=[t.model_dump() for t in data.history],
    )

    log_doc = {
        "_id": str(uuid.uuid4()),
        "session_id": session_id,
        "user_id": payload["sub"] if payload else None,
        "ip": ip,
        "question": data.question,
        "answer": answer,
        "language": effective_lang,
        "rag_used": bool(rag_chunks),
        "sources": sources,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.chat_logs.insert_one(log_doc)

    return {
        "answer": answer,
        "language": effective_lang,
        "session_id": session_id,
        "sources": sources,
        "rag_used": bool(rag_chunks),
    }


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------
@app.post("/api/admin/login")
async def admin_login(data: AdminLoginIn):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not an admin account")
    return {"token": make_token(user["_id"], "admin"), "user": _user_public(user)}


@app.get("/api/admin/stats")
async def admin_stats(_: dict = Depends(admin_required)):
    users_count = await db.users.count_documents({"role": "user"})
    chats_count = await db.chat_logs.count_documents({})
    calcs_count = await db.calc_runs.count_documents({})

    # Last 7 days chats by day
    pipeline = [
        {"$group": {"_id": {"$substr": ["$created_at", 0, 10]}, "n": {"$sum": 1}}},
        {"$sort": {"_id": -1}},
        {"$limit": 7},
    ]
    daily = await db.chat_logs.aggregate(pipeline).to_list(7)
    return {
        "users": users_count,
        "chats": chats_count,
        "calculator_runs": calcs_count,
        "rag": get_engine().stats(),
        "daily_chats": [{"date": d["_id"], "count": d["n"]} for d in daily],
    }


@app.get("/api/admin/chat-logs")
async def admin_chat_logs(
    _: dict = Depends(admin_required),
    limit: int = 50,
    skip: int = 0,
):
    cursor = db.chat_logs.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(min(limit, 200))
    items = await cursor.to_list(length=limit)
    total = await db.chat_logs.count_documents({})
    return {"items": items, "total": total}


@app.get("/api/admin/users")
async def admin_users(_: dict = Depends(admin_required), limit: int = 100):
    cursor = db.users.find({}, {"password_hash": 0}).sort("created_at", -1).limit(min(limit, 500))
    items = await cursor.to_list(length=limit)
    out = []
    for u in items:
        out.append({
            "id": u["_id"],
            "email": u["email"],
            "name": u.get("name", ""),
            "role": u.get("role", "user"),
            "language": u.get("language", "hi"),
            "created_at": u.get("created_at"),
        })
    return {"items": out, "total": await db.users.count_documents({})}


@app.post("/api/admin/reindex")
async def admin_reindex(_: dict = Depends(admin_required)):
    loop = asyncio.get_event_loop()
    n = await loop.run_in_executor(None, get_engine().index)
    return {"indexed_chunks": n, "stats": get_engine().stats()}
