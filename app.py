"""Our Little Story — FastAPI backend with Telegram Bot API long polling.

The visitor answers ten coffee-themed questions and a separate coffee invitation.
"""
import asyncio
import ipaddress
import os
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Optional
from zoneinfo import ZoneInfo

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field, field_validator

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

TOKEN = os.getenv("BOT_TOKEN", "").strip()
API = f"https://api.telegram.org/bot{TOKEN}" if TOKEN else ""
ADMIN_CHAT_ID = os.getenv("ADMIN_CHAT_ID", "").strip()
chat_id: Optional[str] = ADMIN_CHAT_ID or None
last_update_id = 0
poll_task: Optional[asyncio.Task] = None


class ClientMetadata(BaseModel):
    visit_started_at: str = Field(default="", max_length=64)
    name_entered_at: str = Field(default="", max_length=64)
    quiz_started_at: str = Field(default="", max_length=64)
    submitted_at: str = Field(default="", max_length=64)
    total_seconds: int = Field(default=0, ge=0, le=604800)
    quiz_seconds: int = Field(default=0, ge=0, le=604800)
    device_type: str = Field(default="Noma'lum", max_length=80)
    device_model: str = Field(default="Brauzer modelni bermadi", max_length=120)
    platform: str = Field(default="Noma'lum", max_length=120)
    browser: str = Field(default="Noma'lum", max_length=160)
    screen: str = Field(default="Noma'lum", max_length=80)
    timezone: str = Field(default="Noma'lum", max_length=80)
    user_agent: str = Field(default="", max_length=300)



