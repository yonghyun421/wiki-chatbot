import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { useChatStore } from '@/stores/chat-store'

/**
 * 대화 목록 조회 훅
 */
export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.chat.list(),
  })
}

/**
 * 대화 상세 + 메시지 조회 훅
 */
export function useConversation(conversationId: string | null) {
  const setMessages = useChatStore((state) => state.setMessages)

  return useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: async () => {
      if (!conversationId) {
        throw new Error('Conversation ID is required')
      }
      const data = await api.chat.get(conversationId)
      setMessages(data.messages)
      return data
    },
    enabled: !!conversationId,
  })
}

/**
 * 새 대화 생성 mutation
 */
export function useCreateConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (teamId: string) => api.chat.create(teamId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

/**
 * 메시지 전송 + 스트리밍 처리 mutation
 */
export function useSendMessage() {
  const queryClient = useQueryClient()
  const {
    setStreaming,
    appendStreamContent,
    clearStreamContent,
    addMessage,
    currentConversationId,
  } = useChatStore()

  return useMutation({
    mutationFn: async ({ conversationId, message }: { conversationId: string; message: string }) => {
      // 사용자 메시지 즉시 추가
      const userMessage = {
        id: `temp-${Date.now()}`,
        conversationId,
        role: 'user' as const,
        content: message,
        createdAt: new Date().toISOString(),
      }
      addMessage(userMessage)

      // 스트리밍 시작
      setStreaming(true)
      clearStreamContent()

      const response = await api.chat.sendMessage(conversationId, message)
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') continue

            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                fullContent += parsed.content
                appendStreamContent(parsed.content)
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', e)
            }
          }
        }
      }

      return fullContent
    },
    onSuccess: (content) => {
      // 스트리밍 완료 후 어시스턴트 메시지 추가
      if (currentConversationId) {
        const assistantMessage = {
          id: `temp-${Date.now()}`,
          conversationId: currentConversationId,
          role: 'assistant' as const,
          content,
          createdAt: new Date().toISOString(),
        }
        addMessage(assistantMessage)
      }

      setStreaming(false)
      clearStreamContent()

      // 대화 목록 갱신
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      if (currentConversationId) {
        queryClient.invalidateQueries({ queryKey: ['conversation', currentConversationId] })
      }
    },
    onError: (error) => {
      console.error('Failed to send message:', error)
      setStreaming(false)
      clearStreamContent()
    },
  })
}

/**
 * 대화 삭제 mutation
 */
export function useDeleteConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: string) => api.chat.deleteConversation(conversationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}
