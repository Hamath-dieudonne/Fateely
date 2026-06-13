from openai import AsyncOpenAI  # Groq est compatible avec le client OpenAI
from fastapi import HTTPException
import httpx
import os
import json

EXPECTED_EMBEDDING_DIM = 384  # intfloat/multilingual-e5-small produit des vecteurs de 384 dimensions


def get_groq() -> AsyncOpenAI:
    """
    Factory function pour le client Groq.
    Groq est 100% compatible avec le client openai Python.
    Modèle : llama-3.1-8b-instant — rapide, gratuit, sans carte bancaire.
    """
    return AsyncOpenAI(
        api_key=os.environ["GROQ_API_KEY"],
        base_url="https://api.groq.com/openai/v1"
    )


ANALYZE_PROMPT = """
Tu es un assistant qui analyse du contenu web ou documentaire sauvegardé par un professionnel.

Contenu (extrait) :
{excerpt}

Titre HTML extrait de la page :
{html_title}

Réponds UNIQUEMENT en JSON valide, sans markdown :
{{
  "title": "titre final (HTML si clair, sinon génère un titre concis)",
  "summary": "résumé en 2-3 phrases",
  "tags": ["tag1", "tag2", "tag3"],
  "content_type": "job_offer | program | article | other",
  "deadline": "ISO 8601 ou null",
  "urgency": "high | medium | low",
  "importance_score": 7,
  "reminder_plan": [-5, -1]
}}

Règles :
- title : préfère le titre HTML s'il est clair. Sinon génère un titre concis.
- deadline : date limite explicite si présente, format ISO 8601 (ex: 2026-06-15T00:00:00Z)
- reminder_plan avec deadline : négatifs = X jours AVANT
- reminder_plan sans deadline : positifs = X jours APRÈS (ex: [7])
- urgency high = deadline dans moins de 7 jours ou contenu très actionnable
- importance_score : 1 (info générale) → 10 (opportunité critique)
"""


async def analyze_content(excerpt: str, html_title: str = None) -> dict:
    """
    Analyse le contenu via Groq (llama-3.1-8b-instant).
    Limite : excerpt tronqué à 6000 caractères maximum avant envoi.
    """
    client = get_groq()
    try:
        response = await client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": ANALYZE_PROMPT.format(
                excerpt=excerpt[:6000],
                html_title=html_title or "Non disponible"
            )}],
            response_format={"type": "json_object"}
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Échec analyse Groq. ({str(e)})")


async def _hf_embed(text: str) -> list[float]:
    """
    Génère un embedding via Hugging Face Inference API.
    Modèle : intfloat/multilingual-e5-small
    Dimension : 384 — gratuit, sans carte bancaire.

    IMPORTANT — multilingual-e5-small requiert des préfixes spécifiques :
    - Documents à indexer : "passage: " + text
    - Requêtes de recherche : "query: " + text
    Ces préfixes sont ajoutés par generate_embedding() et generate_query_embedding().
    Ne jamais appeler _hf_embed() directement avec du texte brut.
    """
    hf_key = os.environ["HF_API_KEY"]
    url = "https://router.huggingface.co/hf-inference/models/intfloat/multilingual-e5-small/pipeline/feature-extraction"
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            url,
            headers={"Authorization": f"Bearer {hf_key}"},
            json={"inputs": text, "options": {"wait_for_model": True}}
        )
        response.raise_for_status()
        data = response.json()
        # L'API retourne [[float, ...]] pour une seule entrée
        if isinstance(data, list) and isinstance(data[0], list):
            return data[0]
        return data


async def generate_embedding(title: str, summary: str, excerpt: str) -> list[float]:
    """
    Embedding enrichi pour les documents sauvegardés.
    Modèle : intfloat/multilingual-e5-small (dim=384) via Hugging Face Inference API.
    Limite : excerpt tronqué à 3000 caractères maximum.

    Préfixe "passage: " requis par multilingual-e5-small pour les documents à indexer.
    Sans ce préfixe, la qualité du retrieval est significativement dégradée.
    """
    raw_text = f"{title}\n{summary}\n{excerpt[:3000]}"
    text = f"passage: {raw_text}"
    try:
        embedding = await _hf_embed(text)
        if len(embedding) != EXPECTED_EMBEDDING_DIM:
            raise HTTPException(
                status_code=500,
                detail=f"Dimension embedding invalide : attendu {EXPECTED_EMBEDDING_DIM}, reçu {len(embedding)}."
            )
        return embedding
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Échec génération embedding. ({str(e)})")


async def generate_query_embedding(question: str) -> list[float]:
    """
    Embedding dédié aux requêtes de chat.
    Même modèle que generate_embedding pour cohérence de l'espace vectoriel.

    Préfixe "query: " requis par multilingual-e5-small pour les requêtes de recherche.
    Doit être différent du préfixe "passage: " utilisé pour les documents.
    """
    text = f"query: {question[:3000]}"
    try:
        embedding = await _hf_embed(text)
        if len(embedding) != EXPECTED_EMBEDDING_DIM:
            raise HTTPException(
                status_code=500,
                detail=f"Dimension embedding invalide : attendu {EXPECTED_EMBEDDING_DIM}, reçu {len(embedding)}."
            )
        return embedding
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Échec génération embedding requête. ({str(e)})")


async def chat_with_sources(question: str, sources: list[dict]) -> str:
    """Répond basé uniquement sur les sources. Citations structurées obligatoires."""
    client = get_groq()
    sources_text = "\n\n".join([
        f"[Source {i+1}]\n"
        f"Titre : {s['title']}\n"
        f"Résumé : {s['summary']}\n"
        f"Type de document : {s.get('content_type') or 'N/A'}\n"
        f"Date limite (deadline) : {s.get('deadline') or 'N/A'}\n"
        f"Urgence : {s.get('urgency') or 'N/A'}\n"
        f"Score d'importance : {s.get('importance_score') or 'N/A'}\n"
        f"Contenu : {s['content'][:1000]}\n"
        f"URL : {s.get('url') or 'N/A'}"
        for i, s in enumerate(sources)
    ])
    sources_refs = "\n".join([
        f"[Source {i+1}] {s['title']} — {s.get('url') or 'N/A'}"
        for i, s in enumerate(sources)
    ])
    prompt = f"""
Tu es un assistant personnel. Réponds UNIQUEMENT à partir des documents ci-dessous.
Si la réponse n'est pas dans les documents, dis-le clairement.

Documents :
{sources_text}

Question : {question}

Format obligatoire :

[Réponse en 2-4 paragraphes]

---
Sources utilisées :
{sources_refs}
"""
    try:
        response = await client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}]
        )
        return response.choices[0].message.content
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Échec génération réponse. ({str(e)})")
