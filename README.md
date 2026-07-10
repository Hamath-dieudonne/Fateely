# Fateely — Assistant documentaire IA

Fateely est un assistant documentaire personnel basé sur une architecture RAG (Retrieval-Augmented Generation). Sauvegardez des liens, PDFs ou textes — l'IA extrait, résume et indexe le contenu. Interrogez vos documents via une interface chat : les réponses citent les sources. Des rappels intelligents sont envoyés par email selon les deadlines détectées.

---

## Diagramme de flux

```
URL / PDF / Texte
      ↓
POST /save/url  ← retour HTTP immédiat < 2s
      ↓
save(status=processing) → Supabase Realtime → Frontend ⏳
      ↓ BackgroundTask (async)
Extraction (Jina Reader / PyMuPDF / texte brut)
      ↓
Groq llama-3.1-8b-instant
→ titre, résumé, tags, content_type, deadline, urgency, importance_score
      ↓
HuggingFace intfloat/multilingual-e5-small (dim=384)
→ embedding vectoriel ("passage: " + titre + résumé + extrait[:3000])
      ↓
Supabase update(status=ready) → Realtime → Frontend ✅
      ↓
Supabase insert(reminders) ← dates calculées depuis deadline + reminder_plan

Chat RAG Sécurisé (Fateely-v2) :
Question → Security Check: Input Sanitizer (détection Prompt Injection)
         → Security Check: PII Masking (détection e-mail, téléphone, carte de crédit)
         → Response Cache (évite les appels Groq redondants pour la même question)
         → "query: " + question[:3000] → embedding (dim=384)
         → pgvector match_saves() top-5 (cosine similarity)
         → Groq chat_with_sources()
         → Security Check: Output Validator (Harmful patterns & PII leak check)
         → Réponse + [Source N]

Rappels :
POST /jobs/process-reminders (Railway Scheduler)
→ reminders WHERE sent=false AND scheduled_at ≤ now
→ Resend API email → reminders.sent = true
```

---

## Stack technique

| Couche | Outil |
|---|---|
| Backend | FastAPI (Python 3.11+) |
| Sécurité / Cache | Fateely-v2 Input Sanitizer (Jailbreak protection), PII Masking, Output Validator, Response Cache |
| Background tasks | FastAPI BackgroundTasks |
| Base de données | Supabase (PostgreSQL + pgvector + Realtime) |
| IA (LLM) | Groq API — `llama-3.1-8b-instant` / `llama-3.3-70b-versatile` |
| IA (embeddings) | Hugging Face — `intfloat/multilingual-e5-small` (dim=384, gratuit) |
| Extraction web | Jina Reader (`r.jina.ai`) + BeautifulSoup |
| Extraction PDF | PyMuPDF (`fitz`) |
| Emails | Resend API |
| Tests | pytest + pytest-asyncio + httpx |
| Frontend | Next.js 16 (Turbopack) + React 19 + TypeScript + TailwindCSS v4 |
| Realtime | Supabase Realtime (postgres_changes) |
| Hosting backend | Railway |
| Hosting frontend | Vercel |

---

## Schéma base de données

```sql
saves (
  id               uuid PK,
  user_id          uuid,           -- UUID fixe pour la démo
  url              text,
  source_type      text,           -- 'url' | 'pdf' | 'text'
  status           text,           -- 'processing' | 'ready' | 'failed'
  title            text,
  content          text,           -- max 100 000 caractères
  excerpt          text,           -- 8 000 premiers caractères
  summary          text,
  tags             text[],
  content_type     text,           -- 'job_offer' | 'program' | 'article' | 'other'
  deadline         timestamptz,
  urgency          text,           -- 'high' | 'medium' | 'low'
  importance_score integer,        -- 1 à 10
  access_count     integer,
  last_accessed_at timestamptz,
  embedding        vector(384),    -- intfloat/multilingual-e5-small
  created_at       timestamptz
)

reminders (
  id           uuid PK,
  save_id      uuid → saves(id) ON DELETE CASCADE,
  scheduled_at timestamptz,
  sent         boolean,
  email        text,
  created_at   timestamptz
)
```

