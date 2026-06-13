from pydantic import BaseModel, HttpUrl
from typing import Optional
from datetime import datetime
from uuid import UUID


class SaveURLRequest(BaseModel):
    # HttpUrl valide le format automatiquement (Pydantic v2)
    # Toujours utiliser str(req.url) avant de passer aux fonctions internes
    url: HttpUrl


class SaveTextRequest(BaseModel):
    text: str


class ChatRequest(BaseModel):
    question: str


class SaveResponse(BaseModel):
    success: bool
    save: dict


class ChatSource(BaseModel):
    title: str
    url: Optional[str] = None
    similarity: Optional[float] = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[ChatSource]


class SaveListItem(BaseModel):
    id: UUID
    user_id: UUID
    url: Optional[str] = None
    source_type: str
    status: str
    title: Optional[str] = None
    summary: Optional[str] = None
    tags: Optional[list[str]] = None
    content_type: Optional[str] = None
    deadline: Optional[datetime] = None
    urgency: Optional[str] = None
    importance_score: Optional[int] = None
    access_count: int = 0
    last_accessed_at: Optional[datetime] = None
    created_at: datetime


class RemindersJobResponse(BaseModel):
    processed: int
    sent: int
    errors: list[dict]


class HealthResponse(BaseModel):
    status: str
    version: str
