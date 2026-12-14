from fastapi.testclient import TestClient

import app.main as main_module
from app.config import Settings
from app.questions import QUESTIONS


def configured_settings(monkeypatch):
    monkeypatch.setattr(
        main_module,
        "settings",
        Settings(
            bot_token="test-token",
            admin_chat_id="123456",
            environment="test",
            app_name="Our Love Story",
        ),
    )


def valid_payload():
    return {
        "name": "Otabek",
        "answers": [
            {"question_id": question["id"], "answer": question["options"][0]}
            for question in QUESTIONS
        ],
        "consent": True,
        "website": "",
    }


def test_home_page_loads():
    with TestClient(main_module.app) as client:
        response = client.get("/")
    assert response.status_code == 200
    assert "Bir nechta savolim bor" in response.text
    assert "Otabek Bektoshev" in response.text


def test_questions_endpoint_returns_quiz():
    with TestClient(main_module.app) as client:
        response = client.get("/api/questions")
    assert response.status_code == 200
    assert len(response.json()["questions"]) == len(QUESTIONS)


def test_answers_are_sent_to_telegram(monkeypatch):
    configured_settings(monkeypatch)
    captured = {}

    async def fake_send(client, token, chat_id, text):
        captured.update(token=token, chat_id=chat_id, text=text)

    monkeypatch.setattr(main_module, "send_message", fake_send)
    main_module._rate_events.clear()
    with TestClient(main_module.app) as client:
        response = client.post("/api/answers", json=valid_payload())

    assert response.status_code == 202
    assert response.json()["ok"] is True
    assert captured["chat_id"] == "123456"
    assert "Ism: Otabek" in captured["text"]


def test_submission_requires_consent(monkeypatch):
    configured_settings(monkeypatch)
    payload = valid_payload()
    payload["consent"] = False
    main_module._rate_events.clear()
    with TestClient(main_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 400


def test_submission_rejects_forged_answers(monkeypatch):
    configured_settings(monkeypatch)
    payload = valid_payload()
    payload["answers"][0]["answer"] = "Injected answer"
    main_module._rate_events.clear()
    with TestClient(main_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422


def test_submission_requires_all_questions(monkeypatch):
    configured_settings(monkeypatch)
    payload = valid_payload()
    payload["answers"] = payload["answers"][:-1]
    main_module._rate_events.clear()
    with TestClient(main_module.app) as client:
        response = client.post("/api/answers", json=payload)
    assert response.status_code == 422
