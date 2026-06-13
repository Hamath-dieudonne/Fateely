import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from app.schemas import SaveURLRequest, SaveTextRequest, SaveResponse
from app.extractor import extract_from_url, extract_from_pdf, extract_from_text
from app.ai import analyze_content, generate_embedding
from app.database import (
    create_save_stub, update_save, mark_save_failed,
    get_all_saves, get_save_by_id, record_access
)

router = APIRouter()
logger = logging.getLogger(__name__)


async def process_url_pipeline(save_id: str, url: str):
    """
    Pipeline complet exécuté en arrière-plan (BackgroundTasks).
    Extraction Jina → Analyse IA → Embedding → Update DB.
    Toute exception est loggée avant de marquer le save comme failed.
    Sans le log, la cause de l'erreur est perdue en production.
    """
    try:
        extracted = await extract_from_url(url)
        analysis = await analyze_content(extracted["excerpt"], extracted.get("html_title"))
        embedding = await generate_embedding(
            analysis["title"], analysis["summary"], extracted["excerpt"]
        )
        await update_save(save_id, extracted["content"], extracted["excerpt"], analysis, embedding)
    except Exception as e:
        logger.exception(f"process_url_pipeline failed for save_id={save_id}: {e}")
        await mark_save_failed(save_id)


async def process_content_pipeline(save_id: str, extracted: dict):
    """
    Pipeline pour PDF et texte (contenu déjà extrait avant le retour HTTP).
    Même gestion d'erreur : log complet + mark_save_failed.
    """
    try:
        analysis = await analyze_content(extracted["excerpt"], extracted.get("html_title"))
        embedding = await generate_embedding(
            analysis["title"], analysis["summary"], extracted["excerpt"]
        )
        await update_save(save_id, extracted["content"], extracted["excerpt"], analysis, embedding)
    except Exception as e:
        logger.exception(f"process_content_pipeline failed for save_id={save_id}: {e}")
        await mark_save_failed(save_id)


@router.post("/save/url", response_model=SaveResponse)
async def save_url(req: SaveURLRequest, background_tasks: BackgroundTasks):
    """
    Retourne immédiatement avec stub status='processing'.
    TOUT le pipeline (Jina + analyse + embedding) est en BackgroundTask.
    Objectif : réponse HTTP < 2 secondes.

    str(req.url) est nécessaire car HttpUrl Pydantic v2 est un objet, pas une str.
    """
    url_str = str(req.url)
    stub = await create_save_stub(url_str, "url")
    background_tasks.add_task(process_url_pipeline, stub["id"], url_str)
    return {"success": True, "save": stub}


@router.post("/save/pdf", response_model=SaveResponse)
async def save_pdf(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """
    La lecture du fichier se fait ici (avant BackgroundTask) car
    le fichier uploadé n'est plus accessible après la réponse HTTP.
    background_tasks placé avant file : forme idiomatique FastAPI,
    les paramètres non-Body doivent précéder les paramètres Body/File.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=422, detail="Seuls les fichiers .pdf sont acceptés.")
    extracted = extract_from_pdf(await file.read())
    stub = await create_save_stub(None, "pdf")
    background_tasks.add_task(process_content_pipeline, stub["id"], extracted)
    return {"success": True, "save": stub}


@router.post("/save/text", response_model=SaveResponse)
async def save_text(req: SaveTextRequest, background_tasks: BackgroundTasks):
    """Pipeline texte : validation + stub + background processing."""
    extracted = extract_from_text(req.text)
    stub = await create_save_stub(None, "text")
    background_tasks.add_task(process_content_pipeline, stub["id"], extracted)
    return {"success": True, "save": stub}


@router.get("/saves")
def list_saves():
    """Liste toutes les sauvegardes de l'utilisateur démo."""
    return get_all_saves()


@router.get("/saves/{save_id}")
def get_save(save_id: str):
    """Retourne un save complet par ID, incluant le contenu brut."""
    return get_save_by_id(save_id)


@router.post("/saves/{save_id}/access")
async def access_save(save_id: str):
    """Enregistre un accès : incrémente access_count et last_accessed_at."""
    await record_access(save_id)
    return {"success": True}
