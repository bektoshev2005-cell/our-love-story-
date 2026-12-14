# Private Invitation 💌

A romantic invitation and its Telegram API are served together by one FastAPI web service.

## One website, one server

The Render web service serves:
- the invitation page at \`/\`;
- the CSS and JavaScript from \`/static/\`;
- the protected PIN endpoint at \`/api/unlock\`;
- the Telegram report endpoint at \`/api/answers\`.

The browser uses relative \`/api/...\` paths, so the page and API always use the same host. The recipient should be given only the Render URL:

\`https://otabek-private-invitation.onrender.com/\`

Do not send the old GitHub Pages link. GitHub is only the source-code repository; it is not the active website host.

## Visitor flow

1. Four-digit private PIN screen.
2. Welcome card, opening envelope, personal letter.
3. Ten sequential questions, including interests, meeting date/time and place.
4. Review answers.
5. Submit a formatted report directly to the configured Telegram chat.
6. Thank-you screen.

The first question offers a positive answer plus a softer alternative ("Avval biroz suhbatlashaylik"); there is no separate "Yo‘q" button. The alternate choice is recorded.

## Secure Telegram and PIN setup

A Telegram token pasted into a message or screenshot must be treated as compromised. Revoke it with \`@BotFather\` and generate a new token. Never place it in JavaScript, HTML or GitHub.

In the Render web service's **Environment** settings, set:
- \`BOT_TOKEN\`: the newly rotated bot token (secret);
- \`ADMIN_CHAT_ID\`: \`1958732682\`;
- \`INVITE_PIN\`: your chosen four-digit PIN (secret).

The Blueprint may prefill \`ADMIN_CHAT_ID\`. Keep the other two values private. Redeploy after saving environment variables. Open the bot chat and send \`/start\` once.

## Render deployment

The repository's \`render.yaml\` creates a single web service named \`otabek-private-invitation\`. It serves both the website and its API. The URL shown by Render is the one public link to share. If Render assigns a different hostname, the frontend needs no API-host change because all API requests are relative to the same host.

Free Render services sleep after 15 minutes without traffic and may take about a minute to wake. The invitation warms the API when opened.

## Report details

The Telegram report includes entry/unlock/quiz/submission timestamps, elapsed durations, browser-exposed device model where available, OS/platform, browser, screen size, timezone, server-observed IP, all ten answers, and the selected meeting date/time/place. Browsers may hide the exact device model.

## Local run

\`\`\`powershell
py -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 8000
\`\`\`

Create \`.env\` from \`.env.example\` and set the three environment variables.
