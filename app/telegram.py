"""Small Telegram Bot API client wrapper."""

import httpx


class TelegramDeliveryError(RuntimeError):
    """Raised when Telegram rejects or cannot receive a message."""


async def send_message(
    client: httpx.AsyncClient,
    token: str,
    chat_id: str,
    text: str,
) -> None:
    if not token or not chat_id:
        raise TelegramDeliveryError("Telegram sozlamalari to‘liq emas.")

    endpoint = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        response = await client.post(
            endpoint,
            json={"chat_id": chat_id, "text": text, "disable_web_page_preview": True},
        )
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise TelegramDeliveryError("Telegram serveriga ulanishda xatolik.") from exc

    if not payload.get("ok"):
        raise TelegramDeliveryError("Telegram xabarni qabul qilmadi.")
