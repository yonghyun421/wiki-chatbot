import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SourceCitation } from '@/components/chat/source-citation'
import type { Message } from '@/types/chat'
import { Bot, User } from 'lucide-react'

interface ChatMessageProps {
  message: Message
}

/**
 * 단일 메시지 컴포넌트
 * user: 우측 정렬, 파란 배경
 * assistant: 좌측 정렬, 회색 배경
 * Markdown 렌더링 및 출처 표시
 */
export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      {/* 아바타 */}
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className={cn(isUser ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>

      {/* 메시지 내용 */}
      <div className={cn('flex max-w-[80%] flex-col gap-2', isUser && 'items-end')}>
        <div
          className={cn(
            'rounded-lg px-4 py-2',
            isUser
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground'
          )}
        >
          <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
        </div>

        {/* 출처 표시 (assistant 메시지만) */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <SourceCitation sources={message.sources} />
        )}

        {/* 타임스탬프 */}
        <span className="text-xs text-muted-foreground">
          {new Date(message.createdAt).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </div>
  )
}
