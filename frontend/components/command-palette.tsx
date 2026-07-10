'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Search,
  Library,
  MessagesSquare,
  Bell,
  BarChart3,
  Settings,
  Plus,
  FileText,
  CornerDownLeft,
  Loader2,
} from 'lucide-react'
import { useApp } from '@/components/providers/app-provider'
import { fetchSaves, type Save } from '@/services/api'
import { cn } from '@/lib/utils'

type Item = {
  id: string
  label: string
  hint?: string
  icon: React.ElementType
  action: () => void
  group: string
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setSaveOpen } = useApp()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [saves, setSaves] = useState<Save[]>([])
  const [loadingSaves, setLoadingSaves] = useState(false)

  // Charger les saves pour les afficher dans la palette de commandes
  useEffect(() => {
    if (commandOpen && saves.length === 0) {
      setLoadingSaves(true)
      fetchSaves()
        .then((data) => { setSaves(data); setLoadingSaves(false) })
        .catch(() => setLoadingSaves(false))
    }
  }, [commandOpen])

  const go = (href: string) => {
    router.push(href)
    setCommandOpen(false)
  }

  const items = useMemo<Item[]>(() => {
    const nav: Item[] = [
      { id: 'lib', label: 'Go to Library', icon: Library, group: 'Navigation', action: () => go('/') },
      { id: 'chat', label: 'Go to AI Assistant', icon: MessagesSquare, group: 'Navigation', action: () => go('/chat') },
      { id: 'rem', label: 'Go to Reminders', icon: Bell, group: 'Navigation', action: () => go('/reminders') },
      { id: 'ana', label: 'Go to Analytics', icon: BarChart3, group: 'Navigation', action: () => go('/analytics') },
      { id: 'set', label: 'Go to Settings', icon: Settings, group: 'Navigation', action: () => go('/settings') },
      {
        id: 'save',
        label: 'Save new item',
        hint: 'URL, PDF or Text',
        icon: Plus,
        group: 'Actions',
        action: () => { setCommandOpen(false); setSaveOpen(true) },
      },
    ]
    const docs: Item[] = saves.slice(0, 8).map((s) => ({
      id: s.id,
      label: s.title || 'Sans titre',
      hint: s.url ? (() => { try { return new URL(s.url!).hostname.replace('www.', '') } catch { return s.source_type } })() : s.source_type,
      icon: FileText,
      group: 'Documents',
      action: () => go(`/document/${s.id}`),
    }))
    return [...nav, ...docs]
  }, [saves])

  const filtered = useMemo(() => {
    if (!query.trim()) return items
    const q = query.toLowerCase()
    return items.filter((i) => i.label.toLowerCase().includes(q))
  }, [items, query])

  useEffect(() => { setActive(0) }, [query, commandOpen])
  useEffect(() => { if (!commandOpen) setQuery('') }, [commandOpen])

  const groups = useMemo(() => {
    const map = new Map<string, Item[]>()
    filtered.forEach((i) => {
      if (!map.has(i.group)) map.set(i.group, [])
      map.get(i.group)!.push(i)
    })
    return Array.from(map.entries())
  }, [filtered])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      filtered[active]?.action()
    } else if (e.key === 'Escape') {
      setCommandOpen(false)
    }
  }

  let runningIndex = -1

  return (
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm"
          onClick={() => setCommandOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border glass-strong shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search or jump to…"
                className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                ESC
              </kbd>
            </div>

            <div className="max-h-[50vh] overflow-y-auto scrollbar-thin p-2">
              {loadingSaves && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                </div>
              )}
              {!loadingSaves && filtered.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No results for &ldquo;{query}&rdquo;
                </p>
              )}
              {groups.map(([group, groupItems]) => (
                <div key={group} className="mb-1">
                  <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {group}
                  </p>
                  {groupItems.map((item) => {
                    runningIndex += 1
                    const idx = runningIndex
                    const Icon = item.icon
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActive(idx)}
                        onClick={item.action}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                          active === idx ? 'bg-primary/15 text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="flex-1 truncate text-foreground">{item.label}</span>
                        {item.hint && (
                          <span className="truncate text-xs text-muted-foreground">{item.hint}</span>
                        )}
                        {active === idx && <CornerDownLeft className="size-3.5 text-primary" />}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
