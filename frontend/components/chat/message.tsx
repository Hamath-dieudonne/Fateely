'use client'

import { motion } from 'framer-motion'
import { Sparkles, FileText, Gauge, Copy, ThumbsUp, ThumbsDown } from 'lucide-react'
import { Markdown } from '@/components/chat/markdown'
import { Badge } from '@/components/ui/badge'
import type { ChatMessage } from '@/lib/data'
import { cn } from '@/lib/utils'

function Confidence({ value }: { value: number }) {
  const color =
    value >= 85 ? 'var(--success)' : value >= 60 ? 'var(--warning)' : 'var(--error)'
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Gauge className="size-3.5" />
      <span>Confidence</span>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="font-medium" style={{ color }}>
        {value}%
      </span>
    </div>
  )
}

export function Message({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end"
      >
        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-lg shadow-primary/20">
          {message.content}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3"
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/20">
        <Sparkles className="size-4 text-white" />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        {message.summary && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" /> Summary
            </p>
            <p className="text-sm text-foreground/90">{message.summary}</p>
          </div>
        )}

        <div className="rounded-2xl rounded-tl-md border border-border bg-card p-4">
          <Markdown>{message.content}</Markdown>
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Sources</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {message.sources.map((s) => (
                <div
                  key={s.id}
                  className="group flex items-start gap-2.5 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <FileText className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{s.title}</p>
                    <p className="line-clamp-2 text-[11px] text-muted-foreground">{s.snippet}</p>
                  </div>
                  <Badge variant="accent" className="shrink-0">
                    {Math.round(s.score * 100)}%
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-4">
          {message.confidence !== undefined && <Confidence value={message.confidence} />}
          <div className="ml-auto flex items-center gap-1">
            {[Copy, ThumbsUp, ThumbsDown].map((Icon, i) => (
              <button
                key={i}
                type="button"
                aria-label="Message action"
                className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Icon className="size-3.5" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function ThinkingBubble() {
  return (
    <div className="flex gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent">
        <Sparkles className="size-4 text-white" />
      </div>
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-2 rounded-full bg-primary"
              animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">Searching your knowledge base…</span>
      </div>
    </div>
  )
}

export { Confidence }
