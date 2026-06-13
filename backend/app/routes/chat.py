from fastapi import APIRouter, HTTPException
from app.schemas import ChatRequest, ChatResponse, ChatSource
from app.ai import generate_query_embedding, chat_with_sources
from app.database import semantic_search

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """
    Pipeline RAG complet :
    1. Génère l'embedding de la question (prefix "query:")
    2. Recherche sémantique pgvector top-5
    3. Génère la réponse citée via Groq
    """
    if len(req.question.strip()) < 5:
        raise HTTPException(status_code=422, detail="Question trop courte.")

    embedding = await generate_query_embedding(req.question)
    sources = await semantic_search(embedding, limit=5)

    if not sources:
        return {
            "answer": "Aucun document pertinent trouvé. Commence par sauvegarder du contenu.",
            "sources": []
        }

    answer = await chat_with_sources(req.question, sources)
    return {
        "answer": answer,
        "sources": [ChatSource(
            title=s["title"],
            url=s.get("url"),
            similarity=s.get("similarity")
        ) for s in sources]
    }
