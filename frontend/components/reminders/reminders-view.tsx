'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check,
  Clock,
  Pencil,
  Mail,
  MailCheck,
  CalendarDays,
  ListTree,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useApp } from '@/components/providers/app-provider'
import { supabase } from '@/services/realtime'

type Priority = 'high' | 'medium' | 'low'

export interface ReminderWithSave {
  id: string
  save_id: string
  scheduled_at: string
  sent: boolean
  email: string
  created_at: string
  // Joins depuis saves
  saves?: {
    id: string
    title: string
    urgency?: Priority
    deadline?: string
    url?: string
  }
}

const priorityFromUrgency = (urgency?: string): Priority => {
  if (urgency === 'high') return 'high'
  if (urgency === 'medium') return 'medium'
  return 'low'
}

const priorityConfig: Record<Priority, { label: string; dot: string; ring: string }> = {
  high: { label: 'High', dot: 'bg-error', ring: 'ring-error/30' },
  medium: { label: 'Medium', dot: 'bg-warning', ring: 'ring-warning/30' },
  low: { label: 'Low', dot: 'bg-success', ring: 'ring-success/30' },
}

function timeRemaining(iso: string) {
  const diff = new Date(iso).getTime() - Date.now()
  const abs = Math.abs(diff)
  const days = Math.floor(abs / 86400000)
  const hours = Math.floor((abs % 86400000) / 3600000)
  if (diff < 0) {
    if (days > 0) return `${days}d ago`
    return `${hours}h ago`
  }
  if (days > 0) return `${days}d ${hours}h left`
  return `${hours}h left`
}

