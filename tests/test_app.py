from fastapi.testclient import TestClient
import app as app_module


def test_home_shows_name_welcome_quiz_and_invitation_stages():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    for section in ("nameScreen", "welcomeScreen", "quizScreen", "coffeeScreen", "doneScreen"):
        assert section in response.text
    assert "audioHost" in response.text
    assert "musicRetry" in response.text
    assert response.text.index('id="musicRetry"') > response.text.index('id="quizScreen"')
    assert "musicWidget" not in response.text
    assert "Ha, albatta!" not in response.text


def test_public_script_contains_ten_coffee_questions_and_new_track():
    with TestClient(app_module.app) as client:
        response = client.get("/static/script.js")
    assert response.status_code == 200
    script = response.text
    assert script.count("caption:") == 10
    assert 'videoId:"aLTGgqrSoKk"' in script
    assert "TcXY8k3-ikI" not in script
    assert "Bugun kayfiyatingiz qanday?" not in script
    assert "Qanday sovg‘a sizni ko‘proq xursand qiladi?" not in script


def test_invitation_choices_are_gentle_and_not_yes_no():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert "Qulay kunimni o‘zim aytaman" in response.text
    assert "Avval joy va vaqtni birga kelishib olaylik" in response.text
    assert "biroz o‘ylab, keyin javob beraman" in response.text


def test_answers_require_eleven_items():
    payload = {"name": "Otabek", "answers": ["one", "two", "three", "four"]}
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422


def test_answer_endpoint_requires_token(monkeypatch):
    monkeypatch.setattr(app_module, "TOKEN", "")
    monkeypatch.setattr(app_module, "chat_id", "12345")
    payload = {"name": "Otabek", "answers": [f"Answer {i}" for i in range(11)]}
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 503


def test_answer_endpoint_requires_started_bot(monkeypatch):
    async def idle_poll(_client):
        import asyncio
        await asyncio.Event().wait()

    monkeypatch.setattr(app_module, "TOKEN", "test-token")
    monkeypatch.setattr(app_module, "API", "https://example.invalid/bot-test")
    monkeypatch.setattr(app_module, "chat_id", None)
    monkeypatch.setattr(app_module, "poll_updates", idle_poll)
    payload = {"name": "Otabek", "answers": [f"Answer {i}" for i in range(11)]}
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 409


def test_answer_endpoint_sends_ten_answers_and_coffee_response(monkeypatch):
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
    payload = {
        "name": "Otabek",
        "answers": [f"Question {i}\nJavob: Option {i}" for i in range(1, 11)]
        + ["Kofe uchrashuvi haqidagi javob: Qulay kunimni o‘zim aytaman ☕"],
    }
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)

    assert response.status_code == 200
    assert response.json() == {"ok": True}
    assert sent["method"] == "sendMessage"
    assert sent["data"]["chat_id"] == "98765"
    assert "Ism: Otabek" in sent["data"]["text"]
    assert "10. Question 10" in sent["data"]["text"]
    assert "Kofe uchrashuvi haqidagi javob" in sent["data"]["text"]
