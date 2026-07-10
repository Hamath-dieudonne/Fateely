'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Library,
  MessagesSquare,
  Bell,
  Loader2,
  TrendingUp,
  BarChart3,
  Link2,
  FileText,
  Type,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react'
import { fetchSaves, type Save } from '@/services/api'
import { supabase } from '@/services/realtime'
import { PageHeader } from '@/components/layout/page-header'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'

export default function AnalyticsPage() {
  const [saves, setSaves] = useState<Save[]>([])
  const [remindersCount, setRemindersCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetchSaves(),
      supabase.from('reminders').select('id', { count: 'exact', head: true }),
    ])
      .then(([savesData, { count }]) => {
        setSaves(savesData)
        setRemindersCount(count || 0)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  const ready = saves.filter((s) => s.status === 'ready')
  const processing = saves.filter((s) => s.status === 'processing')
  const failed = saves.filter((s) => s.status === 'failed')
  const withDeadlines = saves.filter((s) => s.deadline)

  const byType = [
    { type: 'URL', value: saves.filter((s) => s.source_type === 'url').length, color: 'var(--chart-1)' },
    { type: 'PDF', value: saves.filter((s) => s.source_type === 'pdf').length, color: 'var(--chart-2)' },
    { type: 'Texte', value: saves.filter((s) => s.source_type === 'text').length, color: 'var(--chart-3)' },
  ]

  const byUrgency = [
    { label: 'High', value: saves.filter((s) => s.urgency === 'high').length, color: 'var(--error)' },
    { label: 'Medium', value: saves.filter((s) => s.urgency === 'medium').length, color: 'var(--warning)' },
    { label: 'Low', value: saves.filter((s) => s.urgency === 'low').length, color: 'var(--success)' },
  ]

  // Activité par semaine (documents créés les 7 derniers jours)
  const now = Date.now()
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(now - (6 - i) * 86400000)
    const label = d.toLocaleDateString('fr-FR', { weekday: 'short' })
    const count = saves.filter((s) => {
      const created = new Date(s.created_at)
      return (
        created.getDate() === d.getDate() &&
        created.getMonth() === d.getMonth() &&
        created.getFullYear() === d.getFullYear()
      )
    }).length
    return { day: label, docs: count }
  })

  const stats = [
    { label: 'Total documents', value: saves.length, icon: Library, color: 'text-primary bg-primary/10' },
    { label: 'Prêts', value: ready.length, icon: CheckCircle2, color: 'text-[var(--success)] bg-[var(--success)]/10' },
    { label: 'En cours', value: processing.length, icon: Clock, color: 'text-[var(--warning)] bg-[var(--warning)]/10' },
    { label: 'Rappels', value: remindersCount, icon: Bell, color: 'text-accent bg-accent/10' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <PageHeader title="Analytics" subtitle="Vue d'ensemble de votre base de connaissances." />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <div className={`mb-3 flex size-10 items-center justify-center rounded-xl ${s.color}`}>
                <Icon className="size-5" />
              </div>
              <p className="text-3xl font-bold">{s.value}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{s.label}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Activity chart */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="size-4 text-primary" /> Activité 7 derniers jours
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weekDays}>
              <XAxis dataKey="day" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: 'var(--foreground)' }}
              />
              <Bar dataKey="docs" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Documents" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Type distribution */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="size-4 text-primary" /> Répartition par type
          </h3>
          {saves.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              Aucun document sauvegardé pour l'instant.
            </div>
          ) : (
            <div className="flex items-center gap-8">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={byType} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {byType.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {byType.map((entry) => (
                  <div key={entry.type} className="flex items-center gap-2.5">
                    <span className="size-3 rounded-full shrink-0" style={{ background: entry.color }} />
                    <div>
                      <p className="text-sm font-medium">{entry.type}</p>
                      <p className="text-xs text-muted-foreground">{entry.value} document{entry.value !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status + Urgency breakdown */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold">Statut des documents</h3>
          <div className="space-y-3">
            {[
              { label: 'Prêts', value: ready.length, icon: CheckCircle2, color: 'text-[var(--success)]' },
              { label: 'En cours', value: processing.length, icon: Clock, color: 'text-[var(--warning)]' },
              { label: 'Échoués', value: failed.length, icon: AlertTriangle, color: 'text-[var(--error)]' },
              { label: 'Avec deadline', value: withDeadlines.length, icon: Bell, color: 'text-accent' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon className={`size-4 shrink-0 ${color}`} />
                <span className="flex-1 text-sm">{label}</span>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${saves.length ? (value / saves.length) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium tabular-nums">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold">Distribution d&apos;urgence</h3>
          <div className="space-y-3">
            {byUrgency.map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                <span className="flex-1 text-sm">{label}</span>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${saves.length ? (value / saves.length) * 100 : 0}%`, background: color }}
                    />
                  </div>
                  <span className="text-sm font-medium tabular-nums">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
