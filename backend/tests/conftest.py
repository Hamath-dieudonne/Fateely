import os
# Les env vars doivent être définies AVANT tout import de app.*
# car get_supabase() et get_groq() lisent os.environ au moment de l'appel.
os.environ.setdefault("SUPABASE_URL", "https://test.supabase.co")
os.environ.setdefault("SUPABASE_KEY", "test-key")
os.environ.setdefault("GROQ_API_KEY", "test-key")
os.environ.setdefault("HF_API_KEY", "test-key")
os.environ.setdefault("USER_EMAIL", "test@example.com")
os.environ.setdefault("DEMO_USER_ID", "a0000000-0000-0000-0000-000000000001")

import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

MOCK_SAVE = {
    "id": "11111111-1111-1111-1111-111111111111",
    "user_id": "a0000000-0000-0000-0000-000000000001",
    "url": "https://example.com/post",
    "source_type": "url",
    "status": "processing",
    "title": None,
    "summary": None,
    "tags": [],
    "content_type": None,
    "deadline": None,
    "urgency": None,
    "importance_score": None,
    "access_count": 0,
    "last_accessed_at": None,
    "created_at": "2024-01-01T00:00:00+00:00",
}

MOCK_ANALYSIS = {
    "title": "Offre d'emploi : Développeur Python",
    "summary": "Poste de développeur Python chez Example Corp.",
    "tags": ["python", "backend", "emploi"],
    "content_type": "job_offer",
    "deadline": "2026-06-15T00:00:00Z",
    "urgency": "high",
    "importance_score": 8,
    "reminder_plan": [-5, -1],
}

MOCK_EMBEDDING = [0.1] * 384

MOCK_EXTRACTED = {
    "content": "Contenu complet de l'article sur plusieurs paragraphes...",
    "excerpt": "Extrait de l'article pour analyse IA...",
    "html_title": "Offre d'emploi : Développeur Python",
}

MOCK_SOURCES = [
    {
        "id": "11111111-1111-1111-1111-111111111111",
        "title": "Offre d'emploi : Développeur Python",
        "summary": "Poste de développeur Python chez Example Corp.",
        "content": "Contenu complet...",
        "url": "https://example.com/post",
        "tags": ["python", "emploi"],
        "similarity": 0.92,
    }
]


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as c:
        yield c
