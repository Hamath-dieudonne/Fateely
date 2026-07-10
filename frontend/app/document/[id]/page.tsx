'use client'

import { useEffect, useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Link2,
  FileText,
  Type,
  Clock,
  Flame,
  Tag,
  Calendar,
  Star,
  ExternalLink,
  Sparkles,
  Loader2,
  AlertTriangle,
  MessageSquare,
  ArrowUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { fetchSaveById, recordAccess, sendChat, type Save, type ChatSource } from '@/services/api'
import { Markdown } from '@/components/chat/markdown'

const sourceMeta = {
  url: { icon: Link2, label: 'Link' },
  pdf: { icon: FileText, label: 'PDF' },
  text: { icon: Type, label: 'Note' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function DocumentPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [doc, setDoc] = useState<Save | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [answer, setAnswer] = useState('')
  const [sources, setSources] = useState<ChatSource[]>([])

  useEffect(() => {
    if (!id) return
    fetchSaveById(id)
      .then((data) => {
        setDoc(data)
        setLoading(false)
        // Enregistrer l'accès
        recordAccess(id).catch(() => {})
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [id])

  const meta = doc ? sourceMeta[doc.source_type as keyof typeof sourceMeta] : null
  const SourceIcon = meta?.icon || Link2

  const importancePct = doc?.importance_score ? doc.importance_score * 10 : 0
  const r = 12
  const c = 2 * Math.PI * r
  const offset = c - (importancePct / 100) * c
  const ringColor =
    importancePct >= 85 ? 'var(--error)' : importancePct >= 70 ? 'var(--warning)' : 'var(--primary)'

  const domain = useMemo(() => {
    if (!doc?.url) return null
    try {
      return new URL(doc.url).hostname.replace('www.', '')
    } catch {
      return null
    }
  }, [doc?.url])

  const handleAsk = async () => {
    if (!question.trim() || asking) return
    setAsking(true)
    setAnswer('')
    setSources([])
    try {
      // On contextualise la question avec le titre du document
      const contextualQuestion = `À propos du document "${doc?.title}": ${question.trim()}`
      const res = await sendChat(contextualQuestion)
      setAnswer(res.answer)
      setSources(res.sources)
    } catch (err: any) {
      setAnswer(`Erreur: ${err.message}`)
    } finally {
      setAsking(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !doc) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <AlertTriangle className="mx-auto mb-4 size-12 text-[var(--error)]" />
        <h2 className="text-lg font-semibold">Document introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">{error || 'Ce document n\'existe pas ou a été supprimé.'}</p>
        <button
          onClick={() => router.back()}
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Retour
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Retour à la bibliothèque
      </button>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/20">
              <SourceIcon className="size-6 text-white" />
            </div>
            <div>
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {meta?.label}
              </span>
              {domain && (
                <p className="text-xs text-muted-foreground/70">{domain}</p>
              )}
            </div>
          </div>

          {doc.importance_score && (
            <div className="relative flex size-10 items-center justify-center" title={`Importance ${importancePct}`}>
              <svg className="size-10 -rotate-90" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r={r} fill="none" stroke="var(--muted)" strokeWidth="3" />
                <circle cx="16" cy="16" r={r} fill="none" stroke={ringColor} strokeWidth="3"
                  strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" />
              </svg>
              <span className="absolute text-[10px] font-semibold">{importancePct}</span>
            </div>
          )}
        </div>

        <h1 className="mt-5 text-2xl font-bold leading-tight">{doc.title || 'Sans titre'}</h1>

        {doc.url && (
          <a
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <ExternalLink className="size-3.5" />
            Voir la source originale
          </a>
        )}

        {/* Status */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {doc.status === 'processing' && (
            <Badge variant="warning"><Loader2 className="animate-spin" /> En cours</Badge>
          )}
          {doc.status === 'ready' && (
            <Badge variant="success">Prêt</Badge>
          )}
          {doc.status === 'failed' && (
            <Badge variant="error"><AlertTriangle /> Échec</Badge>
          )}
          {doc.urgency && (
            <Badge variant={doc.urgency === 'high' ? 'error' : doc.urgency === 'medium' ? 'warning' : 'default'}>
              <Flame className="size-3" /> {doc.urgency === 'high' ? 'Urgent' : doc.urgency === 'medium' ? 'Moyen' : 'Normal'}
            </Badge>
          )}
        </div>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Summary */}
          {doc.summary && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-4 text-primary" /> Résumé IA
              </h2>
              <p className="text-sm leading-relaxed">{doc.summary}</p>
            </section>
          )}

          {/* Original content */}
          {doc.content && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Contenu extrait
              </h2>
              <div className="prose prose-sm dark:prose-invert max-w-none overflow-hidden text-sm leading-relaxed">
                <Markdown>{doc.content.slice(0, 5000)}</Markdown>
                {doc.content.length > 5000 && (
                  <p className="mt-4 text-xs text-muted-foreground italic">
                    ... {(doc.content.length - 5000).toLocaleString()} caractères supplémentaires non affichés.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Ask AI about this document */}
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <MessageSquare className="size-4 text-primary" /> Interrogez l&apos;IA sur ce document
            </h2>
            <div className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                placeholder="Posez une question sur ce document…"
                className="h-10 flex-1 rounded-xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary"
              />
              <button
                onClick={handleAsk}
                disabled={asking || !question.trim()}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20 transition-opacity disabled:opacity-40"
              >
                {asking ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
              </button>
            </div>

            {answer && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4"
              >
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-primary">
                  <Sparkles className="size-3.5" /> Réponse IA
                </p>
                <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                  <Markdown>{answer}</Markdown>
                </div>
                {sources.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Sources</p>
                    {sources.map((s, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <FileText className="size-3.5 shrink-0 text-primary" />
                        <span className="truncate">{s.title}</span>
                        {s.similarity && (
                          <Badge variant="default" className="ml-auto shrink-0">{Math.round(s.similarity * 100)}%</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </section>
        </div>

        {/* Sidebar metadata */}
        <div className="space-y-4">
          {/* Metadata */}
          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Métadonnées</h3>
            <dl className="space-y-3">
              <div className="flex items-start gap-2 text-sm">
                <Calendar className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <dt className="text-xs text-muted-foreground">Créé le</dt>
                  <dd>{formatDate(doc.created_at)}</dd>
                </div>
              </div>
              {doc.deadline && (
                <div className="flex items-start gap-2 text-sm">
                  <Flame className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Deadline</dt>
                    <dd>{formatDate(doc.deadline)}</dd>
                  </div>
                </div>
              )}
              {doc.content_type && (
                <div className="flex items-start gap-2 text-sm">
                  <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Type</dt>
                    <dd className="capitalize">{doc.content_type.replace('_', ' ')}</dd>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2 text-sm">
                <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <dt className="text-xs text-muted-foreground">Accès</dt>
                  <dd>{doc.access_count} fois</dd>
                </div>
              </div>
              {doc.importance_score && (
                <div className="flex items-start gap-2 text-sm">
                  <Star className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Importance</dt>
                    <dd>{doc.importance_score}/10</dd>
                  </div>
                </div>
              )}
            </dl>
          </section>

          {/* Tags */}
          {doc.tags && doc.tags.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Tag className="size-3.5" /> Tags
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {doc.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="lowercase">#{tag}</Badge>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
