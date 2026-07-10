from fastapi import APIRouter, HTTPException
from app.schemas import ChatRequest, ChatResponse, ChatSource
from app.ai import generate_query_embedding, chat_with_sources
from app.database import semantic_search
from app.security import SecurityPipeline
from app.cache import ResponseCache

router = APIRouter()
security_pipeline = SecurityPipeline()
response_cache = ResponseCache()

@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """
    Pipeline RAG complet avec sécurité Fateely-v2 :
    1. Vérification de sécurité (Input Sanitization et PII)
    2. Cache
    3. RAG standard
    4. Validation de sortie
    """
    if len(req.question.strip()) < 5:
        raise HTTPException(status_code=422, detail="Question trop courte.")

    # 1. Vérification de sécurité entrée
    is_allowed, cleaned_question, notes = security_pipeline.check_input(req.question)
    if not is_allowed:
        raise HTTPException(status_code=400, detail=f"Blocked: {notes[0] if notes else 'Security check failed'}")

    # 2. Cache
    cache_key = f"default:{cleaned_question}"
    cached_val = response_cache.get(cache_key)
    if cached_val is not None:
        return cached_val

    # 3. RAG
    embedding = await generate_query_embedding(cleaned_question)
    sources = await semantic_search(embedding, limit=5)

    if not sources:
        res = {
            "answer": "Aucun document pertinent trouvé. Commence par sauvegarder du contenu.",
            "sources": []
        }
        response_cache.set(cache_key, res)
        return res

    answer = await chat_with_sources(cleaned_question, sources)

    # 4. Validation de sortie
    cleaned_answer, warnings = security_pipeline.check_output(answer)

    res = {
        "answer": cleaned_answer,
        "sources": [ChatSource(
            title=s["title"],
            url=s.get("url"),
            similarity=s.get("similarity")
        ) for s in sources]
    }
    
    # 5. Populate Cache
    response_cache.set(cache_key, res)
    return res

