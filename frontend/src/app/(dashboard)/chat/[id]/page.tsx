'use client'

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useChatStore } from '@/stores/chat-store'
import { useConversation, useSendMessage } from '@/hooks/use-chat'
import { ChatMessageList } from '@/components/chat/chat-message-list'
import { ChatInput } from '@/components/chat/chat-input'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * 채팅방 페이지
 * 메시지 목록 + 입력창
 * 스트리밍 응답 처리
 */
export default function ChatRoomPage() {
  const params = useParams()
  const conversationId = params.id as string

  const { setConversation, isStreaming } = useChatStore()
  const { data, isLoading } = useConversation(conversationId)
  const sendMessage = useSendMessage()

  // 대화 ID 설정
  useEffect(() => {
    if (conversationId) {
      setConversation(conversationId)
    }
  }, [conversationId, setConversation])

  const handleSendMessage = async (message: string) => {
    try {
      await sendMessage.mutateAsync({
        conversationId,
        message,
      })
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex-1 space-y-4 p-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-20 w-full max-w-md" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">대화를 찾을 수 없습니다</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* 헤더 */}
      <div className="border-b bg-background px-6 py-4">
        <h2 className="text-lg font-semibold">{data.conversation.title}</h2>
        <p className="text-sm text-muted-foreground">
          {new Date(data.conversation.createdAt).toLocaleString('ko-KR')}
        </p>
      </div>

      {/* 메시지 목록 */}
      <ChatMessageList />

      {/* 입력창 */}
      <ChatInput onSendMessage={handleSendMessage} disabled={isStreaming} />
    </div>
  )
}
