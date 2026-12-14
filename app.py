"""Private invitation service with Telegram reporting."""
import hashlib, hmac, ipaddress, os, time
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field, field_validator

BASE_DIR=Path(__file__).resolve().parent
load_dotenv(BASE_DIR/".env")
BOT_TOKEN=os.getenv("BOT_TOKEN","").strip()
INVITE_PIN=os.getenv("INVITE_PIN","").strip()
ADMIN_CHAT_ID=os.getenv("ADMIN_CHAT_ID","1958732682").strip()
TELEGRAM_API=f"https://api.telegram.org/bot{BOT_TOKEN}" if BOT_TOKEN else ""
PUBLIC_ORIGIN="https://bektoshev2005-cell.github.io"

class VisitMetadata(BaseModel):
    visit_started_at:str=Field(default="",max_length=64)
    unlocked_at:str=Field(default="",max_length=64)
    quiz_started_at:str=Field(default="",max_length=64)
    submitted_at:str=Field(default="",max_length=64)
    total_seconds:int=Field(default=0,ge=0,le=604800)
    quiz_seconds:int=Field(default=0,ge=0,le=604800)
    device_type:str=Field(default="Noma'lum",max_length=80)
    device_model:str=Field(default="Brauzer modelni bermadi",max_length=120)
    platform:str=Field(default="Noma'lum",max_length=120)
    browser:str=Field(default="Noma'lum",max_length=100)
    screen:str=Field(default="Noma'lum",max_length=80)
    timezone:str=Field(default="Noma'lum",max_length=80)
    user_agent:str=Field(default="",max_length=280)

class UnlockRequest(BaseModel):
    pin: str = Field(min_length=4,max_length=4)


class InvitationSubmission(BaseModel):
    answers:list[str]=Field(min_length=10,max_length=10)
    meeting_date:str=Field(min_length=1,max_length=20)
    meeting_time:str=Field(min_length=1,max_length=10)
    meeting_place:str=Field(min_length=1,max_length=180)
    metadata:VisitMetadata=Field(default_factory=VisitMetadata)
    @field_validator("answers")
    @classmethod
    def validate_answers(cls,values:list[str])->list[str]:
        cleaned=[str(v).strip() for v in values]
        if any(not v or len(v)>350 for v in cleaned):
            raise ValueError("Savol javoblari bo‘sh yoki juda uzun.")
        return cleaned

@asynccontextmanager
async def lifespan(application:FastAPI):
    application.state.telegram_client=httpx.AsyncClient(timeout=httpx.Timeout(20.0,connect=10.0))
    yield
    await application.state.telegram_client.aclose()

app=FastAPI(title="Private Invitation",version="2.0.0",lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=[PUBLIC_ORIGIN,"http://localhost:8000","http://127.0.0.1:8000"],allow_credentials=False,allow_methods=["GET","POST","OPTIONS"],allow_headers=["Content-Type","Accept"])
app.mount("/static",StaticFiles(directory=str(BASE_DIR/"static")),name="static")
templates=Jinja2Templates(directory=str(BASE_DIR/"templates"))

@app.get("/",response_class=HTMLResponse)
async def home(request:Request):
    return templates.TemplateResponse(request=request,name="index.html",context={})

@app.get("/api/health")
async def health():
    return {"ok":True,"telegram_configured":bool(BOT_TOKEN),"recipient_configured":bool(ADMIN_CHAT_ID)}

def format_duration(total:int)->str:
    total=max(0,int(total));hours,rem=divmod(total,3600);minutes,seconds=divmod(rem,60)
    return f"{hours:02d} soat {minutes:02d} daqiqa {seconds:02d} soniya" if hours else f"{minutes:02d} daqiqa {seconds:02d} soniya"

def local_time(value:str)->str:
    if not value:return "Noma’lum"
    try:
        dt=datetime.fromisoformat(value.replace("Z","+00:00"))
        return dt.astimezone(ZoneInfo("Asia/Tashkent")).strftime("%d/%m/%Y, %H:%M:%S")
    except (TypeError,ValueError):return "Noma’lum"

def client_ip(request:Request)->str:
    forwarded=request.headers.get("x-forwarded-for","").split(",")
    candidates=[forwarded[0].strip()] if forwarded and forwarded[0].strip() else []
    if request.client and request.client.host:candidates.append(request.client.host)
    for candidate in candidates:
        try:return str(ipaddress.ip_address(candidate))
        except ValueError:continue
    return "Aniqlanmadi"


failed_unlocks: dict[str, tuple[int, float]] = {}


