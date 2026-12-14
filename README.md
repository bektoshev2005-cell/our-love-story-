# Our Little Story ❤️

A gentle coffee-invitation page with ten coffee-themed questions.

## Visitor flow

1. The visitor enters their name; there is no large checkbox panel on the opening screen.
2. A personalized welcome screen opens.
3. The supplied YouTube track plays softly in the background after the visitor starts the quiz.
4. Ten coffee-themed questions appear one by one.
5. A separate coffee invitation lets the visitor suggest a suitable day, plan the place/time together, or reply later.
6. A compact note on the final invitation screen explains which details are included in the report.

The report includes visit, name-entry, quiz-start and submission times; elapsed durations; device category/model when the browser provides it; operating system/platform; browser; screen size; timezone; and answers. Exact phone model is not always exposed by browsers.

## Static GitHub Pages version

https://bektoshev2005-cell.github.io/our-love-story-/

GitHub Pages cannot run FastAPI or read the visitor's IP address. The static page opens Telegram's share panel with the report prefilled. The visitor can review the message before sending it to Otabek. The static report explicitly marks IP as unavailable.

## Automatic Telegram delivery

The FastAPI version in \`templates/index.html\` sends a formatted report through the Telegram bot, including the server-observed IP address. It requires a Python-capable host and private environment variables:
- \`BOT_TOKEN\`: Telegram bot token; never commit it to GitHub or place it in browser JavaScript.
- \`ADMIN_CHAT_ID\`: private Telegram chat ID.

The final screen on the backend version states that device/browser, time and server-observed IP information are included in the report. The FastAPI backend is not the same as the GitHub Pages static site. Until a Python backend is deployed and connected, the public GitHub Pages URL continues to use manual Telegram sharing.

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
