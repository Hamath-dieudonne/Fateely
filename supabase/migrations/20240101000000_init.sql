-- Activer pgvector
create extension if not exists vector;

-- Sauvegardes
create table saves (
  id               uuid default gen_random_uuid() primary key,
  user_id          uuid not null default 'a0000000-0000-0000-0000-000000000001',
  url              text,
  source_type      text not null,            -- 'url' | 'pdf' | 'text'
  status           text not null default 'processing', -- 'processing' | 'ready' | 'failed'
  title            text,
  content          text,                     -- contenu brut, max 100 000 caractères
  excerpt          text,                     -- 8 000 premiers caractères pour analyse IA
  summary          text,
  tags             text[],
  content_type     text,                     -- 'job_offer' | 'program' | 'article' | 'other'
  deadline         timestamptz,
  urgency          text,                     -- 'high' | 'medium' | 'low'
  importance_score integer,                  -- 1 à 10
  access_count     integer default 0,
  last_accessed_at timestamptz,
  embedding        vector(384),
  created_at       timestamptz default now()
);

-- Rappels
create table reminders (
  id           uuid default gen_random_uuid() primary key,
  save_id      uuid references saves(id) on delete cascade,
  scheduled_at timestamptz,
  sent         boolean default false,
  email        text,
  created_at   timestamptz default now()
);

-- Index vectoriel explicite
create index saves_embedding_idx
  on saves
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 50);

-- Activer Realtime
alter publication supabase_realtime add table saves;

-- Recherche sémantique (uniquement les saves 'ready')
create or replace function match_saves(
  query_embedding vector(384),
  match_count int default 5
)
returns table (
  id uuid,
  title text,
  summary text,
  content text,
  url text,
  tags text[],
  content_type text,
  deadline timestamptz,
  urgency text,
  importance_score integer,
  similarity float
)
language sql stable
as $$
  select
    id, title, summary, content, url, tags, content_type, deadline, urgency, importance_score,
    1 - (embedding <=> query_embedding) as similarity
  from saves
  where status = 'ready'
  order by embedding <=> query_embedding
  limit match_count;
$$;

-- Incrément atomique accès
create or replace function increment_access(save_id uuid, accessed_at timestamptz)
returns void language sql as $$
  update saves
  set access_count = access_count + 1,
      last_accessed_at = accessed_at
  where id = save_id;
$$;