class AnswerData(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    answers: list[str] = Field(min_length=11, max_length=11)
    consent: bool
    metadata: ClientMetadata = Field(default_factory=ClientMetadata)

    @field_validator("consent")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError("Texnik ma’lumotlarni yuborish uchun rozilik kerak.")
        return value

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("Ismni kiriting.")
        return value

    @field_validator("answers")
    @classmethod
    def clean_answers(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values]
        if any(not value or len(value) > 400 for value in cleaned):
            raise ValueError("Javoblar noto‘g‘ri formatda.")
        return cleaned


async def tg(client: httpx.AsyncClient, method: str, data: dict):
    if not TOKEN:
        raise RuntimeError("BOT_TOKEN .env faylida sozlanmagan")
    response = await client.post(f"{API}/{method}", json=data)
    response.raise_for_status()
    result = response.json()
    if not result.get("ok"):
        raise RuntimeError(result.get("description", "Telegram API xatosi"))
    return result.get("result")


async def poll_updates(client: httpx.AsyncClient):
    """Listen for /start; bind the first chat only when ADMIN_CHAT_ID is unset."""
    global chat_id, last_update_id
    while True:
        try:
            response = await client.get(
                f"{API}/getUpdates",
                params={"offset": last_update_id + 1, "timeout": 25},
                timeout=httpx.Timeout(35.0, connect=10.0),
            )
            response.raise_for_status()
            payload = response.json()
            if not payload.get("ok"):
                raise RuntimeError(payload.get("description", "Telegram API xatosi"))

            for update in payload.get("result", []):
                last_update_id = update["update_id"]
                message = update.get("message", {})
                command = (message.get("text") or "").split(" ", 1)[0]
                sender_chat_id = message.get("chat", {}).get("id")
                if command != "/start" or sender_chat_id is None:
                    continue

                sender = str(sender_chat_id)
                if ADMIN_CHAT_ID:
                    if sender == ADMIN_CHAT_ID:
                        await tg(client, "sendMessage", {
                            "chat_id": ADMIN_CHAT_ID,
                            "text": "Bot ulandi! ❤️ Saytdan yuborilgan javoblar shu yerga keladi.",
                        })
                    else:
                        await tg(client, "sendMessage", {
                            "chat_id": sender_chat_id,
                            "text": "Bu bot boshqa administrator chatiga ulangan.",
                        })
                    continue

                if chat_id is None:
                    chat_id = sender
                    await tg(client, "sendMessage", {
                        "chat_id": chat_id,
                        "text": "Bot ulandi! ❤️ Saytdan yuborilgan javoblar shu yerga keladi.",
                    })
                elif sender == str(chat_id):
                    await tg(client, "sendMessage", {
                        "chat_id": chat_id,
                        "text": "Bot allaqachon ulangan! ❤️",
                    })
                else:
                    await tg(client, "sendMessage", {
                        "chat_id": sender_chat_id,
                        "text": "Bot allaqachon boshqa administrator chatiga ulangan.",
                    })
        except asyncio.CancelledError:
            raise
        except (httpx.HTTPError, ValueError, RuntimeError) as exc:
            # Avoid printing API URLs or tokens into service logs.
            print(f"Telegram ulanish xatosi: {type(exc).__name__}")
            await asyncio.sleep(5)


@asynccontextmanager
async def lifespan(application: FastAPI):
    global poll_task
    application.state.telegram_client = httpx.AsyncClient(
        timeout=httpx.Timeout(15.0, connect=10.0)
    )
    if TOKEN:
        poll_task = asyncio.create_task(
            poll_updates(application.state.telegram_client)
        )
        print("Telegram bot tinglashni boshladi.")
    else:
        print("BOT_TOKEN .env faylida kiritilmagan.")
    try:
        yield
    finally:
        if poll_task:
            poll_task.cancel()
            try:
                await poll_task
            except asyncio.CancelledError:
                pass
            poll_task = None
        await application.state.telegram_client.aclose()


app = FastAPI(title="Our Little Story", version="1.1.0", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={})


@app.get("/api/health")
async def health():
    return {
        "ok": True,
        "telegram_configured": bool(TOKEN),
        "recipient_configured": bool(chat_id),
    }


def format_duration(seconds: int) -> str:
    seconds = max(0, int(seconds))
    hours, remainder = divmod(seconds, 3600)
    minutes, seconds = divmod(remainder, 60)
    parts = []
    if hours:
        parts.append(f"{hours} soat")
    if minutes or hours:
        parts.append(f"{minutes} daqiqa")
    parts.append(f"{seconds} soniya")
    return " ".join(parts)


def format_local_time(value: str) -> str:
    if not value:
        return "Noma’lum"
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.astimezone(ZoneInfo("Asia/Tashkent")).strftime("%d/%m/%Y, %H:%M:%S")
    except (TypeError, ValueError):
        return "Noma’lum"


def get_visitor_ip(request: Request) -> tuple[str, str]:
    """Use the client IP forwarded by a trusted hosting proxy, plus peer address.

    X-Forwarded-For is meaningful only behind a trusted proxy that sets or
    overwrites the header. Verify the hosting provider's proxy configuration.
    """
    peer_ip = request.client.host if request.client else "Noma’lum"
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip", "").strip()
    for candidate in (forwarded, real_ip, peer_ip):
        if not candidate:
            continue
        try:
            return str(ipaddress.ip_address(candidate)), peer_ip[:64]
        except ValueError:
            continue
    return "Noma’lum", peer_ip[:64]


def build_telegram_report(data: AnswerData, visitor_ip: str, peer_ip: str) -> str:
    meta = data.metadata
    report = [
        "🕵️‍♂️ KOFЕ UCHRASHUVI — ANKETA HISOBOTI",
        "━━━━━━━━━━━━━━━━━━━━",
        f"👤 Ism: {data.name}",
        f"🕰 Sahifaga kirgan vaqt: {format_local_time(meta.visit_started_at)}",
        f"✍️ Ism kiritilgan vaqt: {format_local_time(meta.name_entered_at)}",
        f"▶️ Savollar boshlangan vaqt: {format_local_time(meta.quiz_started_at)}",
        f"📩 Yuborilgan vaqt: {format_local_time(meta.submitted_at)}",
        f"⏱ Sahifada jami vaqt: {format_duration(meta.total_seconds)}",
        f"☕ Savollarga sarflangan vaqt: {format_duration(meta.quiz_seconds)}",
        "",
        "📱 QURILMA VA TEXNIK MA’LUMOTLAR:",
        f"📲 Qurilma: {meta.device_type}",
        f"📱 Model: {meta.device_model}",
        f"⚙️ Tizim: {meta.platform}",
        f"🌐 Brauzer: {meta.browser}",
        f"🖥 Ekran: {meta.screen}",
        f"🌍 IP manzil: {visitor_ip}",
        f"🛜 Server ko‘rgan ulanish: {peer_ip}",
        f"🕓 Timezone: {meta.timezone}",
        f"🧾 User-Agent: {meta.user_agent or 'Berilmadi'}",
        "✅ Texnik ma’lumotlarni yuborishga rozilik: ha",
        "━━━━━━━━━━━━━━━━━━━━",
        "☕ QAHVA BO‘YICHA JAVOBLAR:",
    ]
    for index, answer in enumerate(data.answers[:10], 1):
        question, _, response = answer.partition("\nJavob:")
        report.append(f"{index}. {question.strip()}")
        report.append(f"   ↳ {response.strip() if response else answer.strip()}")
    invitation = data.answers[10] if len(data.answers) > 10 else "Javob yo‘q"
    report.extend([
        "",
        "💌 Kofe uchrashuvi haqidagi javob:",
        invitation.replace("Kofe uchrashuvi haqidagi javob:", "").strip(),
        "━━━━━━━━━━━━━━━━━━━━",
        "👨‍🏫 Muallif: Bektoshev Otabek (@otabekbektoshev)",
    ])
    return "\n".join(report)


@app.post("/api/answers")
async def submit_answers(data: AnswerData, request: Request):
    if not TOKEN:
        raise HTTPException(
            status_code=503,
            detail="Bot tokeni sozlanmagan. Administrator .env faylini tekshirsin.",
        )
    if chat_id is None:
        raise HTTPException(
            status_code=409,
            detail="Avval Telegram botingizga /start yuboring.",
        )

    visitor_ip, peer_ip = get_visitor_ip(request)
    report = build_telegram_report(data, visitor_ip, peer_ip)

    try:
        await tg(
            request.app.state.telegram_client,
            "sendMessage",
            {"chat_id": chat_id, "text": report},
        )
    except (httpx.HTTPError, RuntimeError, ValueError) as exc:
        print(f"Telegram xabar yuborish xatosi: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Telegramga yuborilmadi. Bot sozlamalarini tekshiring.",
        ) from exc
    return {"ok": True}
