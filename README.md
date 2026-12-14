# Senga bir taklifim bor ♡

Bu loyiha bitta sodda, telefon ekraniga mos onlayn taklifnoma. Mehmon uchun faqat bitta havola kerak; GitHub va server sozlamalari mehmonning ko‘ziga ko‘rinmaydi.

## Mehmon qanday foydalanadi?
1. Havolani ochadi va maxfiy 4 xonali kodni kiritadi.
2. Qisqa, samimiy maktubni o‘qiydi.
3. To‘rtta sodda savolga javob beradi.
4. Javoblarini ko‘rib chiqib, yuboradi.

## Javoblar qayerga boradi?
FastAPI server javoblarni Telegram Bot API orqali ADMIN_CHAT_ID ga yuboradi. Telegram yuborishi muvaffaqiyatsiz bo‘lsa, sayt muvaffaqiyat sahifasini ko‘rsatmaydi; foydalanuvchiga qayta yuborish imkonini beradi.

## Render sozlamalari
Render Blueprint bitta web service yaratadi. Sayt, CSS, JavaScript va API bitta hostda ishlaydi.

Render → service → Environment:
- BOT_TOKEN — @BotFather bergan yangi bot tokeni (maxfiy).
- ADMIN_CHAT_ID — 1958732682.
- INVITE_PIN — o‘zingiz belgilaydigan 4 xonali kod.

Bot chatini ochib, botga /start yuboring. Environment qiymatlarini saqlagach, service redeploy bo‘lishi kerak.

**Xavfsizlik:** bot tokenini HTML, JavaScript, GitHub yoki chatga yozmang. Oldin chatga yuborilgan tokenni @BotFather orqali bekor qilib, yangisini yarating.

## Tekshiruv
- GET /api/health faqat sozlamalar tayyor yoki yo‘qligini bildiradi; maxfiy qiymatlarni qaytarmaydi.
- POST /api/unlock PINni serverda tekshiradi va qisqa muddatli sessiya beradi.
- POST /api/answers sessiyani tekshiradi va hisobotni Telegramga yuboradi.
- Brauzer faqat javoblar va uchrashuv ma’lumotlarini yuboradi. Yashirin IP yoki qurilma kuzatuvi yo‘q.

## Lokal ishga tushirish
```bash
python -m pip install -r requirements.txt
uvicorn app:app --reload
```

.env faylida yuqoridagi uchta o‘zgaruvchini kiriting.