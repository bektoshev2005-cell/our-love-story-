from fastapi.testclient import TestClient
import app as app_module


def payload():
    return {
        "answers":["1. Ha, bo‘ladi","2. Kofe, Kino","3. 2026-12-20 • 17:30","4. Magic City","5. Sokin joy","6. Suhbat","7. Latte","8. Jazz","9. 1 soat","10. Salom"],
        "meeting_date":"2026-12-20","meeting_time":"17:30","meeting_place":"Magic City",
        "metadata":{"visit_started_at":"2026-12-15T10:00:00+05:00","unlocked_at":"2026-12-15T10:00:10+05:00","quiz_started_at":"2026-12-15T10:01:00+05:00","submitted_at":"2026-12-15T10:06:34+05:00","total_seconds":394,"quiz_seconds":334,"device_type":"Telefon","device_model":"Samsung SM-S916N","platform":"Android 17","browser":"Chrome 158","screen":"412x915","timezone":"Asia/Tashkent","user_agent":"test"}
    }


def test_home_shows_invitation_stages():
    with TestClient(app_module.app) as c:
        r=c.get("/")
    assert r.status_code==200
    for name in ["pinScreen","welcomeScreen","envelopeScreen","letterScreen","questionScreen","reviewScreen","doneScreen"]:
        assert name in r.text


def test_invitation_script_has_ten_questions_and_pin():
    from pathlib import Path
    script=(Path(app_module.BASE_DIR)/"static"/"invitation.js").read_text()
    assert script.count("{title:")>=10
    assert "INVITE_PIN" not in script
    assert "/api/unlock" in script
    assert 'const API_BASE_URL=""' in script
    assert '/api/unlock' in script and '/api/answers' in script


def test_report_includes_answers_device_and_meeting_details():
    data=app_module.InvitationSubmission.model_validate(payload())
    report=app_module.build_report(data,"203.0.113.25")
    assert "MAXFIY ONLAYN TAKLIFNOMA" in report
    assert "Magic City" in report and "17:30" in report
    assert "Samsung SM-S916N" in report and "203.0.113.25" in report
    assert "Asia/Tashkent" in report and "10. Salom" in report


def test_submission_needs_ten_answers():
    bad=payload();bad["answers"]=bad["answers"][:9]
    with TestClient(app_module.app) as c:r=c.post("/api/answers",json=bad)
    assert r.status_code==422


def test_unlock_accepts_correct_pin_and_returns_session(monkeypatch):
    monkeypatch.setattr(app_module,"BOT_TOKEN","test-token")
    monkeypatch.setattr(app_module,"INVITE_PIN","2580")
    with TestClient(app_module.app) as c:
        response=c.post("/api/unlock",json={"pin":"2580"})
    assert response.status_code==200
    assert app_module.valid_session_token(response.json()["session_token"])


def test_unlock_rejects_wrong_pin(monkeypatch):
    monkeypatch.setattr(app_module,"BOT_TOKEN","test-token")
    monkeypatch.setattr(app_module,"INVITE_PIN","2580")
    with TestClient(app_module.app) as c:
        response=c.post("/api/unlock",json={"pin":"0000"})
    assert response.status_code==401


def test_submission_requires_token(monkeypatch):
    monkeypatch.setattr(app_module,"BOT_TOKEN","")
    with TestClient(app_module.app) as c:r=c.post("/api/answers",json=payload())
    assert r.status_code==503


def test_submission_sends_report_to_configured_chat(monkeypatch):
    sent={}
    async def fake_post(url,json):
        sent["url"]=url;sent["body"]=json
        class Response:
            def raise_for_status(self):return None
            def json(self):return {"ok":True,"result":{"message_id":1}}
        return Response()
    monkeypatch.setattr(app_module,"BOT_TOKEN","test-token")
    monkeypatch.setattr(app_module,"TELEGRAM_API","https://telegram.example/bot-test-token")
    monkeypatch.setattr(app_module,"ADMIN_CHAT_ID","1958732682")
    monkeypatch.setattr(app_module,"INVITE_PIN","2580")
    with TestClient(app_module.app) as c:
        c.app.state.telegram_client.post=fake_post
        r=c.post("/api/answers",json=payload(),headers={"x-forwarded-for":"203.0.113.25, 10.0.0.2","authorization":"Bearer "+app_module.sign_session_token()})
    assert r.status_code==200
    assert sent["body"]["chat_id"]=="1958732682"
    assert "MAXFIY ONLAYN TAKLIFNOMA" in sent["body"]["text"]
    assert "Uchrashuv joyi: Magic City" in sent["body"]["text"]


def test_health_status():
    with TestClient(app_module.app) as c:r=c.get("/api/health")
    assert r.status_code==200 and r.json()["ok"] is True



def test_mobile_layout_has_small_phone_and_landscape_rules():
    from pathlib import Path
    css = (Path(app_module.BASE_DIR) / "static" / "style.css").read_text()
    assert "Responsive hardening: phones" in css
    assert "@media(max-width:360px)" in css
    assert "orientation:landscape" in css
    assert "100svh" in css
