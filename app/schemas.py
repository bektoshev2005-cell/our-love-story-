"""Validated request models for public API endpoints."""

from pydantic import BaseModel, Field, field_validator


class SubmittedAnswer(BaseModel):
    question_id: str = Field(min_length=1, max_length=32)
    answer: str = Field(min_length=1, max_length=120)

    @field_validator("question_id", "answer")
    @classmethod
    def strip_values(cls, value: str) -> str:
        return value.strip()


class AnswerSubmission(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    answers: list[SubmittedAnswer] = Field(min_length=1, max_length=12)
    consent: bool
    website: str = Field(default="", max_length=200)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Ism kamida 2 ta belgidan iborat bo‘lishi kerak.")
        return cleaned
