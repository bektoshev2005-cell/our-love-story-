# Love Quiz ❤️

The original Uzbek Love Quiz project, carefully rebuilt while preserving the original four questions, their answer choices, the four-step flow, the romantic design, and Telegram `/start` connection.

## Original quiz content

1. **Bugun kayfiyatingiz qanday? 😊** — Ajoyib / Yaxshi / Oddiy / Biroz charchaganman
2. **Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁** — Gul / Shirinlik / Kutilmagan syurpriz / Samimiy maktub
3. **Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?** — Sayr qilish / Film ko‘rish / Suhbatlashish / Kitob o‘qish
4. **Yana shunday savollarga javob berishni xohlaysizmi? ❤️** — Albatta! / Ha, qiziqarli ekan / Keyinroq

## Run on Windows

1. Install Python 3.11 or newer.
2. Copy `.env.example` to `.env`.
3. Add a fresh Telegram bot token to `BOT_TOKEN`.
4. Set `ADMIN_CHAT_ID` to your private Telegram chat ID (recommended). If empty, the first chat that sends `/start` after the server starts is used as the recipient.
5. Open PowerShell or VS Code terminal in this folder and run:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   python -m uvicorn app:app --host 0.0.0.0 --port 8000
   ```

6. Open `http://127.0.0.1:8000`.
7. Open the bot in Telegram and send `/start`.
8. Complete the quiz. All four answers are delivered to the configured Telegram chat.

## Hosting

This is a **Python + FastAPI web app**, not just a static GitHub Pages site. It must run on a Python-capable hosting service for Telegram delivery to work. Set `BOT_TOKEN` and `ADMIN_CHAT_ID` as private hosting environment variables. Never commit `.env` or put the bot token in frontend JavaScript.

A `Dockerfile` and `render.yaml` are included. Hosting may require a paid plan depending on the provider and current resource limits.

## API

- `GET /` — quiz webpage
- `GET /api/health` — health check
- `POST /api/answers` — forwards answers to Telegram

## Attribution

The initial files were supplied by a collaborator with permission to use and modify them. Otabek Bektoshev is identified as maintainer of this rebuilt version. This notice does not claim an exclusive economic-rights transfer has already taken place; any such transfer must be documented in a written agreement signed by the actual rights holder(s).
