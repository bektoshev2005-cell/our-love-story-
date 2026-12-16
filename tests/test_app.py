from fastapi.testclient import TestClient
import app as app_module


def payload():
    return {
        "answers": [
            "Ha, mamnuniyat bilan",
            "Yo‘q, xafa qilmagan 💗",
            "Bunday holat bo‘lmagan",
            "Ha, albatta ❤️",
            "Qahva va suhbat",
            "2026-12-20 • 17:30 • Magic City",
            "Qo‘shimcha fikr yo‘q.",
        ],
        "meeting_date": "2026-12-20",
        "meeting_time": "17:30",
        "meeting_place": "Magic City",
        "submitted_at": "2026-12-15T10:06:34+05:00",
        "started_at": "2026-12-15T10:00:00+05:00",
    }


def test_home_opens_without_pin_screen():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    for element in ["welcomeScreen", "letterScreen", "questionScreen", "reviewScreen", "doneScreen"]:
        assert element in response.text
    assert "pinScreen" not in response.text


def test_frontend_uses_one_host_and_seven_questions():
    from pathlib import Path
    script = (Path(app_module.BASE_DIR) / "static" / "invitation.js").read_text()
    assert script.count("{title:") == 7
    assert 'SONG="SgRiYRjBPJI"' in script
    assert 'const API=""' in script
    assert "/api/session" in script and "/api/answers" in script
    assert "BOT_TOKEN" not in script and "1958732682" not in script
    assert "pinScreen" not in script


def test_report_contains_answers_and_meeting():
    data = app_module.InvitationSubmission.model_validate(payload())
    report = app_module.make_report(data)
    assert "SENGA ATALGAN TAKLIFNOMA" in report
    assert "Magic City" in report and "17:30" in report
    assert "Ha, mamnuniyat bilan" in report
    assert "Qo‘shimcha fikr yo‘q." in report


def test_submission_requires_seven_answers():
    bad = payload()
    bad["answers"] = bad["answers"][:6]
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=bad)
    assert response.status_code == 422


def test_session_endpoint_returns_signed_token(monkeypatch):
    monkeypatch.setattr(app_module, "BOT_TOKEN", "test-token")
    with TestClient(app_module.app) as client:
        response = client.post("/api/session")
    assert response.status_code == 200
    assert app_module.valid_session_token(response.json()["session_token"])


def test_session_endpoint_requires_server_bot_token(monkeypatch):
    monkeypatch.setattr(app_module, "BOT_TOKEN", "")
    with TestClient(app_module.app) as client:
        response = client.post("/api/session")
    assert response.status_code == 503


def test_submission_requires_session_token(monkeypatch):
    monkeypatch.setattr(app_module, "BOT_TOKEN", "test-token")
    monkeypatch.setattr(app_module, "ADMIN_CHAT_ID", "1958732682")
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload())
    assert response.status_code == 401


def test_submission_sends_report_to_telegram(monkeypatch):
    sent = {}

    async def fake_post(url, json):
        sent["url"] = url
        sent["body"] = json

        class Response:
            def raise_for_status(self):
                return None

            def json(self):
                return {"ok": True, "result": {"message_id": 123}}

        return Response()

    monkeypatch.setattr(app_module, "BOT_TOKEN", "test-token")
    monkeypatch.setattr(app_module, "TELEGRAM_API", "https://telegram.example/bot-test-token")
    monkeypatch.setattr(app_module, "ADMIN_CHAT_ID", "1958732682")
    monkeypatch.setattr(app_module, "submission_log", {})
    with TestClient(app_module.app) as client:
        client.app.state.telegram_client.post = fake_post
        token = app_module.sign_session_token()
        response = client.post(
            "/api/answers",
            json=payload(),
            headers={"authorization": "Bearer " + token},
        )
    assert response.status_code == 200
    assert sent["body"]["chat_id"] == "1958732682"
    assert "Magic City" in sent["body"]["text"]


def test_health_does_not_expose_secrets():
    with TestClient(app_module.app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["ok"] is True
    assert "token" not in response.text.lower()
