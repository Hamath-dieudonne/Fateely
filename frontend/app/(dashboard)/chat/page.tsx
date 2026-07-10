import { ChatView } from '@/components/chat/chat-view'
import { Suspense } from 'react'

export default function ChatPage() {
  return (
    <Suspense>
      <ChatView />
    </Suspense>
  )
}
