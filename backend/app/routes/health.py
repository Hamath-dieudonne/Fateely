from fastapi import APIRouter
from app.schemas import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health():
    """Endpoint de santé — utilisé par Railway et les tests."""
    return {"status": "ok", "version": "1.0.0"}
