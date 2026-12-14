"""Love Quiz — FastAPI backend with Telegram Bot API long polling.

The four original quiz questions, answer choices, and user flow are preserved
from the supplied love_quiz_project.zip.
"""
import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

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


class AnswerData(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    answers: list[str] = Field(min_length=11, max_length=11)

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


app = FastAPI(title="Love Quiz", version="1.0.1", lifespan=lifespan)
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

    text = "❤️ Yangi Love Quiz javoblari!\n"
    text += f"Ism: {data.name}\n\n"
    for index, answer in enumerate(data.answers, 1):
        text += f"{index}. {answer}\n"

    try:
        await tg(
            request.app.state.telegram_client,
            "sendMessage",
            {"chat_id": chat_id, "text": text},
        )
    except (httpx.HTTPError, RuntimeError, ValueError) as exc:
        print(f"Telegram xabar yuborish xatosi: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Telegramga yuborilmadi. Bot sozlamalarini tekshiring.",
        ) from exc
    return {"ok": True}
