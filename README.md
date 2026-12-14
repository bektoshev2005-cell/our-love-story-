# Our Little Story ❤️

A gentle coffee-invitation page with ten coffee-themed questions.

## Visitor flow and privacy

1. The visitor enters their name and explicitly agrees to share their answers and technical visit information.
2. A personalized welcome screen opens.
3. The supplied YouTube track plays softly in the background after the visitor starts the quiz (or uses the visible fallback music button).
4. Ten coffee-themed questions appear one by one.
5. A separate coffee invitation lets the visitor suggest a suitable day, plan the place/time together, or reply later.

Before agreeing, the visitor is told what is collected:
- visit, name-entry, quiz-start and submission timestamps;
- elapsed visit and quiz durations, measured by the browser;
- device category, browser-reported model when available, OS/platform, browser, screen size and timezone;
- IP address as seen through the hosting proxy when the FastAPI backend receives the submission.

Exact phone model is not always exposed by browsers. For example, iOS browsers commonly hide the exact iPhone model; the report then says the model was not provided. The browser user-agent string is included as supporting technical detail.

The IP address is derived server-side, not from a browser-supplied JSON field. The \`X-Forwarded-For\` value is meaningful only behind a trusted hosting proxy that sets or overwrites this header; verify the host's proxy configuration before relying on it.

## Static GitHub Pages version

The public static page is:
https://bektoshev2005-cell.github.io/our-love-story-/

GitHub Pages cannot run FastAPI or read the visitor's IP address. The static page puts the consented browser/device/time details into a Telegram share message; the visitor still has to choose Otabek's chat and press Send. Its report explicitly labels IP as unavailable on static hosting.

## Automatic Telegram delivery

The FastAPI version in \`templates/index.html\` sends a formatted report through the Telegram bot. It includes the server-observed IP, timestamps, duration, device/browser data and all answers.

To use automatic delivery, deploy the Python app to a Python-capable host and configure private environment variables:
- \`BOT_TOKEN\`: Telegram bot token. Never commit this value to GitHub or place it in browser JavaScript.
- \`ADMIN_CHAT_ID\`: your private Telegram chat ID.

Open the bot and send \`/start\` after deployment. A configured \`ADMIN_CHAT_ID\` is recommended.

The FastAPI backend is not the same as the GitHub Pages static site. Until a Python backend is deployed and connected, the public GitHub Pages URL continues to use manual Telegram sharing.

## Local run

\`\`\`powershell
py -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 8000
\`\`\`

The \`.env\` file must contain \`BOT_TOKEN\` and \`ADMIN_CHAT_ID\`.

## Attribution

The initial project archive was supplied for modification. Otabek Bektoshev is identified as maintainer of this rebuilt version.
