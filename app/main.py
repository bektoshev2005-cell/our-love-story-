"""Our Love Story — FastAPI application."""

from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
import time

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.config import get_settings
from app.questions import QUESTIONS, QUESTION_MAP
from app.schemas import AnswerSubmission
from app.telegram import TelegramDeliveryError, send_message


BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
settings = get_settings()
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Lightweight per-process abuse protection: five submissions per IP / ten minutes.
_RATE_WINDOW_SECONDS = 600
_RATE_LIMIT = 5
_rate_events: dict[str, deque[float]] = defaultdict(deque)


@asynccontextmanager
async def lifespan(application: FastAPI):
    timeout = httpx.Timeout(15.0, connect=5.0)
    application.state.http_client = httpx.AsyncClient(timeout=timeout)
    yield
    await application.state.http_client.aclose()


app = FastAPI(
    title="Our Love Story API",
    description="A romantic quiz that forwards consented answers to the project owner's Telegram chat.",
    version="2.0.0",
    lifespan=lifespan,
    docs_url=None if settings.environment == "production" else "/docs",
    redoc_url=None,
)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")


def _client_key(request: Request) -> str:
    # Do not trust forwarded headers unless the app is deployed behind a configured proxy.
    return request.client.host if request.client else "unknown"


def _check_rate_limit(request: Request) -> None:
    now = time.monotonic()
    key = _client_key(request)
    events = _rate_events[key]
    while events and now - events[0] > _RATE_WINDOW_SECONDS:
        events.popleft()
    if len(events) >= _RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.")
    events.append(now)


def _format_telegram_message(name: str, answers: list[dict[str, str]]) -> str:
    lines = ["💗 Our Love Story — yangi javoblar", f"Ism: {name}", ""]
    for index, item in enumerate(answers, start=1):
        question = QUESTION_MAP[item["question_id"]]
        lines.append(f"{index}. {question['text']}")
        lines.append(f"   Javob: {item['answer']}")
    return "\n".join(lines)


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_name": settings.app_name, "owner_name": "Otabek Bektoshev"},
    )


@app.get("/api/questions")
async def get_questions():
    return {"questions": QUESTIONS}


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "app": settings.app_name,
        "telegram_configured": settings.telegram_configured,
    }


@app.post("/api/answers", status_code=202)
async def submit_answers(data: AnswerSubmission, request: Request):
    _check_rate_limit(request)

    # Quietly accept honeypot submissions to avoid revealing the trap to bots.
    if data.website.strip():
        return {"ok": True, "message": "Javoblaringiz qabul qilindi."}

    if not data.consent:
        raise HTTPException(status_code=400, detail="Javoblarni Telegram orqali yuborishga rozilik bering.")

    if not settings.telegram_configured:
        raise HTTPException(
            status_code=503,
            detail="Telegram hali sozlanmagan. Administrator BOT_TOKEN va ADMIN_CHAT_ID qiymatlarini tekshirishi kerak.",
        )

    if len(data.answers) != len(QUESTIONS):
        raise HTTPException(status_code=422, detail="Barcha savollarga javob berish kerak.")

    seen: set[str] = set()
    clean_answers: list[dict[str, str]] = []
    for submitted in data.answers:
        question = QUESTION_MAP.get(submitted.question_id)
        if question is None or submitted.question_id in seen:
            raise HTTPException(status_code=422, detail="Savollar ro‘yxati noto‘g‘ri.")
        if submitted.answer not in question["options"]:
            raise HTTPException(status_code=422, detail="Javoblardan biri ruxsat etilgan variantlarga mos emas.")
        seen.add(submitted.question_id)
        clean_answers.append({"question_id": submitted.question_id, "answer": submitted.answer})

    if seen != set(QUESTION_MAP):
        raise HTTPException(status_code=422, detail="Barcha savollarga javob berish kerak.")

    message = _format_telegram_message(data.name, clean_answers)
    try:
        await send_message(
            request.app.state.http_client,
            settings.bot_token,
            settings.admin_chat_id,
            message,
        )
    except TelegramDeliveryError as exc:
        raise HTTPException(status_code=502, detail="Javoblarni Telegramga yuborib bo‘lmadi. Keyinroq urinib ko‘ring.") from exc

    return {"ok": True, "message": "Javoblaringiz muvaffaqiyatli yuborildi."}
