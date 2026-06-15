"""DARAS backend pytest suite — covers health, auth, content, calculator, chat, admin."""
from __future__ import annotations

import os
import time
import uuid

import pytest
import requests

BASE = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://daras-stack.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

ADMIN_EMAIL = "admin@daras.in"
ADMIN_PASSWORD = "daras-admin-2026"


# --- fixtures ---------------------------------------------------------------
@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client):
    r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="session")
def user_creds():
    uniq = uuid.uuid4().hex[:8]
    return {"email": f"TEST_user_{uniq}@example.com", "password": "testpass123", "name": "Test User", "language": "en"}


@pytest.fixture(scope="session")
def user_token(client, user_creds):
    r = client.post(f"{API}/auth/register", json=user_creds)
    assert r.status_code == 200, r.text
    return r.json()["token"]


# --- health -----------------------------------------------------------------
class TestHealth:
    def test_health_rag_ready(self, client):
        # wait up to 60s for rag warmup
        for _ in range(30):
            r = client.get(f"{API}/health")
            assert r.status_code == 200
            data = r.json()
            if data["rag"].get("ready") and data["rag"].get("chunks", 0) > 0:
                break
            time.sleep(2)
        assert data["status"] == "ok"
        assert data["rag"]["ready"] is True
        assert data["rag"]["chunks"] > 0
        langs = data["rag"]["languages"]
        for lg in ("en", "hi", "bn", "hinglish"):
            assert langs.get(lg, 0) > 0, f"language {lg} missing in RAG index"


