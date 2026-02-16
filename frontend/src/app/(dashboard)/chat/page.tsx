'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useConversations, useCreateConversation } from '@/hooks/use-chat'
import { MessageSquare, Plus, Trash2 } from 'lucide-react'

/**
 * 대화 목록 페이지
 * 기존 대화 목록 표시 및 새 대화 시작
 */
export default function ChatListPage() {
  const router = useRouter()
  const { data: conversations, isLoading } = useConversations()
  const createConversation = useCreateConversation()

  // 임시 팀 ID
  const teamId = 'team-1'

  const handleCreateConversation = async () => {
    try {
      const newConversation = await createConversation.mutateAsync(teamId)
      router.push(`/chat/${newConversation.id}`)
    } catch (error) {
      console.error('Failed to create conversation:', error)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* 헤더 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">채팅</h1>
            <p className="text-muted-foreground">AI와 대화하며 문서 정보를 찾아보세요</p>
          </div>
          <Button onClick={handleCreateConversation} disabled={createConversation.isPending}>
            <Plus className="mr-2 h-4 w-4" />
            새 대화
          </Button>
        </div>

        {/* 대화 목록 */}
        <Card>
          <CardHeader>
            <CardTitle>대화 목록</CardTitle>
            <CardDescription>진행중인 대화를 선택하거나 새로 시작하세요</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : !conversations || conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="mb-4 h-12 w-12 text-muted-foreground" />
                <p className="mb-2 text-lg font-medium">대화가 없습니다</p>
                <p className="mb-4 text-sm text-muted-foreground">
                  새 대화를 시작하여 AI와 문서에 대해 질문해보세요
                </p>
                <Button onClick={handleCreateConversation} disabled={createConversation.isPending}>
                  <Plus className="mr-2 h-4 w-4" />
                  첫 대화 시작하기
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map((conversation) => (
                  <Link
                    key={conversation.id}
                    href={`/chat/${conversation.id}`}
                    className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <h3 className="font-medium">{conversation.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          마지막 업데이트:{' '}
                          {new Date(conversation.updatedAt).toLocaleString('ko-KR')}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.preventDefault()
                        // TODO: 대화 삭제
                        console.log('Delete conversation:', conversation.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
