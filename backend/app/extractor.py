import httpx
import fitz  # PyMuPDF
from bs4 import BeautifulSoup
from fastapi import HTTPException

MAX_CONTENT_LENGTH = 100_000  # garde-fou : ~100k caractères max en base


async def extract_from_url(url: str) -> dict:
    """
    Extrait le contenu via Jina Reader.
    Tente d'extraire le vrai titre HTML (fallback : titre généré par l'IA).
    Retourne : {content, excerpt, html_title}

    Note : url doit être une str. Appeler str(req.url) avant d'appeler cette fonction.
    """
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            jina_response = await client.get(f"https://r.jina.ai/{url}")
            jina_response.raise_for_status()
            content = jina_response.text.strip()

            if len(content) < 100:
                raise HTTPException(
                    status_code=422,
                    detail="Contenu insuffisant. Vérifie que l'URL est accessible."
                )

            html_title = None
            try:
                html_response = await client.get(url, follow_redirects=True, timeout=10)
                soup = BeautifulSoup(html_response.text, "html.parser")
                tag = soup.find("title")
                if tag and tag.text.strip():
                    html_title = tag.text.strip()[:200]
            except Exception:
                pass

            return {
                "content": content[:MAX_CONTENT_LENGTH],
                "excerpt": content[:8000],
                "html_title": html_title
            }

    except HTTPException:
        raise
    except httpx.TimeoutException:
        raise HTTPException(status_code=422, detail="URL inaccessible : timeout.")
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=422,
            detail=f"URL inaccessible : statut {e.response.status_code}."
        )


def extract_from_pdf(file_bytes: bytes) -> dict:
    """Extrait le texte d'un PDF via PyMuPDF."""
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        content = "".join(page.get_text() for page in doc).strip()
        if len(content) < 100:
            raise HTTPException(status_code=422, detail="PDF illisible ou trop court.")
        return {
            "content": content[:MAX_CONTENT_LENGTH],
            "excerpt": content[:8000],
            "html_title": None
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Impossible de lire le PDF : {str(e)}")


def extract_from_text(text: str) -> dict:
    """Valide et retourne le texte brut fourni par l'utilisateur."""
    text = text.strip()
    if len(text) < 50:
        raise HTTPException(status_code=422, detail="Texte trop court (minimum 50 caractères).")
    return {
        "content": text[:MAX_CONTENT_LENGTH],
        "excerpt": text[:8000],
        "html_title": None
    }