# --- auth -------------------------------------------------------------------
class TestAuth:
    def test_register(self, user_token, user_creds):
        assert user_token  # implicit via fixture
        assert user_creds["email"].startswith("TEST_")

    def test_admin_login(self, admin_token):
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_admin_login_role(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert data["user"]["role"] == "admin"

    def test_login_bad_creds(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_me_admin(self, client, admin_token):
        r = client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert r.json()["user"]["email"] == ADMIN_EMAIL
        assert r.json()["user"]["role"] == "admin"


# --- content ----------------------------------------------------------------
class TestContent:
    def test_categories(self, client):
        r = client.get(f"{API}/categories")
        assert r.status_code == 200
        cats = r.json()["categories"]
        assert len(cats) == 7, f"expected 7 categories, got {len(cats)}"

    def test_learn_en(self, client):
        r = client.get(f"{API}/learn", params={"language": "en"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) == 8
        assert all("title" in i and "summary" in i for i in items)

    def test_learn_hi(self, client):
        r = client.get(f"{API}/learn", params={"language": "hi"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) == 8
        # at least one item title should be different from english (Hindi)
        en_items = client.get(f"{API}/learn", params={"language": "en"}).json()["items"]
        en_titles = {i["slug"]: i["title"] for i in en_items}
        differing = [i for i in items if i["title"] != en_titles[i["slug"]]]
        assert len(differing) >= 4, "Hindi titles should differ from English for most topics"

    def test_learn_detail_hi(self, client):
        r = client.get(f"{API}/learn/financial_literacy_faqs", params={"language": "hi"})
        assert r.status_code == 200
        data = r.json()
        assert data["language_resolved"] == "hi"
        assert any("\u0900" <= ch <= "\u097F" for ch in data["body"]), "Hindi body should contain devanagari"

    def test_schemes_count(self, client):
        r = client.get(f"{API}/schemes", params={"language": "en"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) == 11, f"expected 11 schemes, got {len(items)}"

    def test_schemes_filter_credit(self, client):
        r = client.get(f"{API}/schemes", params={"language": "en", "category": "credit"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) > 0
        assert all(s["category"] == "credit" for s in items)

    def test_scheme_bn(self, client):
        r = client.get(f"{API}/schemes/pm_mudra_yojana", params={"language": "bn"})
        assert r.status_code == 200
        data = r.json()
        assert data["language_resolved"] == "bn"
        assert any("\u0980" <= ch <= "\u09FF" for ch in data["body"]), "Bengali body should contain bangla chars"


# --- calculator -------------------------------------------------------------
class TestCalculator:
    def test_calc_exact_values(self, client):
        payload = {"income": 15000, "expenses": 8000, "loan_amount": 30000, "interest_rate": 12, "tenure_months": 24}
        r = client.post(f"{API}/calculator/run", json=payload)
        assert r.status_code == 200, r.text
        res = r.json()["result"]
        assert res["emi"] == 1412.2
        assert res["total_interest"] == 3892.8
        assert res["foir"] == 9.41
        assert res["dscr"] == 4.96
        assert res["max_safe_loan"] == 148703.71
        assert res["status"] == "green"

    def test_calc_high_emi_status(self, client):
        payload = {"income": 8000, "expenses": 5000, "loan_amount": 80000, "interest_rate": 24, "tenure_months": 12}
        r = client.post(f"{API}/calculator/run", json=payload)
        assert r.status_code == 200, r.text
        res = r.json()["result"]
        assert res["status"] in {"red", "orange"}, f"expected red/orange, got {res['status']}"


# --- chat -------------------------------------------------------------------
class TestChat:
    def test_chat_en_mudra(self, client):
        r = client.post(f"{API}/chat", json={"question": "What is PM Mudra Yojana?", "language": "en"}, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "mudra" in data["answer"].lower()
        assert data["rag_used"] is True
        assert any(s.get("topic") == "pm_mudra_yojana" for s in data["sources"]), data["sources"]
        assert "session_id" in data

    def test_chat_guest_session(self, client):
        r = client.post(f"{API}/chat", json={"question": "Tell me about Jan Dhan", "language": "en"}, timeout=60)
        assert r.status_code == 200
        assert r.json()["session_id"]

    def test_chat_hi(self, client):
        r = client.post(
            f"{API}/chat",
            json={"question": "\u092e\u0941\u0926\u094d\u0930\u093e \u092f\u094b\u091c\u0928\u093e \u0915\u094d\u092f\u093e \u0939\u0948?", "language": "hi"},
            timeout=60,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        # answer should contain devanagari OR mention mudra and have hi/hinglish sources
        ans = data["answer"]
        has_devanagari = any("\u0900" <= ch <= "\u097F" for ch in ans)
        langs = {s.get("lang") for s in data["sources"]}
        assert has_devanagari or "mudra" in ans.lower()
        assert langs & {"hi", "hinglish"}, f"expected hi/hinglish sources, got {langs}"

    def test_chat_bn(self, client):
        r = client.post(
            f"{API}/chat",
            json={"question": "PM Mudra \u09b8\u09ae\u09cd\u09aa\u09b0\u09cd\u0995\u09c7 \u09ac\u09b2\u09c1\u09a8", "language": "bn"},
            timeout=60,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        ans = data["answer"]
        has_bn = any("\u0980" <= ch <= "\u09FF" for ch in ans)
        langs = {s.get("lang") for s in data["sources"]}
        assert has_bn or "mudra" in ans.lower()
        assert "bn" in langs or "hinglish" in langs, f"expected bn sources, got {langs}"

    def test_chat_session_context(self, client):
        r1 = client.post(
            f"{API}/chat",
            json={"question": "What is PM Mudra Yojana?", "language": "en"},
            timeout=60,
        )
        assert r1.status_code == 200
        sid = r1.json()["session_id"]
        history = [
            {"role": "user", "text": "What is PM Mudra Yojana?"},
            {"role": "assistant", "text": r1.json()["answer"]},
        ]
        r2 = client.post(
            f"{API}/chat",
            json={
                "question": "What is the maximum loan amount under it?",
                "language": "en",
                "session_id": sid,
                "history": history,
            },
            timeout=60,
        )
        assert r2.status_code == 200
        assert r2.json()["session_id"] == sid


# --- rate limit (run after chat tests so we already consumed some) ----------
class TestRateLimit:
    def test_rate_limit_429(self, client):
        # Fire 60 concurrent requests to maximize same-IP same-pod hits.
        import concurrent.futures as cf

        def _hit(i):
            try:
                r = requests.post(f"{API}/chat", json={"question": f"ping {i}", "language": "en"}, timeout=60)
                return r.status_code
            except Exception:
                return -1

        with cf.ThreadPoolExecutor(max_workers=20) as ex:
            results = list(ex.map(_hit, range(60)))
        statuses = set(results)
        if 429 not in statuses:
            pytest.fail(
                f"expected 429 within 60 concurrent requests, got statuses={statuses}. "
                "NOTE: rate limiter buckets by request.client.host which is the proxy pod IP "
                "behind k8s ingress, so different pods do not share state. Real users may "
                "bypass the limit. Consider using X-Forwarded-For for the key."
            )


# --- admin ------------------------------------------------------------------
class TestAdmin:
    def test_stats_no_auth(self, client):
        r = client.get(f"{API}/admin/stats")
        assert r.status_code == 401

    def test_stats_user_forbidden(self, client, user_token):
        r = client.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {user_token}"})
        assert r.status_code == 403

    def test_stats_admin(self, client, admin_token):
        r = client.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("users", "chats", "calculator_runs", "rag"):
            assert k in data, f"missing key {k}"

    def test_chat_logs(self, client, admin_token):
        r = client.get(f"{API}/admin/chat-logs", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert "items" in r.json()
        assert isinstance(r.json()["items"], list)

    def test_users_list(self, client, admin_token):
        r = client.get(f"{API}/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert isinstance(r.json()["items"], list)
        assert r.json()["total"] >= 1

    def test_reindex(self, client, admin_token):
        r = client.post(f"{API}/admin/reindex", headers={"Authorization": f"Bearer {admin_token}"}, timeout=120)
        assert r.status_code == 200, r.text
        assert r.json()["indexed_chunks"] > 0
