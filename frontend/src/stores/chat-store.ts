import { create } from 'zustand'
import type { Message } from '@/types/chat'

interface ChatState {
  currentConversationId: string | null
  messages: Message[]
  isStreaming: boolean
  streamingContent: string
}

interface ChatActions {
  setConversation: (conversationId: string) => void
  addMessage: (message: Message) => void
  setMessages: (messages: Message[]) => void
  setStreaming: (isStreaming: boolean) => void
  appendStreamContent: (content: string) => void
  clearStreamContent: () => void
  clearMessages: () => void
}

type ChatStore = ChatState & ChatActions

export const useChatStore = create<ChatStore>((set) => ({
  // 상태
  currentConversationId: null,
  messages: [],
  isStreaming: false,
  streamingContent: '',

  // 액션
  setConversation: (conversationId) =>
    set({
      currentConversationId: conversationId,
      messages: [],
      streamingContent: '',
    }),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  setMessages: (messages) =>
    set({
      messages,
    }),

  setStreaming: (isStreaming) =>
    set({
      isStreaming,
    }),

  appendStreamContent: (content) =>
    set((state) => ({
      streamingContent: state.streamingContent + content,
    })),

  clearStreamContent: () =>
    set({
      streamingContent: '',
    }),

  clearMessages: () =>
    set({
      messages: [],
      currentConversationId: null,
      streamingContent: '',
      isStreaming: false,
    }),
}))
