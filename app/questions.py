"""Single source of truth for quiz questions and allowed answers."""

QUESTIONS = [
    {
        "id": "mood",
        "text": "Bugun kayfiyatingiz qanday?",
        "emoji": "🌷",
        "options": ["Ajoyib", "Yaxshi", "Oddiy", "Biroz charchaganman"],
    },
    {
        "id": "surprise",
        "text": "Qaysi kichik syurpriz sizni ko‘proq xursand qiladi?",
        "emoji": "🎁",
        "options": ["Gul", "Shirinlik", "Kutilmagan sayr", "Samimiy maktub"],
    },
    {
        "id": "evening",
        "text": "Ideal kechki vaqt qanday o‘tadi?",
        "emoji": "🌙",
        "options": ["Shahar bo‘ylab sayr", "Film va sokin muhit", "Uzoq suhbat", "Sevimli mashg‘ulot"],
    },
    {
        "id": "music",
        "text": "Kayfiyatingizni ko‘taradigan musiqa qaysi?",
        "emoji": "🎧",
        "options": ["Romantik qo‘shiqlar", "Quvnoq pop", "Sokin instrumental", "Kayfiyatga qarab"],
    },
    {
        "id": "quality",
        "text": "Insondagi qaysi fazilat siz uchun muhimroq?",
        "emoji": "💗",
        "options": ["Samimiylik", "Hazilkashlik", "Eʼtibor", "Ishonchlilik"],
    },
    {
        "id": "again",
        "text": "Yana shunday savollarga javob berishni xohlaysizmi?",
        "emoji": "✨",
        "options": ["Albatta!", "Ha, qiziqarli ekan", "Keyinroq"],
    },
]

QUESTION_MAP = {question["id"]: question for question in QUESTIONS}
