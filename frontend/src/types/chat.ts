export interface Conversation {
  id: string
  teamId: string
  userId: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  createdAt: string
}

export interface Source {
  chunkId: string
  documentId: string
  title: string
  score: number
  content: string
}

export interface ChatRequest {
  conversationId: string
  message: string
}

export interface StreamingState {
  isStreaming: boolean
  currentMessage: string
}
