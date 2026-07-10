'use client'

import { useEffect, useRef, useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Pin,
  MessagesSquare,
  Paperclip,
  Mic,
  ArrowUp,
  Sparkles,
  Search,
  PanelLeftClose,
} from 'lucide-react'
import { Message, ThinkingBubble } from '@/components/chat/message'
import { type ChatMessage, type Conversation } from '@/lib/data'
import { cn } from '@/lib/utils'
import { sendChat } from '@/services/api'

export function ChatView() {
  const searchParams = useSearchParams()
  const docId = searchParams.get('docId')
  const docTitle = searchParams.get('title')

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [listOpen, setListOpen] = useState(true)
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamed, setStreamed] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  // Charger les conversations au montage
  useEffect(() => {
    const saved = localStorage.getItem('fateely_chats')
    let loadedChats: Conversation[] = []
    if (saved) {
      try {
        loadedChats = JSON.parse(saved)
      } catch (e) {}
    }

    if (loadedChats.length === 0) {
      const defaultChat: Conversation = {
        id: 'chat-default',
        title: 'Assistant Général',
        preview: 'Posez des questions sur vos documents...',
        updatedAt: 'Maintenant',
        messages: [],
      }
      loadedChats = [defaultChat]
    }

    setConversations(loadedChats)
    setActiveId(loadedChats[0].id)
  }, [])

  // Sauvegarder dans localStorage lors des changements
  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem('fateely_chats', JSON.stringify(conversations))
    }
  }, [conversations])

  // Gérer le paramètre de requête pour poser des questions sur un document spécifique
  useEffect(() => {
    if (docId && docTitle && conversations.length > 0) {
      const chatId = `doc-chat-${docId}`
      const existing = conversations.find((c) => c.id === chatId)
      if (existing) {
        setActiveId(existing.id)
      } else {
        const newChat: Conversation = {
          id: chatId,
          title: `${docTitle}`,
          preview: `Discussion à propos de : ${docTitle}`,
          updatedAt: 'Maintenant',
          messages: [
            {
              id: `welcome-${docId}`,
              role: 'assistant',
              content: `Bonjour ! Je suis prêt à répondre à vos questions sur le document **${docTitle}**. Que souhaitez-vous savoir ?`,
            }
          ],
        }
        setConversations((prev) => [newChat, ...prev])
        setActiveId(chatId)
      }
    }
  }, [docId, docTitle, conversations.length])

  const active = useMemo(() => {
    return conversations.find((c) => c.id === activeId) || conversations[0]
  }, [conversations, activeId])

  const messages = active?.messages || []

  const pinned = useMemo(() => conversations.filter((c) => c.pinned), [conversations])
  const history = useMemo(() => conversations.filter((c) => !c.pinned), [conversations])

  const filteredPinned = useMemo(() => {
    return pinned.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [pinned, searchQuery])

  const filteredHistory = useMemo(() => {
    return history.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [history, searchQuery])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, streamed, streaming])

  const handleNewChat = () => {
    const id = `chat-${Math.random().toString(36).slice(2)}`
    const newChat: Conversation = {
      id,
      title: `Discussion #${conversations.length + 1}`,
      preview: 'Commencez à poser des questions...',
      updatedAt: 'Maintenant',
      messages: [],
    }
    setConversations((prev) => [newChat, ...prev])
    setActiveId(id)
  }

  const send = async () => {
    if (!input.trim() || streaming || !active) return
    const currentInput = input.trim()

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).slice(2),
      role: 'user',
      content: currentInput,
    }

    // Ajouter le message utilisateur dans le state
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeId) {
          const updatedMessages = [...c.messages, userMsg]
          return {
            ...c,
            messages: updatedMessages,
            preview: currentInput.slice(0, 60),
            updatedAt: 'À l\'instant',
          }
        }
        return c
      })
    )

    setInput('')
    setStreaming(true)
    setStreamed('')

    try {
      // Envoyer la question au backend RAG Fateely
      const apiRes = await sendChat(currentInput)
      const responseText = apiRes.answer

      // Calculer le score de confiance basé sur la similarité max des sources
      const similarityScores = apiRes.sources.map((s) => s.similarity || 0)
      const confidence =
        similarityScores.length > 0
          ? Math.round(Math.max(...similarityScores) * 100)
          : 75

      let idx = 0
      const typingInterval = setInterval(() => {
        idx += 3
        setStreamed(responseText.slice(0, idx))
        if (idx >= responseText.length) {
          clearInterval(typingInterval)
          setStreaming(false)
          setStreamed('')

          const aiMsg: ChatMessage = {
            id: Math.random().toString(36).slice(2),
            role: 'assistant',
            content: responseText,
            confidence,
            sources: apiRes.sources.map((s, index) => ({
              id: `src-${index}-${Math.random().toString(36).slice(2)}`,
              title: s.title,
              snippet: s.url ? `Source URL : ${s.url}` : 'Document texte extrait',
              score: s.similarity || 0.8,
            })),
          }

          setConversations((prev) =>
            prev.map((c) => {
              if (c.id === activeId) {
                // Renommer automatiquement la discussion si c'était le premier message
                const shouldRename = c.messages.length === 1 && c.title.startsWith('Discussion #')
                return {
                  ...c,
                  title: shouldRename ? currentInput.slice(0, 30) : c.title,
                  messages: [...c.messages, aiMsg],
                  preview: responseText.slice(0, 60),
                  updatedAt: 'À l\'instant',
                }
              }
              return c
            })
          )
        }
      }, 15)
    } catch (err: any) {
      console.error(err)
      setStreaming(false)
      const errorMsg: ChatMessage = {
        id: Math.random().toString(36).slice(2),
        role: 'assistant',
        content: `Désolé, je rencontre des difficultés pour contacter l'assistant IA. Erreur : ${err.message || 'Erreur inconnue'}.`,
      }
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeId) {
            return {
              ...c,
              messages: [...c.messages, errorMsg],
            }
          }
          return c
        })
      )
    }
  }

  if (conversations.length === 0) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Conversation list */}
      <AnimatePresence initial={false}>
        {listOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="hidden shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar md:flex"
          >
            <div className="flex flex-col gap-3 p-4">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent py-2.5 text-sm font-medium text-white shadow-lg shadow-primary/20 transition-opacity hover:opacity-90"
              >
                <Plus className="size-4" /> New Chat
              </button>
              <div className="flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3">
                <Search className="size-4 text-muted-foreground" />
                <input
                  placeholder="Search chats…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-4">
              {filteredPinned.length > 0 && (
                <>
                  <p className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    <Pin className="size-3" /> Pinned
                  </p>
                  {filteredPinned.map((c) => (
                    <ConvItem key={c.id} c={c} active={activeId === c.id} onClick={() => setActiveId(c.id)} />
                  ))}
                </>
              )}
              <p className="px-3 py-2 pt-4 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                History
              </p>
              {filteredHistory.map((c) => (
                <ConvItem key={c.id} c={c} active={activeId === c.id} onClick={() => setActiveId(c.id)} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main chat */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center gap-3 border-b border-border px-4">
          <button
            type="button"
            onClick={() => setListOpen((o) => !o)}
            aria-label="Toggle conversation list"
            className="hidden size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:flex"
          >
            <PanelLeftClose className="size-4" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-medium">{active?.title || 'Assistant'}</h2>
            <p className="text-xs text-muted-foreground">
              Fateely RAG IA Assistant
            </p>
          </div>
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-[var(--success)]/30 bg-[var(--success)]/10 px-2.5 py-1 text-xs text-[var(--success)]">
            <span className="size-1.5 animate-pulse rounded-full bg-[var(--success)]" />
            Vector index ready
          </span>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
            {messages.length === 0 ? (
              <EmptyChat onPick={(q) => setInput(q)} />
            ) : (
              messages.map((m) => <Message key={m.id} message={m} />)
            )}
            {streaming && streamed === '' && <ThinkingBubble />}
            {streaming && streamed !== '' && (
              <Message
                message={{ id: 'stream', role: 'assistant', content: streamed }}
              />
            )}
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-border p-4">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg transition-colors focus-within:border-primary/50">
              <button
                type="button"
                aria-label="Attach document"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Paperclip className="size-4" />
              </button>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing &&
                    e.keyCode !== 229
                  ) {
                    e.preventDefault()
                    send()
                  }
                }}
                rows={1}
                placeholder="Ask your documents…"
                className="max-h-32 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                aria-label="Voice input"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Mic className="size-4" />
              </button>
              <button
                type="button"
                onClick={send}
                disabled={!input.trim() || streaming}
                aria-label="Send"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-opacity disabled:opacity-40"
              >
                <ArrowUp className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Fateely retrieves from your saved knowledge. Answers include citations.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ConvItem({
  c,
  active,
  onClick,
}: {
  c: Conversation
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left transition-colors',
        active ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted',
      )}
    >
      <span className="flex items-center gap-2">
        <MessagesSquare className={cn('size-3.5 shrink-0', active && 'text-primary')} />
        <span className="truncate text-sm font-medium text-foreground">{c.title}</span>
      </span>
      <span className="truncate pl-6 text-xs text-muted-foreground">{c.preview}</span>
      <span className="pl-6 text-[10px] text-muted-foreground/70">{c.updatedAt}</span>
    </button>
  )
}

function EmptyChat({ onPick }: { onPick: (q: string) => void }) {
  const suggestions = [
    'Syntétise mes documents récents',
    'Y a-t-il des échéances (deadlines) à retenir ?',
    'Donne-moi les points clés de mes derniers articles',
    'Explique-moi les concepts de mes notes de réunion',
  ]
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/20">
        <Sparkles className="size-7 text-white" />
      </div>
      <h3 className="text-lg font-semibold">Ask your knowledge base anything</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Fateely retrieves from your saved documents and answers with citations.
      </p>
      <div className="mt-6 grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="rounded-xl border border-border bg-card p-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

// Icon helper component
function Loader2({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  )
}
