# Our Love Story 💗

A romantic Uzbek-language quiz built with Python, FastAPI, HTML, CSS, JavaScript, and the Telegram Bot API.

**Project owner / maintainer:** Otabek Bektoshev  
**GitHub:** [@bektoshev2005-cell](https://github.com/bektoshev2005-cell)  
**Version:** 2.0.0

> The first prototype was supplied by a collaborator and permission to use and modify it was granted. This repository contains a substantially rebuilt implementation. Original authorship is not erased by changing project details. See [COPYRIGHT.md](COPYRIGHT.md) for the attribution notice.

## Features

- Responsive romantic quiz interface for desktop and mobile.
- Four questions preserved from the supplied prototype.
- Back/next navigation and progress indicator.
- Server-side validation of submitted answers.
- Explicit consent before answers are sent to Telegram when using the FastAPI server.
- Telegram credentials kept in server-side environment variables.
- Basic per-IP rate limiting and a honeypot field.
- Static GitHub Pages version in `docs/` (answers can be shared manually).
- Health-check endpoint, Dockerfile, Render configuration, and GitHub Actions tests.

## Live website (GitHub Pages)

After enabling Pages in **Settings → Pages**, select **Deploy from a branch**, branch `main`, folder `/docs`, then Save. The public website URL is:

https://bektoshev2005-cell.github.io/our-love-story-/

The GitHub Pages version is static. It does not run the Python backend or automatically send quiz responses to the Telegram administrator. The Telegram share button opens Telegram's share dialog so the visitor can choose a recipient. For automatic delivery to the administrator, deploy the FastAPI backend separately and configure its environment secrets.

## Project structure

```text
app/                  # FastAPI backend
static/               # Server-rendered frontend assets
templates/            # Jinja HTML template
docs/                 # Static GitHub Pages website
scripts/              # Setup helpers
tests/                # API tests
.github/workflows/    # CI tests
```

## Run locally (Windows)

1. Install Python 3.11 or newer.
2. Open the project folder in VS Code or a terminal.
3. Create a virtual environment and install dependencies:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   ```

4. Copy `.env.example` to `.env` and fill in your Telegram settings:

   ```dotenv
   BOT_TOKEN=your_bot_token_from_BotFather
   ADMIN_CHAT_ID=your_private_chat_id
   ENVIRONMENT=development
   APP_NAME=Our Love Story
   ```

5. Run the application:

   ```powershell
   python -m uvicorn app.main:app --reload
   ```

6. Open http://127.0.0.1:8000.

## Telegram configuration

- Create a bot with [@BotFather](https://t.me/BotFather).
- Put the bot token in your local `.env` file or hosting provider's secret environment settings.
- Set `ADMIN_CHAT_ID` to the private chat that should receive submissions.
- Never commit the real `.env` file or expose the bot token in frontend code.

The helper `python -m scripts.get_chat_id` can print the chat ID after you send `/start` to the bot. Stop the web server first. The helper refuses to interfere with an active Telegram webhook.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/questions` | Return questions and allowed answers |
| POST | `/api/answers` | Validate and send a consented submission to Telegram |
| GET | `/api/health` | Health check |

## Tests

```bash
python -m pip install -r requirements.txt
python -m pytest -q
```

## Backend deployment

A Dockerfile and `render.yaml` are included. Configure `BOT_TOKEN`, `ADMIN_CHAT_ID`, and `ENVIRONMENT=production` as deployment secrets/environment variables before launching.

## Rights and attribution

Otabek Bektoshev is the project owner and maintainer of this rebuilt repository. The initial prototype was provided with permission for use and modification. Exclusive economic rights are not claimed as transferred by this repository notice; any transfer must be documented separately in a valid written agreement with the relevant rights holder(s). No public software license is granted by this repository notice.
