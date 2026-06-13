from supabase import create_client
from fastapi import HTTPException
from datetime import datetime, timedelta, timezone
import os


def get_supabase():
    """
    Factory function pour créer le client Supabase.
    Appelée à l'intérieur de chaque fonction pour éviter la création
    au chargement du module (problème avec pytest qui importe avant
    que les variables d'env soient chargées).
    """
    return create_client(
        os.environ["SUPABASE_URL"],
        os.environ["SUPABASE_KEY"]
    )


DEMO_USER_ID = os.getenv("DEMO_USER_ID", "a0000000-0000-0000-0000-000000000001")


def _compute_reminder_dates(analysis: dict) -> list[str]:
    """
    Calcule les dates de rappel à partir du plan et de la deadline.
    Fallback : si toutes les dates calculées sont passées, rappel dans 1 heure.
    """
    now = datetime.now(timezone.utc)
    reminder_dates = []

    if analysis.get("deadline"):
        try:
            deadline = datetime.fromisoformat(analysis["deadline"].replace("Z", "+00:00"))
            for days in analysis.get("reminder_plan", [-1]):
                rd = deadline + timedelta(days=days)
                if rd > now:
                    reminder_dates.append(rd.isoformat())
        except ValueError:
            pass
    else:
        for days in analysis.get("reminder_plan", [7]):
            reminder_dates.append((now + timedelta(days=days)).isoformat())

    # Fallback : si aucune date future calculée, rappel dans 1 heure
    if not reminder_dates:
        reminder_dates.append((now + timedelta(hours=1)).isoformat())

    return reminder_dates


async def create_save_stub(url: str, source_type: str) -> dict:
    """
    Crée une entrée status='processing' immédiatement.
    Déclenche Supabase Realtime → frontend affiche ⏳.
    """
    supabase = get_supabase()
    try:
        result = supabase.table("saves").insert({
            "user_id": DEMO_USER_ID,
            "url": url,
            "source_type": source_type,
            "status": "processing",
        }).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur création entrée. ({str(e)})")


async def update_save(
    save_id: str,
    content: str,
    excerpt: str,
    analysis: dict,
    embedding: list[float]
) -> dict:
    """
    Met à jour avec le contenu analysé, status='ready'.
    Déclenche Supabase Realtime → frontend affiche ✅.
    """
    # Garde-fou : embedding vide ou dimensions incorrectes → erreur explicite
    if not embedding or len(embedding) != 384:
        await mark_save_failed(save_id)
        raise HTTPException(
            status_code=500,
            detail=f"Embedding invalide (longueur={len(embedding) if embedding else 0}). Save marqué failed."
        )
    supabase = get_supabase()
    reminder_dates = _compute_reminder_dates(analysis)

    try:
        result = supabase.table("saves").update({
            "status": "ready",
            "title": analysis["title"],
            "summary": analysis["summary"],
            "content": content,
            "excerpt": excerpt,
            "tags": analysis.get("tags", []),
            "content_type": analysis.get("content_type", "other"),
            "deadline": analysis.get("deadline"),
            "urgency": analysis.get("urgency", "low"),
            "importance_score": analysis.get("importance_score", 5),
            "embedding": embedding,
        }).eq("id", save_id).execute()
    except Exception as e:
        await mark_save_failed(save_id)
        raise HTTPException(status_code=500, detail=f"Erreur mise à jour. ({str(e)})")

    saved = result.data[0]
    for rd in reminder_dates:
        supabase.table("reminders").insert({
            "save_id": saved["id"],
            "scheduled_at": rd,
            "email": os.getenv("USER_EMAIL")
        }).execute()

    return saved


async def mark_save_failed(save_id: str):
    """Passe status='failed'. Déclenche Realtime → frontend affiche ❌."""
    supabase = get_supabase()
    supabase.table("saves").update({"status": "failed"}).eq("id", save_id).execute()


async def record_access(save_id: str):
    """
    Incrémente access_count et met à jour last_accessed_at.
    Alimente le futur moteur de rappel :
    importance_score + ancienneté + fréquence d'accès = score de rappel.
    """
    supabase = get_supabase()
    now = datetime.now(timezone.utc).isoformat()
    supabase.rpc("increment_access", {"save_id": save_id, "accessed_at": now}).execute()


async def semantic_search(query_embedding: list[float], limit: int = 5) -> list[dict]:
    """Recherche vectorielle via pgvector (match_saves SQL function)."""
    supabase = get_supabase()
    try:
        result = supabase.rpc("match_saves", {
            "query_embedding": query_embedding,
            "match_count": limit
        }).execute()
        return result.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur recherche vectorielle. ({str(e)})")


def get_all_saves() -> list[dict]:
    """Retourne toutes les sauvegardes de l'utilisateur démo, triées par date."""
    supabase = get_supabase()
    result = supabase.table("saves").select(
        "id, user_id, url, source_type, status, title, summary, tags, "
        "content_type, deadline, urgency, importance_score, "
        "access_count, last_accessed_at, created_at"
    ).eq("user_id", DEMO_USER_ID).order("created_at", desc=True).execute()
    return result.data or []


def get_save_by_id(save_id: str) -> dict:
    """Retourne un save complet par ID, incluant le contenu brut."""
    supabase = get_supabase()
    result = supabase.table("saves").select("*").eq("id", save_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Sauvegarde introuvable.")
    return result.data[0]
