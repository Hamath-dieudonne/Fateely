from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from app.routes import save, chat, health
from app.reminders import process_due_reminders
from app.schemas import RemindersJobResponse

load_dotenv()

app = FastAPI(title="Fateely", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "*")],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(save.router)
app.include_router(chat.router)

jobs_router = APIRouter()


@jobs_router.post("/jobs/process-reminders", response_model=RemindersJobResponse)
async def trigger_reminders():
    """Déclenche le traitement des rappels dus. Appelé par Railway Scheduler."""
    return await process_due_reminders()


app.include_router(jobs_router)