def sign_session_token(timestamp: int | None = None) -> str:
    ts = int(timestamp or time.time())
    signature = hmac.new(
        BOT_TOKEN.encode("utf-8"),
        f"invite-session:{ts}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{ts}.{signature}"


def valid_session_token(token: str) -> bool:
    if not BOT_TOKEN or not token:
        return False
    try:
        raw_ts, supplied_signature = token.split(".", 1)
        ts = int(raw_ts)
    except (ValueError, TypeError):
        return False
    if ts > int(time.time()) + 60 or int(time.time()) - ts > 6 * 60 * 60:
        return False
    expected = sign_session_token(ts).split(".", 1)[1]
    return hmac.compare_digest(supplied_signature, expected)


@app.post("/api/unlock")
async def unlock_invitation(data: UnlockRequest, request: Request):
    if not BOT_TOKEN or len(INVITE_PIN) != 4 or not INVITE_PIN.isdigit():
        raise HTTPException(
            status_code=503,
            detail="Serverda BOT_TOKEN va 4 xonali INVITE_PIN sozlanmagan.",
        )
    visitor = client_ip(request)
    now = time.monotonic()
    attempts, blocked_until = failed_unlocks.get(visitor, (0, 0.0))
    if now < blocked_until:
        raise HTTPException(
            status_code=429,
            detail="Juda ko‘p urinish bo‘ldi. Birozdan keyin qayta urin.",
        )
    if not hmac.compare_digest(data.pin, INVITE_PIN):
        attempts += 1
        if attempts >= 5:
            failed_unlocks[visitor] = (0, now + 300)
            raise HTTPException(
                status_code=429,
                detail="5 marta noto‘g‘ri kod kiritildi. 5 daqiqadan keyin urin.",
            )
        failed_unlocks[visitor] = (attempts, 0.0)
        raise HTTPException(status_code=401, detail="Kod noto‘g‘ri.")
    failed_unlocks.pop(visitor, None)
    return {"ok": True, "session_token": sign_session_token()}


def build_report(data:InvitationSubmission,ip_address:str)->str:
    m=data.metadata
    rows=[
      "💌 MAXFIY ONLAYN TAKLIFNOMA","━━━━━━━━━━━━━━━━━━━━",
      f"🕰 Sahifaga kirgan vaqt: {local_time(m.visit_started_at)}",
      f"🔐 Maktub ochilgan vaqt: {local_time(m.unlocked_at)}",
      f"📝 Savollar boshlangan vaqt: {local_time(m.quiz_started_at)}",
      f"📩 Javob yuborilgan vaqt: {local_time(m.submitted_at)}",
      f"⏱ Jami sarflangan vaqt: {format_duration(m.total_seconds)}",
      f"⌛ Savollarga sarflangan vaqt: {format_duration(m.quiz_seconds)}","",
      "📱 QURILMA VA TARMOQ:",
      f"📲 Qurilma: {m.device_type}",f"📱 Model: {m.device_model}",
      f"⚙️ Operatsion tizim: {m.platform}",f"🌐 Brauzer: {m.browser}",
      f"🖥 Ekran: {m.screen}",f"🌍 IP manzil: {ip_address}",
      f"🕓 Vaqt zonasi: {m.timezone}","","💗 JAVOBLAR:"
    ]
    rows += [f"{i}. {answer}" for i,answer in enumerate(data.answers,1)]
    rows += ["",f"📅 Uchrashuv sanasi: {data.meeting_date}",f"🕒 Uchrashuv vaqti: {data.meeting_time}",f"📍 Uchrashuv joyi: {data.meeting_place}","","👨‍🏫 Muallif: Bektoshev Otabek (@otabekbektoshev)"]
    text="\n".join(rows)
    return text if len(text)<=4000 else text[:3940]+"\n… hisobot qisqartirildi"

@app.post("/api/answers")
async def submit_answers(data:InvitationSubmission,request:Request):
    if not BOT_TOKEN:raise HTTPException(status_code=503,detail="Telegram BOT_TOKEN serverda sozlanmagan.")
    if not ADMIN_CHAT_ID:raise HTTPException(status_code=503,detail="ADMIN_CHAT_ID serverda sozlanmagan.")
    bearer = request.headers.get("authorization", "")
    session_token = bearer[7:].strip() if bearer.lower().startswith("bearer ") else ""
    if not valid_session_token(session_token):
        raise HTTPException(status_code=401,detail="Taklifnomani avval maxfiy kod bilan och.")
    report=build_report(data,client_ip(request))
    try:
        response=await request.app.state.telegram_client.post(f"{TELEGRAM_API}/sendMessage",json={"chat_id":ADMIN_CHAT_ID,"text":report})
        response.raise_for_status();payload=response.json()
        if not payload.get("ok"):raise RuntimeError(payload.get("description","Telegram API xatosi"))
    except (httpx.HTTPError,ValueError,RuntimeError) as exc:
        print(f"Telegram yuborish xatosi: {type(exc).__name__}")
        raise HTTPException(status_code=502,detail="Telegramga hisobot yuborilmadi. Bot sozlamalarini tekshiring.") from exc
    return {"ok":True}
