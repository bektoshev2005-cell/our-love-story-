# Our Love Story ❤️

A romantic Love Quiz based on the supplied project archive. The first four original questions and answer choices are preserved; six further questions and a separate coffee invitation have been added.

## Visitor flow

1. The visitor enters their name.
2. A separate welcome screen opens with the chosen YouTube song.
3. The music can be started with the on-screen button and is played softly.
4. Ten questions appear one at a time, with progress, back and next navigation.
5. A separate final screen invites the visitor for coffee.
6. Answers are shared with Otabek through Telegram on the static page, or delivered automatically when using the FastAPI backend with Telegram configured.

## The original four questions

1. **Bugun kayfiyatingiz qanday? 😊** — Ajoyib / Yaxshi / Oddiy / Biroz charchaganman
2. **Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁** — Gul / Shirinlik / Kutilmagan syurpriz / Samimiy maktub
3. **Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?** — Sayr qilish / Film ko‘rish / Suhbatlashish / Kitob o‘qish
4. **Yana shunday savollarga javob berishni xohlaysizmi? ❤️** — Albatta! / Ha, qiziqarli ekan / Keyinroq

## Public web page

The root `index.html` is a static version of the experience. Its last step opens Telegram's share panel; the visitor chooses Otabek's chat and presses Send.

The supplied YouTube video is embedded using the official YouTube player. Browsers generally require the visitor to press the music button before audio can play. The player volume is set low; the song itself is not edited or redistributed.

Current static demo URL:
https://raw.githack.com/bektoshev2005-cell/our-love-story-/main/index.html

## FastAPI backend

The `templates/index.html` page uses the same ten-question flow but posts the results to `POST /api/answers`. The backend sends the ten answers and coffee response to the Telegram chat selected by the bot.

### Run locally on Windows

1. Install Python 3.11 or newer.
2. Copy `.env.example` to `.env`.
3. Put a fresh Telegram bot token in `BOT_TOKEN`. Never expose it in HTML, JavaScript, or GitHub.
4. Set `ADMIN_CHAT_ID` to your private Telegram chat ID (recommended). If empty, the first chat sending `/start` after the server starts becomes the recipient.
5. In the project folder run:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   python -m uvicorn app:app --host 0.0.0.0 --port 8000
   ```

6. Open `http://127.0.0.1:8000`.
7. Open the bot in Telegram and send `/start`.

## Deployment

This is a Python + FastAPI application for automatic Telegram delivery. It must be deployed to a Python-capable host with `BOT_TOKEN` and `ADMIN_CHAT_ID` configured as private environment variables. Static hosting only supports manual Telegram sharing.

## Attribution

The initial files were supplied by a collaborator with permission to use and modify them. Otabek Bektoshev is identified as maintainer of this rebuilt version. Any transfer of exclusive economic rights must be documented in a separate written agreement signed by the relevant rights holder(s).
