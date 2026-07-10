'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Link2,
  FileText,
  Type,
  X,
  UploadCloud,
  Check,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers/app-provider'
import { PROCESSING_STEPS } from '@/lib/data'
import { cn } from '@/lib/utils'
import { saveUrl, savePdf, saveText, type Save } from '@/services/api'
import { supabase } from '@/services/realtime'

type Tab = 'url' | 'pdf' | 'text'

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'url', label: 'URL', icon: Link2 },
  { id: 'pdf', label: 'PDF', icon: FileText },
  { id: 'text', label: 'Text', icon: Type },
]

export function SaveModal() {
  const { saveOpen, setSaveOpen, toast } = useApp()
  const [tab, setTab] = useState<Tab>('url')
  const [processing, setProcessing] = useState(false)
  const [step, setStep] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [value, setValue] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [activeSaveId, setActiveSaveId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!saveOpen) {
      setProcessing(false)
      setStep(0)
      setValue('')
      setFile(null)
      setActiveSaveId(null)
    }
  }, [saveOpen])

  useEffect(() => {
    if (!activeSaveId) return

    setStep(0)
    // Simulation des étapes intermédiaires de l'analyse (Extraction -> Résumé -> Embedding)
    const t1 = setTimeout(() => setStep(1), 1500)
    const t2 = setTimeout(() => setStep(2), 3500)

    // Abonnement Supabase Realtime pour suivre l'état du document
    const channel = supabase
      .channel(`save-progress-${activeSaveId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'saves', filter: `id=eq.${activeSaveId}` },
        (payload) => {
          const updated = payload.new as Save
          if (updated.status === 'ready') {
            setStep(3)
            setTimeout(() => {
              setSaveOpen(false)
              toast({
                title: 'Added to your knowledge base',
                description: 'Summarized, embedded, and ready to chat.',
                variant: 'success',
              })
            }, 800)
          } else if (updated.status === 'failed') {
            setProcessing(false)
            setActiveSaveId(null)
            toast({
              title: 'Erreur lors du traitement',
              description: 'Le document n\'a pas pu être traité par le serveur.',
              variant: 'error',
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [activeSaveId, setSaveOpen, toast])

  const handleSave = async () => {
    if (tab === 'url' && !value.trim()) {
      toast({ title: 'URL requise', variant: 'error' })
      return
    }
    if (tab === 'pdf' && !file) {
      toast({ title: 'Fichier PDF requis', variant: 'error' })
      return
    }
    if (tab === 'text' && !value.trim()) {
      toast({ title: 'Texte requis', variant: 'error' })
      return
    }

    setProcessing(true)
    setStep(0)

    try {
      let saveRes: { success: boolean; save: Save }
      if (tab === 'url') {
        saveRes = await saveUrl(value.trim())
      } else if (tab === 'pdf') {
        saveRes = await savePdf(file!)
      } else {
        saveRes = await saveText(value.trim())
      }

      if (saveRes && saveRes.save) {
        setActiveSaveId(saveRes.save.id)
      } else {
        throw new Error('Erreur de réponse API')
      }
    } catch (err: any) {
      console.error(err)
      setProcessing(false)
      toast({
        title: 'Erreur de sauvegarde',
        description: err.message || 'Le serveur backend est injoignable.',
        variant: 'error',
      })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) {
      if (!f.name.endsWith('.pdf')) {
        toast({ title: 'Seuls les fichiers PDF sont acceptés.', variant: 'error' })
        return
      }
      setFile(f)
      setValue(f.name)
    }
  }

  return (
    <AnimatePresence>
      {saveOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setSaveOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="text-lg font-semibold">Save to knowledge base</h2>
                <p className="text-sm text-muted-foreground">
                  Fateely will summarize and index it automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSaveOpen(false)}
                aria-label="Close"
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {processing ? (
                <motion.div
                  key="processing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8"
                >
                  <div className="mb-6 flex flex-col items-center text-center">
                    <div className="relative mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent">
                      <Sparkles className="size-7 text-white" />
                      <span className="absolute inset-0 animate-ping rounded-2xl bg-primary/30" />
                    </div>
                    <h3 className="font-medium">Processing your document</h3>
                    <p className="text-sm text-muted-foreground">
                      This usually takes a few seconds.
                    </p>
                  </div>

                  <div className="mx-auto flex max-w-xs flex-col gap-1">
                    {PROCESSING_STEPS.map((label, i) => {
                      const done = i < step
                      const current = i === step
                      return (
                        <div key={label} className="flex items-center gap-3">
                          <div className="flex flex-col items-center">
                            <div
                              className={cn(
                                'flex size-7 items-center justify-center rounded-full border transition-colors',
                                done && 'border-[var(--success)] bg-[var(--success)]/15 text-[var(--success)]',
                                current && 'border-primary bg-primary/15 text-primary',
                                !done && !current && 'border-border text-muted-foreground',
                              )}
                            >
                              {done ? (
                                <Check className="size-3.5" />
                              ) : current ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <span className="size-1.5 rounded-full bg-current" />
                              )}
                            </div>
                            {i < PROCESSING_STEPS.length - 1 && (
                              <div
                                className={cn(
                                  'h-6 w-px',
                                  done ? 'bg-[var(--success)]' : 'bg-border',
                                )}
                              />
                            )}
                          </div>
                          <span
                            className={cn(
                              'pb-6 text-sm',
                              (done || current) ? 'text-foreground' : 'text-muted-foreground',
                              i === PROCESSING_STEPS.length - 1 && 'pb-0',
                            )}
                          >
                            {label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-5"
                >
                  {/* Tabs */}
                  <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
                    {tabs.map((t) => {
                      const Icon = t.icon
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTab(t.id)
                            setValue('')
                            setFile(null)
                          }}
                          className={cn(
                            'relative flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
                            tab === t.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {tab === t.id && (
                            <motion.span
                              layoutId="save-tab"
                              className="absolute inset-0 rounded-lg bg-card shadow-sm"
                            />
                          )}
                          <Icon className="relative z-10 size-4" />
                          <span className="relative z-10">{t.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  {tab === 'url' && (
                    <div className="space-y-3">
                      <label className="text-sm font-medium">Paste a link</label>
                      <input
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder="https://example.com/article"
                        className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary"
                        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                      />
                      <p className="text-xs text-muted-foreground">
                        We&apos;ll fetch the page, clean it up, and summarize the key points.
                      </p>
                    </div>
                  )}

                  {tab === 'pdf' && (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDragging(true)
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault()
                        setDragging(false)
                        const f = e.dataTransfer.files?.[0]
                        if (f && f.name.endsWith('.pdf')) {
                          setFile(f)
                          setValue(f.name)
                        } else {
                          toast({ title: 'Seuls les fichiers PDF sont acceptés.', variant: 'error' })
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        'flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer',
                        dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50',
                      )}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept=".pdf"
                        onChange={handleFileChange}
                      />
                      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <UploadCloud className="size-6" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {value || 'Drag & drop your PDF here'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          or click to browse — up to 50MB
                        </p>
                      </div>
                    </div>
                  )}

                  {tab === 'text' && (
                    <div className="space-y-3">
                      <label className="text-sm font-medium">Paste text or notes</label>
                      <textarea
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        rows={6}
                        placeholder="Paste anything — meeting notes, an idea, a passage…"
                        className="w-full resize-none rounded-xl border border-border bg-background p-4 text-sm outline-none transition-colors focus:border-primary"
                      />
                    </div>
                  )}

                  <div className="mt-6 flex justify-end gap-2">
                    <Button variant="ghost" className="h-10 rounded-xl px-4" onClick={() => setSaveOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      className="h-10 gap-1.5 rounded-xl px-4 shadow-lg shadow-primary/20"
                      onClick={handleSave}
                    >
                      <Sparkles className="size-4" />
                      Save &amp; Summarize
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
