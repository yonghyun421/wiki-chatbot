'use client'

import { useEffect, useRef } from 'react'
import { useChatStore } from '@/stores/chat-store'
import { ChatMessage } from '@/components/chat/chat-message'
import { StreamingIndicator } from '@/components/chat/streaming-indicator'
import { ScrollArea } from '@/components/ui/scroll-area'

/**
 * 메시지 목록 컴포넌트
 * user/assistant 메시지 구분 렌더링
 * 스크롤 자동 하단 이동
 * 스트리밍 중 typing indicator 표시
 */
export function ChatMessageList() {
  const { messages, isStreaming, streamingContent } = useChatStore()
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // 새 메시지 또는 스트리밍 업데이트 시 스크롤 하단 이동
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  return (
    <ScrollArea className="flex-1 px-4" ref={scrollAreaRef}>
      <div className="mx-auto max-w-3xl space-y-6 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <div>
              <h3 className="mb-2 text-lg font-medium">새 대화를 시작하세요</h3>
              <p className="text-sm text-muted-foreground">
                궁금한 내용을 입력하면 AI가 문서를 기반으로 답변해드립니다
              </p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}

            {/* 스트리밍 중 임시 메시지 표시 */}
            {isStreaming && streamingContent && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  <StreamingIndicator />
                </div>
                <div className="max-w-[80%] rounded-lg bg-muted px-4 py-2">
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                    {streamingContent}
                  </p>
                </div>
              </div>
            )}

            {/* 스트리밍 시작 전 로딩 표시 */}
            {isStreaming && !streamingContent && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  <StreamingIndicator />
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  )
}
