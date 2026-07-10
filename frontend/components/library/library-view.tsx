'use client'

import { useMemo, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link2, FileText, Type, Search, LayoutGrid, Rows3, Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/page-header'
import { DocumentCard } from '@/components/library/document-card'
import { useApp } from '@/components/providers/app-provider'
import { mapSaveToDocument, type SourceType } from '@/lib/data'
import { fetchSaves, type Save } from '@/services/api'
import { subscribeToSaves } from '@/services/realtime'
import { cn } from '@/lib/utils'

const filters: { id: SourceType | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'url', label: 'Links' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'text', label: 'Notes' },
]

export function LibraryView() {
  const { setSaveOpen } = useApp()
  const [saves, setSaves] = useState<Save[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<SourceType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    fetchSaves()
      .then((data) => {
        setSaves(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to fetch saves:', err)
        setLoading(false)
      })

    const unsub = subscribeToSaves((payload) => {
      if (payload.eventType === 'INSERT') {
        setSaves((prev) => {
          // Éviter les doublons
          if (prev.some((s) => s.id === payload.new.id)) return prev
          return [payload.new, ...prev]
        })
      } else if (payload.eventType === 'UPDATE') {
        setSaves((prev) =>
          prev.map((s) => (s.id === payload.new.id ? payload.new : s))
        )
      } else if (payload.eventType === 'DELETE') {
        setSaves((prev) => prev.filter((s) => s.id !== payload.old.id))
      }
    })

    return unsub
  }, [])

  const documents = useMemo(() => saves.map(mapSaveToDocument), [saves])

  const filtered = useMemo(() => {
    return documents.filter((d) => {
      const byType = filter === 'all' || d.sourceType === filter
      const byQuery =
        !query.trim() ||
        d.title.toLowerCase().includes(query.toLowerCase()) ||
        d.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()))
      return byType && byQuery
    })
  }, [documents, filter, query])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="My Knowledge Base" subtitle="Save anything. Ask anything.">
        <Button
          variant="outline"
          className="h-9 gap-1.5 rounded-xl px-3"
          onClick={() => setSaveOpen(true)}
        >
          <Link2 className="size-4" /> Save URL
        </Button>
        <Button
          variant="outline"
          className="h-9 gap-1.5 rounded-xl px-3"
          onClick={() => setSaveOpen(true)}
        >
          <FileText className="size-4" /> Upload PDF
        </Button>
        <Button
          className="h-9 gap-1.5 rounded-xl px-3 shadow-lg shadow-primary/20"
          onClick={() => setSaveOpen(true)}
        >
          <Type className="size-4" /> Paste Text
        </Button>
      </PageHeader>

      {/* Controls */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                filter === f.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {filter === f.id && (
                <motion.span
                  layoutId="lib-filter"
                  className="absolute inset-0 rounded-lg bg-primary/15"
                />
              )}
              <span className="relative z-10">{f.label}</span>
            </button>
          ))}
        </div>

        <div className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title or tag…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="hidden items-center gap-1 rounded-xl border border-border bg-card p-1 sm:flex">
          <button
            type="button"
            onClick={() => setLayout('grid')}
            aria-label="Grid view"
            className={cn(
              'flex size-7 items-center justify-center rounded-lg transition-colors',
              layout === 'grid' ? 'bg-primary/15 text-primary' : 'text-muted-foreground',
            )}
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setLayout('list')}
            aria-label="List view"
            className={cn(
              'flex size-7 items-center justify-center rounded-lg transition-colors',
              layout === 'list' ? 'bg-primary/15 text-primary' : 'text-muted-foreground',
            )}
          >
            <Rows3 className="size-4" />
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="mt-24 flex flex-col items-center justify-center text-center">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">Loading your knowledge base...</p>
        </div>
      ) : filtered.length > 0 ? (
        <div
          className={cn(
            'mt-6 grid gap-4',
            layout === 'grid'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1',
          )}
        >
          {filtered.map((doc, i) => (
            <DocumentCard key={doc.id} doc={doc} index={i} />
          ))}
        </div>
      ) : (
        <div className="mt-16 flex flex-col items-center justify-center text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-7" />
          </div>
          <h3 className="text-lg font-medium">Nothing here yet</h3>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Save a link, PDF, or note and Fateely will summarize it for you.
          </p>
          <Button className="mt-4 rounded-xl" onClick={() => setSaveOpen(true)}>
            Save your first item
          </Button>
        </div>
      )}
    </div>
  )
}