function formatDeadline(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function ReminderCard({
  reminder,
  onSnooze,
  onMarkDone,
}: {
  reminder: ReminderWithSave
  onSnooze: (id: string) => void
  onMarkDone: (id: string) => void
}) {
  const urgency = priorityFromUrgency(reminder.saves?.urgency)
  const p = priorityConfig[urgency]
  const overdue = new Date(reminder.scheduled_at).getTime() < Date.now() && !reminder.sent

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className={cn(
        'group relative rounded-2xl border border-border bg-card p-4 sm:p-5 transition-all hover:border-border',
        reminder.sent && 'opacity-60',
      )}
    >
      <div className="flex items-start gap-4">
        <div className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4', p.dot, p.ring)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={cn('text-pretty font-medium text-foreground', reminder.sent && 'line-through text-muted-foreground')}>
              {reminder.saves?.title || 'Rappel sans titre'}
            </h3>
            <Badge variant={urgency === 'high' ? 'error' : urgency === 'medium' ? 'warning' : 'success'}>
              {p.label}
            </Badge>
          </div>
          {reminder.email && (
            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{reminder.email}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDeadline(reminder.scheduled_at)}
            </span>
            <span className={cn('inline-flex items-center gap-1.5', overdue && 'text-[var(--error)]')}>
              <Clock className="h-3.5 w-3.5" />
              {timeRemaining(reminder.scheduled_at)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              {reminder.sent ? (
                <>
                  <MailCheck className="h-3.5 w-3.5 text-[var(--success)]" />
                  Email envoyé
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" />
                  Email planifié
                </>
              )}
            </span>
          </div>
        </div>

        {!reminder.sent && (
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={() => onMarkDone(reminder.id)}
              title="Marquer comme fait"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-[var(--success)]/15 hover:text-[var(--success)]"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              onClick={() => onSnooze(reminder.id)}
              title="Snooze +24h"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Clock className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}

function CalendarView({ items }: { items: ReminderWithSave[] }) {
  const [month, setMonth] = useState(() => new Date())
  const year = month.getFullYear()
  const m = month.getMonth()
  const firstDay = new Date(year, m, 1).getDay()
  const daysInMonth = new Date(year, m + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const byDay = new Map<number, ReminderWithSave[]>()
  items.forEach((r) => {
    const d = new Date(r.scheduled_at)
    if (d.getMonth() === m && d.getFullYear() === year) {
      const day = d.getDate()
      byDay.set(day, [...(byDay.get(day) ?? []), r])
    }
  })

  const today = new Date().getDate()
  const isThisMonth = new Date().getMonth() === m && new Date().getFullYear() === year

  const prevMonth = () => setMonth(new Date(year, m - 1, 1))
  const nextMonth = () => setMonth(new Date(year, m + 1, 1))

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">
          {month.toLocaleString('fr-FR', { month: 'long', year: 'numeric' })}
        </h3>
        <div className="flex items-center gap-1">
          <button onClick={prevMonth} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={nextMonth} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted-foreground">
        {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          const dayItems = day ? byDay.get(day) ?? [] : []
          const isToday = isThisMonth && day === today
          return (
            <div
              key={i}
              className={cn(
                'min-h-16 rounded-xl border border-transparent p-1.5 text-left sm:min-h-24',
                day && 'border-border/60 bg-card/40',
                isToday && 'border-primary/50 bg-primary/10',
              )}
            >
              {day && (
                <>
                  <span className={cn('text-xs font-medium', isToday ? 'text-primary' : 'text-muted-foreground')}>
                    {day}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayItems.slice(0, 2).map((r) => {
                      const urgency = priorityFromUrgency(r.saves?.urgency)
                      return (
                        <div
                          key={r.id}
                          className={cn(
                            'truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium',
                            urgency === 'high' ? 'bg-[var(--error)]/20 text-[var(--error)]'
                              : urgency === 'medium' ? 'bg-[var(--warning)]/20 text-[var(--warning)]'
                                : 'bg-[var(--success)]/20 text-[var(--success)]',
                          )}
                        >
                          {r.saves?.title || 'Rappel'}
                        </div>
                      )
                    })}
                    {dayItems.length > 2 && (
                      <span className="px-1.5 text-[10px] text-muted-foreground">
                        +{dayItems.length - 2} more
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function RemindersView() {
  const { toast } = useApp()
  const [items, setItems] = useState<ReminderWithSave[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'timeline' | 'calendar'>('timeline')

  const fetchReminders = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('reminders')
        .select('*, saves(id, title, urgency, deadline, url)')
        .order('scheduled_at', { ascending: true })

      if (error) throw error
      setItems(data || [])
    } catch (err: any) {
      console.error(err)
      toast({ title: 'Erreur lors du chargement des rappels', description: err.message, variant: 'error' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReminders()
  }, [])

  const handleMarkDone = async (id: string) => {
    try {
      const { error } = await supabase
        .from('reminders')
        .update({ sent: true })
        .eq('id', id)
      if (error) throw error
      setItems((prev) => prev.map((r) => (r.id === id ? { ...r, sent: true } : r)))
      toast({ title: 'Rappel marqué comme fait', variant: 'success' })
    } catch (err: any) {
      toast({ title: 'Erreur', description: err.message, variant: 'error' })
    }
  }

  const handleSnooze = async (id: string) => {
    const newDate = new Date(Date.now() + 86400000).toISOString()
    try {
      const { error } = await supabase
        .from('reminders')
        .update({ scheduled_at: newDate })
        .eq('id', id)
      if (error) throw error
      setItems((prev) =>
        prev.map((r) => (r.id === id ? { ...r, scheduled_at: newDate } : r))
      )
      toast({ title: 'Snoozé de 24 heures', variant: 'default' })
    } catch (err: any) {
      toast({ title: 'Erreur', description: err.message, variant: 'error' })
    }
  }

  const upcoming = items.filter((r) => !r.sent && new Date(r.scheduled_at).getTime() >= Date.now())
  const overdue = items.filter((r) => !r.sent && new Date(r.scheduled_at).getTime() < Date.now())
  const past = items.filter((r) => r.sent)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Rappels"
        subtitle="Ne manquez aucune échéance importante dans vos documents."
      >
        <button
          onClick={fetchReminders}
          className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </button>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          <button
            onClick={() => setView('timeline')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              view === 'timeline' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <ListTree className="h-4 w-4" /> Timeline
          </button>
          <button
            onClick={() => setView('calendar')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              view === 'calendar' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <CalendarDays className="h-4 w-4" /> Calendrier
          </button>
        </div>
      </PageHeader>

      <div className="mt-6" />

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : view === 'calendar' ? (
        <CalendarView items={items} />
      ) : (
        <div className="space-y-8">
          {overdue.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--error)]">
                En retard
                <span className="rounded-full bg-[var(--error)]/15 px-2 py-0.5 text-xs">{overdue.length}</span>
              </h2>
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {overdue.map((r) => (
                    <ReminderCard key={r.id} reminder={r} onMarkDone={handleMarkDone} onSnooze={handleSnooze} />
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              À venir
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{upcoming.length}</span>
            </h2>
            {upcoming.length === 0 && !loading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Aucun rappel à venir. Les rappels sont créés automatiquement lorsque vous sauvegardez des documents avec une deadline.
              </p>
            ) : (
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {upcoming.map((r) => (
                    <ReminderCard key={r.id} reminder={r} onMarkDone={handleMarkDone} onSnooze={handleSnooze} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Complétés
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{past.length}</span>
              </h2>
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {past.map((r) => (
                    <ReminderCard key={r.id} reminder={r} onMarkDone={handleMarkDone} onSnooze={handleSnooze} />
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
