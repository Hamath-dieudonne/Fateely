'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Link2,
  FileText,
  Type,
  Clock,
  Sparkles,
  Share2,
  Bookmark,
  Trash2,
  ExternalLink,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Flame,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { deadlineLabel, daysUntil } from '@/lib/format'
import { PROCESSING_STEPS, type Document } from '@/lib/data'
import { useApp } from '@/components/providers/app-provider'
import { supabase } from '@/services/realtime'

const sourceMeta = {
  url: { icon: Link2, label: 'Link' },
  pdf: { icon: FileText, label: 'PDF' },
  text: { icon: Type, label: 'Note' },
}

function ImportanceRing({ score }: { score: number }) {
  const r = 12
  const c = 2 * Math.PI * r
  const offset = c - (score / 100) * c
  const color =
    score >= 85 ? 'var(--error)' : score >= 70 ? 'var(--warning)' : 'var(--primary)'
  return (
    <div className="relative flex size-8 items-center justify-center" title={`Importance ${score}`}>
      <svg className="size-8 -rotate-90" viewBox="0 0 32 32">
        <circle cx="16" cy="16" r={r} fill="none" stroke="var(--muted)" strokeWidth="3" />
        <circle
          cx="16"
          cy="16"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[9px] font-semibold">{score}</span>
    </div>
  )
}

export function DocumentCard({ doc, index = 0 }: { doc: Document; index?: number }) {
  const { toast } = useApp()
  const router = useRouter()
  const meta = sourceMeta[doc.sourceType]
  const SourceIcon = meta.icon
  const overdue = doc.deadline ? daysUntil(doc.deadline) < 0 : false
  const soon = doc.deadline ? daysUntil(doc.deadline) <= 2 : false

  const handleAskAI = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/chat?docId=${doc.id}&title=${encodeURIComponent(doc.title)}`)
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const { error } = await supabase.from('saves').delete().eq('id', doc.id)
      if (error) throw error
      toast({ title: 'Document supprimé de la bibliothèque', variant: 'success' })
    } catch (err: any) {
      console.error(err)
      toast({ title: 'Erreur lors de la suppression', description: err.message, variant: 'error' })
    }
  }

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toast({ title: 'Favori enregistré', variant: 'success' })
  }

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (doc.url) {
      navigator.clipboard.writeText(doc.url)
      toast({ title: 'Lien copié dans le presse-papier', variant: 'success' })
    } else {
      toast({ title: 'Pas de lien disponible à partager', variant: 'warning' })
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, type: 'spring', stiffness: 260, damping: 26 }}
      whileHover={{ y: -4 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-4 transition-shadow hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5"
    >
      {/* top row */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <SourceIcon className="size-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {meta.label}
            </span>
            {doc.domain && (
              <span className="max-w-[140px] truncate text-xs text-muted-foreground/70">
                {doc.domain}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {doc.status === 'ready' && <ImportanceRing score={doc.importance} />}
          {doc.status === 'processing' && (
            <Badge variant="warning">
              <Loader2 className="animate-spin" /> Processing
            </Badge>
          )}
          {doc.status === 'failed' && (
            <Badge variant="error">
              <AlertTriangle /> Failed
            </Badge>
          )}
        </div>
      </div>

      {/* title + summary */}
      <Link href={`/document/${doc.id}`} className="flex-1">
        <h3 className="mb-1.5 line-clamp-2 font-semibold leading-snug text-balance transition-colors group-hover:text-primary">
          {doc.title}
        </h3>
        {doc.status === 'processing' ? (
          <div className="space-y-2 py-1">
            <p className="text-xs text-primary">
              {PROCESSING_STEPS[doc.processingStep ?? 0]}…
            </p>
            <div className="relative h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-accent"
                initial={{ width: '10%' }}
                animate={{ width: ['10%', '45%', '70%'] }}
                transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
              />
            </div>
          </div>
        ) : doc.status === 'failed' ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            We couldn&apos;t process this source. Try re-fetching it.
          </p>
        ) : (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {doc.summary}
          </p>
        )}
      </Link>

      {/* tags */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {doc.tags.slice(0, 3).map((t) => (
          <Badge key={t} variant="secondary" className="lowercase">
            #{t}
          </Badge>
        ))}
      </div>

      {/* meta row */}
      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" /> {doc.readingTime} min
        </span>
        {doc.deadline && (
          <Badge variant={overdue ? 'error' : soon ? 'warning' : 'outline'}>
            <Flame className="size-3" /> {deadlineLabel(doc.deadline)}
          </Badge>
        )}
        {doc.status === 'ready' && (
          <CheckCircle2 className="ml-auto size-4 text-[var(--success)]" />
        )}
      </div>

      {/* actions (reveal on hover) */}
      <div className="mt-3 flex items-center gap-1 border-t border-border pt-3 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100">
        <Link
          href={`/document/${doc.id}`}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <ExternalLink className="size-3.5" /> Open
        </Link>
        <button
          type="button"
          onClick={handleAskAI}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
        >
          <Sparkles className="size-3.5" /> Ask AI
        </button>
        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleBookmark}
            aria-label="Bookmark"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Bookmark className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Share2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
