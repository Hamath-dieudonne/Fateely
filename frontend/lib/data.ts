import type { Save } from '@/services/api'

export type SourceType = 'url' | 'pdf' | 'text'
export type DocStatus = 'ready' | 'processing' | 'failed'
export type Priority = 'high' | 'medium' | 'low'

export interface Document {
  id: string
  title: string
  summary: string
  tags: string[]
  sourceType: SourceType
  status: DocStatus
  importance: number // 0-100
  readingTime: number // minutes
  deadline?: string // ISO date
  url?: string
  domain?: string
  createdAt: string
  processingStep?: number // 0-3 when processing
}

export const PROCESSING_STEPS = [
  'Extracting',
  'Summarizing',
  'Embedding',
  'Ready',
] as const

export function mapSaveToDocument(s: Save): Document {
  let domain = ''
  if (s.url) {
    try {
      domain = new URL(s.url).hostname.replace('www.', '')
    } catch {}
  } else if (s.source_type === 'pdf') {
    domain = 'PDF Document'
  } else {
    domain = 'Text Note'
  }

  // Estimer le temps de lecture : environ 1000 caractères par minute
  const length = s.content?.length || s.summary?.length || 1000
  const readingTime = Math.max(1, Math.round(length / 1000))

  return {
    id: s.id,
    title: s.title || (s.source_type === 'url' ? 'Saving Link...' : s.source_type === 'pdf' ? 'Processing PDF...' : 'Processing Text...'),
    summary: s.summary || 'Processing document content, summarizing and embedding...',
    tags: s.tags || [],
    sourceType: s.source_type,
    status: s.status,
    importance: (s.importance_score || 5) * 10, // Conversion échelle 1-10 vers 0-100
    readingTime,
    deadline: s.deadline || undefined,
    url: s.url || undefined,
    domain: domain || undefined,
    createdAt: s.created_at,
    processingStep: s.status === 'processing' ? 1 : undefined,
  }
}

export interface Reminder {
  id: string
  title: string
  docTitle: string
  deadline: string
  priority: Priority
  emailSent: boolean
  done: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  summary?: string
  confidence?: number
  sources?: { id: string; title: string; snippet: string; score: number }[]
}

export interface Conversation {
  id: string
  title: string
  preview: string
  updatedAt: string
  pinned?: boolean
  messages: ChatMessage[]
}

// Export placeholder empty objects/arrays for other parts of the system if needed
export const documents: Document[] = []
export const reminders: Reminder[] = []
export const conversations: Conversation[] = []
export const storage = {
  usedGb: 0.1,
  totalGb: 10,
}
export const analytics = {
  stats: [
    { label: 'Documents', value: 0, change: 0, icon: 'library' },
    { label: 'Processing', value: 0, change: 0, icon: 'loader' },
    { label: 'Chats', value: 0, change: 0, icon: 'chat' },
    { label: 'Deadlines', value: 0, change: 0, icon: 'bell' },
  ],
  byType: [
    { type: 'URL', value: 0, color: 'var(--chart-1)' },
    { type: 'PDF', value: 0, color: 'var(--chart-2)' },
    { type: 'Text', value: 0, color: 'var(--chart-3)' },
  ],
  weeklyActivity: [],
  knowledgeGrowth: [],
  reminderCompletion: 0,
}
export const recentActivity: any[] = []