**Fonctions SQL :**
- `match_saves(query_embedding, match_count)` — recherche vectorielle cosine, uniquement saves `ready`
- `increment_access(save_id, accessed_at)` — incrément atomique access_count

---

## Endpoints API

| Méthode | Route | Description |
|---|---|---|
| GET | `/health` | Santé de l'API |
| POST | `/save/url` | Sauvegarder une URL (retour < 2s) |
| POST | `/save/pdf` | Sauvegarder un PDF |
| POST | `/save/text` | Sauvegarder du texte |
| GET | `/saves` | Lister toutes les sauvegardes |
| GET | `/saves/{id}` | Détail complet d'une sauvegarde |
| POST | `/saves/{id}/access` | Enregistrer un accès |
| POST | `/chat` | Question RAG sécurisée avec sources citées |
| POST | `/jobs/process-reminders` | Déclencher les rappels emails |

---

## Lancement

### Prérequis
- Python 3.11+
- Node.js 20+
- Compte Supabase (gratuit)
- Clé API Groq (gratuit, sans CB)
- Token Hugging Face (gratuit)

### Base de données (une seule fois)
Exécuter `supabase/migrations/20240101000000_init.sql` dans le SQL Editor Supabase.

### Backend

```bash
cd backend
pip install -r requirements.txt
pip install -r requirements-dev.txt
cp .env.example .env
# Remplir les variables dans .env
python -m uvicorn app.main:app --reload --port 8000
```

### Tests

```bash
cd backend
pytest -v
```

### Frontend

```bash
cd frontend
npm install --legacy-peer-deps
cp .env.example .env.local
# Remplir les variables NEXT_PUBLIC_
npm run dev
```

---

## Variables d'environnement

### Backend (`backend/.env`)
```env
GROQ_API_KEY=gsk_...
HF_API_KEY=hf_...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJ...
RESEND_API_KEY=re_...
USER_EMAIL=ton@email.com
FRONTEND_URL=http://localhost:3000
DEMO_USER_ID=a0000000-0000-0000-0000-000000000001
CACHE_TTL_SECONDS=300
```

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

---

## Limites assumées

| Limite | Valeur | Raison |
|---|---|---|
| Contenu max en base | 100 000 caractères | Coût stockage Supabase |
| Excerpt pour analyse IA | 6 000 caractères | Contexte Groq gratuit |
| Texte pour embedding | 3 000 caractères | Limites HuggingFace Inference API |
| Résultats RAG | 5 documents | Pertinence vs. contexte LLM |
| Résultats par source dans le chat | 1 000 caractères | Fenêtre de contexte Groq |
| Authentification | UUID fixe démo | Hors scope MVP |

---

## Architecture des fichiers

```
fateely/
├── supabase/migrations/       # SQL init : pgvector, tables, fonctions
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app + CORS + routes + jobs
│   │   ├── schemas.py         # Tous les modèles Pydantic
│   │   ├── database.py        # CRUD Supabase (factory pattern)
│   │   ├── ai.py              # Groq (LLM) + HuggingFace (embeddings)
│   │   ├── extractor.py       # Jina Reader, PyMuPDF, texte brut
│   │   ├── reminders.py       # Resend API + moteur de rappel
│   │   ├── security.py        # Fateely-v2 Input Sanitizer + PII Masker
│   │   ├── cache.py           # Fateely-v2 cache de réponses
│   │   └── routes/
│   │       ├── save.py        # POST /save/* + GET /saves + pipelines
│   │       ├── chat.py        # POST /chat (RAG sécurisé)
│   │       └── health.py      # GET /health
│   └── tests/                 # pytest
└── frontend/
```
