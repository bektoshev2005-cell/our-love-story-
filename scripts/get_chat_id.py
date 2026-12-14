"""Print the Telegram private chat ID after the bot receives /start.

Run from the project root with: python -m scripts.get_chat_id
Stop the web server first so another process is not consuming getUpdates.
"""

import asyncio
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
TOKEN = os.getenv("BOT_TOKEN", "").strip()


async def main() -> int:
    if not TOKEN:
        print("XATO: .env faylida BOT_TOKEN topilmadi.")
        return 1

    base_url = f"https://api.telegram.org/bot{TOKEN}"
    async with httpx.AsyncClient(timeout=httpx.Timeout(25.0, connect=5.0)) as client:
        try:
            webhook = await client.get(f"{base_url}/getWebhookInfo")
            webhook.raise_for_status()
            webhook_data = webhook.json()
            if webhook_data.get("ok") and webhook_data.get("result", {}).get("url"):
                print("XATO: Botda webhook yoqilgan. getUpdates ishlashi uchun webhookni avval o‘chirish kerak.")
                print("Bu skript mavjud webhookni o‘zi o‘chirmaydi.")
                return 1
        except (httpx.HTTPError, ValueError):
            print("XATO: Telegram API bilan bog‘lanib bo‘lmadi.")
            return 1

        print("Telegram botga /start yuboring. Chat ID kutilmoqda (90 soniya)...")
        deadline = time.monotonic() + 90
        offset = None

        while time.monotonic() < deadline:
            params = {"timeout": 15}
            if offset is not None:
                params["offset"] = offset
            try:
                response = await client.get(f"{base_url}/getUpdates", params=params)
                response.raise_for_status()
                payload = response.json()
                if not payload.get("ok"):
                    print("Telegram API so‘rovni rad etdi.")
                    return 1
                for update in payload.get("result", []):
                    offset = update["update_id"] + 1
                    message = update.get("message", {})
                    if message.get("text", "").split(" ", 1)[0] == "/start":
                        chat = message.get("chat", {})
                        chat_id = chat.get("id")
                        if chat_id is not None:
                            print("\nChat ID:", chat_id)
                            print("Endi .env faylida quyidagicha yozing:")
                            print(f"ADMIN_CHAT_ID={chat_id}")
                            return 0
            except httpx.HTTPError as exc:
                if "409" in str(exc):
                    print("XATO: Boshqa jarayon getUpdates ishlatyapti. Web serverni to‘xtating.")
                else:
                    print("XATO: Telegram API bilan ulanish uzildi.")
                return 1

    print("Vaqt tugadi. Botga /start yuborib, skriptni yana ishga tushiring.")
    return 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
