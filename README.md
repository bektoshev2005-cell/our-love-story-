# Our Little Story ❤️

A gentle coffee-invitation page, rebuilt from the supplied Love Quiz project.

## Visitor flow

1. The visitor enters their name.
2. A separate personalized welcome screen opens.
3. Pressing **Boshlaymiz** starts the ten-question flow and attempts to play the supplied YouTube track quietly in the background.
4. Ten questions appear one at a time. Every question is about coffee, cafés, the atmosphere, or planning a coffee meeting.
5. A separate invitation screen asks how the visitor would prefer to arrange a coffee meeting. It has no forced yes/no buttons; the visitor can suggest a time, plan the place together, or reply later.
6. On the static page, answers are shared through Telegram and the visitor chooses Otabek's chat. With the FastAPI backend configured, answers are delivered automatically to the administrator chat.

## Music

The background track is embedded from the supplied YouTube URL (video ID: `aLTGgqrSoKk`). The video itself is kept out of sight and the player volume is set to 13%. A browser may block background playback; in that case a small manual music button appears. Music starts from the visitor's click on **Boshlaymiz**.

## Static preview

The root `index.html` is the public static page. Its last step opens Telegram's share panel; the visitor chooses Otabek's chat and presses Send.

Preview:
https://raw.githack.com/bektoshev2005-cell/our-love-story-/main/index.html

raw.githack may show a one-time "Open the page" confirmation before displaying the HTML page.

## FastAPI backend

The `templates/index.html` page uses the same ten-question flow but posts the results to `POST /api/answers`. The backend sends ten answers plus the separate invitation response to the Telegram chat configured for the bot.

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

Automatic Telegram delivery requires a Python-capable host with `BOT_TOKEN` and `ADMIN_CHAT_ID` configured as private environment variables. Static hosting only supports manual Telegram sharing.

## Attribution

The initial project archive was supplied for modification. Otabek Bektoshev is identified as maintainer of this rebuilt version. Any transfer of exclusive economic rights must be documented in a separate written agreement signed by the relevant rights holder(s).
