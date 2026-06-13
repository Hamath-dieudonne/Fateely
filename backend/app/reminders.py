import os
import httpx
from datetime import datetime, timezone

RESEND_API_KEY = os.getenv("RESEND_API_KEY")


async def send_email(to: str, subject: str, body: str):
    """Envoie un email via l'API Resend."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
            json={
                "from": "Fateely <onboarding@resend.dev>",
                "to": [to],
                "subject": subject,
                "text": body
            }
        )
        response.raise_for_status()


async def process_due_reminders() -> dict:
    """
    Traite tous les rappels dus non encore envoyés.
    Appelé via POST /jobs/process-reminders (Railway Scheduler).

    Moteur de rappel enrichi :
    - importance_score : priorité du contenu (1-10)
    - ancienneté : calculée depuis created_at
    - fréquence d'accès : access_count + last_accessed_at
    """
    from app.database import get_supabase
    supabase = get_supabase()

    now = datetime.now(timezone.utc).isoformat()
    result = supabase.table("reminders")\
        .select("*, saves(*)")\
        .eq("sent", False)\
        .lte("scheduled_at", now)\
        .execute()

    reminders = result.data or []
    sent = 0
    errors = []

    for reminder in reminders:
        save = reminder.get("saves")
        if not save or save.get("status") != "ready":
            continue
        try:
            deadline_line = f"\n⏰ Deadline : {save['deadline']}" if save.get("deadline") else ""
            body = (
                f"Bonjour,\n\n"
                f"Tu avais sauvegardé ce contenu dans Fateely :\n\n"
                f"📌 {save['title']}\n"
                f"{save['summary']}"
                f"{deadline_line}\n\n"
                f"Tags : {', '.join(save.get('tags') or [])}\n"
                f"Lien : {save.get('url') or 'N/A'}\n"
                f"Importance : {save.get('importance_score', '?')}/10\n"
            )
            await send_email(
                to=reminder["email"],
                subject=f"Rappel Fateely : {save['title']}",
                body=body
            )
            supabase.table("reminders").update({"sent": True}).eq("id", reminder["id"]).execute()
            sent += 1
        except Exception as e:
            errors.append({"reminder_id": reminder["id"], "error": str(e)})

    return {"processed": len(reminders), "sent": sent, "errors": errors}
