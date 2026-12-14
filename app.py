"""Single-service invitation website and private Telegram report API."""
import hashlib
import hmac
import os
import time
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field, field_validator

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
INVITE_PIN = os.getenv("INVITE_PIN", "").strip()
ADMIN_CHAT_ID = os.getenv("ADMIN_CHAT_ID", "1958732682").strip()
TELEGRAM_API = f"https://api.telegram.org/bot{BOT_TOKEN}" if BOT_TOKEN else ""


class UnlockRequest(BaseModel):
    pin: str = Field(min_length=4, max_length=4)


class InvitationSubmission(BaseModel):
    answers: list[str] = Field(min_length=4, max_length=4)
    meeting_date: str = Field(min_length=1, max_length=20)
    meeting_time: str = Field(min_length=1, max_length=10)
    meeting_place: str = Field(min_length=1, max_length=180)
    submitted_at: str = Field(default="", max_length=64)
    started_at: str = Field(default="", max_length=64)

    @field_validator("answers")
    @classmethod
    def validate_answers(cls, values: list[str]) -> list[str]:
        cleaned = [str(value).strip() for value in values]
        if any(not value or len(value) > 500 for value in cleaned):
            raise ValueError("Javoblar bo‘sh yoki juda uzun.")
        return cleaned


@asynccontextmanager
async def lifespan(application: FastAPI):
    application.state.telegram_client = httpx.AsyncClient(
        timeout=httpx.Timeout(20.0, connect=10.0)
    )
    yield
    await application.state.telegram_client.aclose()


app = FastAPI(title="Private Invitation", version="3.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://bektoshev2005-cell.github.io", "http://localhost:8000"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={})


@app.get("/api/health")
async def health():
    return {
        "ok": True,
        "telegram_configured": bool(BOT_TOKEN),
        "recipient_configured": bool(ADMIN_CHAT_ID),
        "pin_configured": len(INVITE_PIN) == 4 and INVITE_PIN.isdigit(),
    }


def sign_session_token(timestamp: int | None = None) -> str:
    ts = int(timestamp or time.time())
    signature = hmac.new(
        BOT_TOKEN.encode(), f"invite:{ts}".encode(), hashlib.sha256
    ).hexdigest()
    return f"{ts}.{signature}"


def valid_session_token(token: str) -> bool:
    if not BOT_TOKEN or not token:
        return False
    try:
        raw_ts, signature = token.split(".", 1)
        ts = int(raw_ts)
    except (ValueError, TypeError):
        return False
    now = int(time.time())
    if ts > now + 60 or now - ts > 6 * 60 * 60:
        return False
    expected = sign_session_token(ts).split(".", 1)[1]
    return hmac.compare_digest(signature, expected)


@app.post("/api/unlock")
async def unlock(data: UnlockRequest):
    if not BOT_TOKEN or len(INVITE_PIN) != 4 or not INVITE_PIN.isdigit():
        raise HTTPException(status_code=503, detail="Taklifnoma serverda hali sozlanmagan.")
    if not hmac.compare_digest(data.pin, INVITE_PIN):
        raise HTTPException(status_code=401, detail="Kod noto‘g‘ri. Yana bir urinib ko‘r.")
    return {"ok": True, "session_token": sign_session_token()}


def make_report(data: InvitationSubmission) -> str:
    labels = [
        "Taklifga javob",
        "Uchrashuv uslubi",
        "Uchrashuv rejasi",
        "Qo‘shimcha fikr",
    ]
    rows = [
        "💌 SENGA ATALGAN TAKLIFNOMA — JAVOBLAR",
        "━━━━━━━━━━━━━━━━━━━━",
        f"🕰 Yuborilgan vaqt: {data.submitted_at or 'Qayd etilmadi'}",
        "",
    ]
    rows.extend(f"{i}. {labels[i-1]}: {answer}" for i, answer in enumerate(data.answers, 1))
    rows.extend([
        "",
        "📅 UCHRASHUV",
        f"🗓 Sana: {data.meeting_date}",
        f"🕒 Vaqt: {data.meeting_time}",
        f"📍 Joy: {data.meeting_place}",
        "",
        "♡ Taklifnoma orqali yuborildi.",
    ])
    return "\n".join(rows)


@app.post("/api/answers")
async def submit_answers(data: InvitationSubmission, request: Request):
    if not BOT_TOKEN or not ADMIN_CHAT_ID:
        raise HTTPException(status_code=503, detail="Telegram xizmati serverda sozlanmagan.")
    authorization = request.headers.get("authorization", "")
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    if not valid_session_token(token):
        raise HTTPException(status_code=401, detail="Avval taklifnomani maxfiy kod bilan ochish kerak.")
    report = make_report(data)
    try:
        response = await request.app.state.telegram_client.post(
            f"{TELEGRAM_API}/sendMessage",
            json={"chat_id": ADMIN_CHAT_ID, "text": report},
        )
        response.raise_for_status()
        result = response.json()
        if not result.get("ok"):
            raise RuntimeError(result.get("description", "Telegram API xatosi"))
    except (httpx.HTTPError, ValueError, RuntimeError) as exc:
        print(f"Telegram delivery failed: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Telegramga yuborilmadi. Birozdan keyin qayta urinib ko‘r.",
        ) from exc
    return {"ok": True, "message": "Telegramga yuborildi."}
