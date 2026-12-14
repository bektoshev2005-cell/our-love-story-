"""Quiz questions preserved from the supplied prototype."""

QUESTIONS = [
    {
        "id": "mood",
        "text": "Bugun kayfiyatingiz qanday? 😊",
        "emoji": "😊",
        "options": ["Ajoyib", "Yaxshi", "Oddiy", "Biroz charchaganman"],
    },
    {
        "id": "gift",
        "text": "Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁",
        "emoji": "🎁",
        "options": ["Gul", "Shirinlik", "Kutilmagan syurpriz", "Samimiy maktub"],
    },
    {
        "id": "free_time",
        "text": "Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?",
        "emoji": "🌷",
        "options": ["Sayr qilish", "Film ko‘rish", "Suhbatlashish", "Kitob o‘qish"],
    },
    {
        "id": "again",
        "text": "Yana shunday savollarga javob berishni xohlaysizmi? ❤️",
        "emoji": "❤️",
        "options": ["Albatta!", "Ha, qiziqarli ekan", "Keyinroq"],
    },
]

QUESTION_MAP = {question["id"]: question for question in QUESTIONS}
