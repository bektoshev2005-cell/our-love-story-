from fastapi.testclient import TestClient
import app as app_module


def test_home_preserves_original_quiz_copy():
    with TestClient(app_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    assert "Bir nechta savolim bor" in response.text
    assert "Javoblarni yub" in response.text


def test_answer_endpoint_requires_token(monkeypatch):
    monkeypatch.setattr(app_module, "TOKEN", "")
    monkeypatch.setattr(app_module, "chat_id", "12345")
    payload = {
        "name": "Otabek",
        "answers": [
            "Savol 1\\nJavob: A",
            "Savol 2\\nJavob: B",
            "Savol 3\\nJavob: C",
            "Savol 4\\nJavob: A",
        ],
    }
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
    payload = {
        "name": "Otabek",
        "answers": ["Savol 1", "Savol 2", "Savol 3", "Savol 4"],
    }
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 409


def test_answer_endpoint_rejects_wrong_number_of_answers():
    payload = {"name": "Otabek", "answers": ["one", "two"]}
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422


def test_answer_endpoint_sends_four_answers(monkeypatch):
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
        "answers": [
            "Bugun kayfiyatingiz qanday? 😊\\nJavob: Ajoyib",
            "Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁\\nJavob: Gul",
            "Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?\\nJavob: Sayr qilish",
            "Yana shunday savollarga javob berishni xohlaysizmi? ❤️\\nJavob: Albatta!",
        ],
    }
    with TestClient(app_module.app) as client:
        response = client.post("/api/answers", json=payload)

    assert response.status_code == 200
    assert response.json() == {"ok": True}
    assert sent["method"] == "sendMessage"
    assert sent["data"]["chat_id"] == "98765"
    assert "Ism: Otabek" in sent["data"]["text"]
    assert "4. Yana shunday" in sent["data"]["text"]
