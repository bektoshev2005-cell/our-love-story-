from fastapi.testclient import TestClient
import app as app_module


def payload():
    return {
        "answers": ["Ha, mamnuniyat bilan", "Qahva va suhbat", "2026-12-20 • 17:30 • Magic City", "Qo‘shimcha fikr yo‘q."],
        "meeting_date": "2026-12-20",
        "meeting_time": "17:30",
        "meeting_place": "Magic City",
        "submitted_at": "2026-12-15T10:06:34+05:00",
        "started_at": "2026-12-15T10:00:00+05:00",
    }


def test_home_serves_simple_invitation_flow():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    for element in ["pinScreen", "welcomeScreen", "letterScreen", "questionScreen", "reviewScreen", "doneScreen"]:
        assert element in response.text


def test_frontend_uses_same_host_and_four_simple_questions():
    from pathlib import Path
    script = (Path(app_module.BASE_DIR) / "static" / "invitation.js").read_text()
    assert script.count("{title:") == 4
    assert 'const API=""' in script
    assert "/api/unlock" in script and "/api/answers" in script
    assert "BOT_TOKEN" not in script and "1958732682" not in script


def test_report_contains_answers_and_meeting():
    data = app_module.InvitationSubmission.model_validate(payload())
    report = app_module.make_report(data)
    assert "SENGA ATALGAN TAKLIFNOMA" in report
    assert "Magic City" in report and "17:30" in report
    assert "Ha, mamnuniyat bilan" in report
    assert "Qo‘shimcha fikr yo‘q." in report


def test_submission_requires_four_answers():
    bad = payload()
    bad["answers"] = bad["answers"][:3]
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=bad)
    assert response.status_code == 422


def test_unlock_accepts_correct_pin(monkeypatch):
    monkeypatch.setattr(app_module, "BOT_TOKEN", "test-token")
    monkeypatch.setattr(app_module, "INVITE_PIN", "2580")
    with TestClient(app_module.app) as client:
        response = client.post("/api/unlock", json={"pin": "2580"})
    assert response.status_code == 200
    assert app_module.valid_session_token(response.json()["session_token"])


def test_unlock_rejects_wrong_pin(monkeypatch):
    monkeypatch.setattr(app_module, "BOT_TOKEN", "test-token")
    monkeypatch.setattr(app_module, "INVITE_PIN", "2580")
    with TestClient(app_module.app) as client:
        response = client.post("/api/unlock", json={"pin": "0000"})
    assert response.status_code == 401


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
    monkeypatch.setattr(app_module, "INVITE_PIN", "2580")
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


def test_health_status_does_not_expose_secrets():
    with TestClient(app_module.app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["ok"] is True
    assert "token" not in response.text.lower()
