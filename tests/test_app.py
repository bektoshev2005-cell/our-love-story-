from fastapi.testclient import TestClient
import app as app_module


def sample_metadata():
    return {
        "visit_started_at": "2026-12-15T10:00:00+05:00",
        "name_entered_at": "2026-12-15T10:00:20+05:00",
        "quiz_started_at": "2026-12-15T10:00:30+05:00",
        "submitted_at": "2026-12-15T10:06:34+05:00",
        "total_seconds": 394,
        "quiz_seconds": 364,
        "device_type": "Telefon",
        "device_model": "Samsung SM-S916N",
        "platform": "Android 17",
        "browser": "Chrome 158",
        "screen": "412x915 (DPR 2.6)",
        "timezone": "Asia/Tashkent",
        "user_agent": "Mozilla/5.0 test device",
    }


def sample_payload():
    answers = [f"Question {i}\nJavob: Option {i}" for i in range(1, 10)]
    answers.append(
        "Kofe uchrashuvini qanday kelishib olganimiz ma’qul?\nJavob: Qulay vaqtimni o‘zim aytaman"
    )
    answers.append("Kofe uchrashuvi haqidagi javob: Qulay kunimni o‘zim aytaman ☕")
    return {
        "name": "Sayyora",
        "answers": answers,
        "consent": True,
        "metadata": sample_metadata(),
    }


def test_home_shows_consent_and_technical_data_notice():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    assert 'id="privacyConsent"' in response.text
    assert 'id="ipDisclosure"' in response.text
    assert "musicRetry" in response.text


def test_public_script_contains_ten_questions_and_metadata_collection():
    with TestClient(app_module.app) as client:
        response = client.get("/static/script.js")
    assert response.status_code == 200
    script = response.text
    assert script.count("caption:") == 10
    assert 'videoId:"aLTGgqrSoKk"' in script
    assert "collectMetadata" in script
    assert "navigator.userAgentData" in script
    assert "TcXY8k3-ikI" not in script


def test_answers_require_eleven_items():
    payload = sample_payload()
    payload["answers"] = ["one", "two", "three", "four"]
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422


def test_api_rejects_missing_or_false_consent():
    payload = sample_payload()
    payload["consent"] = False
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422


def test_answer_endpoint_requires_token(monkeypatch):
    monkeypatch.setattr(app_module, "TOKEN", "")
    monkeypatch.setattr(app_module, "chat_id", "12345")
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=sample_payload())
    assert response.status_code == 503


def test_answer_endpoint_requires_started_bot(monkeypatch):
    async def idle_poll(_client):
        import asyncio
        await asyncio.Event().wait()

    monkeypatch.setattr(app_module, "TOKEN", "test-token")
    monkeypatch.setattr(app_module, "API", "https://example.invalid/bot-test")
    monkeypatch.setattr(app_module, "chat_id", None)
    monkeypatch.setattr(app_module, "poll_updates", idle_poll)
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=sample_payload())
    assert response.status_code == 409


def test_report_formats_time_duration_and_visitor_details():
    data = app_module.AnswerData.model_validate(sample_payload())
    report = app_module.build_telegram_report(data, "203.0.113.20", "10.0.0.4")
    assert "KOFЕ UCHRASHUVI" in report
    assert "Sayyora" in report
    assert "06 daqiqa 34 soniya" in report
    assert "Samsung SM-S916N" in report
    assert "203.0.113.20" in report
    assert "Asia/Tashkent" in report
    assert "10. Kofe uchrashuvini qanday kelishib olganimiz ma’qul?" in report


def test_answer_endpoint_sends_formatted_report(monkeypatch):
    async def idle_poll(_client):
        import asyncio
        await asyncio.Event().wait()

    sent = {}

    async def fake_tg(_client, method, data):
        sent.update(method=method, data=data)
        return {"message_id": 1}

    monkeypatch.setattr(app_module, "TOKEN", "test-token")
    monkeypatch.setattr(app_module, "API", "https://example.invalid/bot-test")
    monkeypatch.setattr(app_module, "chat_id", "98765")
    monkeypatch.setattr(app_module, "poll_updates", idle_poll)
    monkeypatch.setattr(app_module, "tg", fake_tg)
    payload = sample_payload()
    with TestClient(app_module.app) as client:
        response = client.post(
            "/api/answers",
            json=payload,
            headers={"x-forwarded-for": "203.0.113.20, 10.0.0.4"},
        )

    assert response.status_code == 200
    assert response.json() == {"ok": True}
    assert sent["method"] == "sendMessage"
    assert sent["data"]["chat_id"] == "98765"
    assert "203.0.113.20" in sent["data"]["text"]
    assert "Sahifaga kirgan vaqt" in sent["data"]["text"]
    assert "Savollarga sarflangan vaqt" in sent["data"]["text"]
    assert "Samsung SM-S916N" in sent["data"]["text"]
    assert "Kofe uchrashuvi haqidagi javob" in sent["data"]["text"]
