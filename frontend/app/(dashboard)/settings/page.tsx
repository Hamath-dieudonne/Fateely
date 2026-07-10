'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  User,
  Bell,
  Shield,
  Database,
  HardDrive,
  Palette,
  Globe,
  Save,
  Check,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers/app-provider'
import { cn } from '@/lib/utils'

const tabs = [
  { id: 'profile', label: 'Profil', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Apparence', icon: Palette },
  { id: 'data', label: 'Données & API', icon: Database },
]

export default function SettingsPage() {
  const { theme, toggleTheme } = useApp()
  const [activeTab, setActiveTab] = useState('profile')
  const [saved, setSaved] = useState(false)
  const [email, setEmail] = useState('')
  const [userName, setUserName] = useState('Utilisateur Fateely')

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
      <PageHeader title="Paramètres" subtitle="Gérez vos préférences et votre compte." />

      <div className="mt-6 flex gap-6">
        {/* Sidebar */}
        <nav className="hidden w-48 shrink-0 flex-col gap-1 sm:flex">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors',
                  activeTab === tab.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="size-4 shrink-0" />
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Content */}
        <div className="flex-1">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card p-6"
          >
            {activeTab === 'profile' && (
              <div className="space-y-5">
                <h2 className="text-base font-semibold">Profil utilisateur</h2>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Nom</label>
                  <input
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Email de rappels</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="h-10 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-primary"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Les rappels automatiques seront envoyés à cette adresse via Resend.
                  </p>
                </div>
                <p className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                  <Shield className="mb-0.5 mr-1.5 inline size-3.5" />
                  Fateely utilise un UUID fixe pour la démo (aucune authentification).
                  Toutes les sauvegardes partagent le même espace utilisateur.
                </p>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-5">
                <h2 className="text-base font-semibold">Notifications par email</h2>
                <div className="space-y-3">
                  {[
                    { label: 'Rappels de deadlines', desc: 'Avant l\'expiration d\'un document important' },
                    { label: 'Document prêt', desc: 'Quand l\'IA a fini d\'analyser un contenu' },
                    { label: 'Résumé hebdomadaire', desc: 'Récapitulatif de vos ajouts de la semaine' },
                  ].map(({ label, desc }) => (
                    <label key={label} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/30">
                      <input type="checkbox" defaultChecked className="mt-0.5 accent-primary" />
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="space-y-5">
                <h2 className="text-base font-semibold">Apparence</h2>
                <div>
                  <p className="mb-3 text-sm font-medium">Thème</p>
                  <div className="flex gap-3">
                    {(['dark', 'light'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => { if (theme !== t) toggleTheme() }}
                        className={cn(
                          'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors',
                          theme === t ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-border',
                        )}
                      >
                        <div className={cn(
                          'h-12 w-20 rounded-lg border',
                          t === 'dark' ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-zinc-200',
                        )} />
                        {t === 'dark' ? 'Sombre' : 'Clair'}
                        {theme === t && <Check className="size-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-5">
                <h2 className="text-base font-semibold">Données & Connexions API</h2>
                <div className="space-y-3">
                  {[
                    { name: 'FastAPI Backend', status: 'Connecté', url: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000', icon: Globe },
                    { name: 'Supabase', status: 'Connecté', url: process.env.NEXT_PUBLIC_SUPABASE_URL || '—', icon: Database },
                    { name: 'Groq LLM', status: 'Via Backend', url: 'llama-3.1-8b-instant', icon: Shield },
                  ].map(({ name, status, url, icon: Icon }) => (
                    <div key={name} className="flex items-center gap-3 rounded-xl border border-border p-3">
                      <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{name}</p>
                        <p className="truncate text-xs text-muted-foreground">{url}</p>
                      </div>
                      <span className="rounded-full bg-[var(--success)]/15 px-2 py-0.5 text-xs text-[var(--success)]">
                        {status}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                  <HardDrive className="mb-0.5 mr-1.5 inline size-3.5" />
                  Les clés API sont gérées côté serveur (Railway backend). Aucune clé sensible n&apos;est exposée au frontend.
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <Button onClick={handleSave} className="gap-2 rounded-xl shadow-lg shadow-primary/20">
                {saved ? <Check className="size-4" /> : <Save className="size-4" />}
                {saved ? 'Enregistré !' : 'Enregistrer'}
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
