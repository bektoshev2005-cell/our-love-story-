# Private Invitation 💌

Romantic, PIN-gated online invitation based on the supplied reference screenshots.

## Visitor flow
1. Four-digit decorative PIN (default `2026`).
2. Welcome card, opening envelope, personal letter.
3. Ten sequential questions: meeting intention, interests, date, time, place, mood, activities, order, music, duration and a personal note.
4. Review answers and submit.
5. The FastAPI backend sends the answers and visit/device/network report to Telegram chat `1958732682`.

The first question offers a positive answer plus a softer alternative ("Avval biroz suhbatlashaylik"); there is no separate "Yo‘q" button. The alternate choice is still recorded.

## Secure Telegram connection
The Telegram token included in a chat/message should be treated as compromised. Revoke it with `@BotFather` and generate a new one. Never place a bot token in JavaScript, HTML or a public GitHub repository.

## Render deployment
1. Open Render Dashboard and create a Blueprint from this GitHub repository.
2. Render reads `render.yaml` and creates `otabek-private-invitation`.
3. In the service's Environment settings, set private `BOT_TOKEN` to the newly rotated token.
4. `ADMIN_CHAT_ID` is prefilled as `1958732682`.
5. Set a private four-digit `INVITE_PIN` in Render Environment. The code is checked server-side and is not embedded in browser JavaScript.
5. Open the bot chat and send `/start` once, then deploy.
6. Expected API URL: `https://otabek-private-invitation.onrender.com`.

If Render assigns a different URL, change `API_BASE_URL` at the top of `static/invitation.js` to the exact Render URL.

The GitHub Pages page makes requests to the Render API. Render's free web services sleep after 15 minutes without traffic and take about a minute to wake; the site warms the API when the invitation is opened and sends the report on final submit.

## Collected report fields
Timestamps, elapsed time, device category/model if exposed by the browser, OS/platform, browser, screen, timezone, IP seen by the server/proxy, ten answers, date, time and meeting place. Browsers may hide the exact device model.

## Local run
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 8000
```
Create `.env` from `.env.example` and set the rotated `BOT_TOKEN`.
