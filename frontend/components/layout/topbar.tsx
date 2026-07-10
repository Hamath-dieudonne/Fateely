'use client'

import { Search, Plus, Bell, Command } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers/app-provider'

export function Topbar() {
  const { setCommandOpen, setSaveOpen } = useApp()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border glass px-4 md:px-6">
      {/* Search */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="group flex h-9 flex-1 items-center gap-2.5 rounded-xl border border-border bg-secondary/50 px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary md:max-w-md"
      >
        <Search className="size-4 shrink-0" />
        <span className="truncate">Search your knowledge base…</span>
        <kbd className="ml-auto hidden items-center gap-0.5 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:flex">
          <Command className="size-2.5" />K
        </kbd>
      </button>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Button
          size="lg"
          className="h-9 gap-1.5 rounded-xl px-3 shadow-lg shadow-primary/20"
          onClick={() => setSaveOpen(true)}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">Quick Add</span>
        </Button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex size-9 items-center justify-center rounded-xl border border-border bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Bell className="size-4" />
          <span className="absolute right-2 top-2 size-2 rounded-full bg-[var(--error)] ring-2 ring-background" />
        </button>

        <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white ring-2 ring-primary/30">
          F
        </div>
      </div>
    </header>
  )
}
