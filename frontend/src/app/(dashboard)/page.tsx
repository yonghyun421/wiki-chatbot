'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useConversations } from '@/hooks/use-chat'
import { useDocuments } from '@/hooks/use-documents'
import { MessageSquare, FileText, Users, Plus, ArrowRight } from 'lucide-react'

/**
 * 대시보드 페이지
 * 통계 카드, 최근 대화 목록, 최근 문서 목록 표시
 */
export default function DashboardPage() {
  // 임시 팀 ID
  const teamId = 'team-1'

  const { data: conversations, isLoading: conversationsLoading } = useConversations()
  const { data: documentsData, isLoading: documentsLoading } = useDocuments(teamId, { limit: 5 })

  // 최근 5개만 표시
  const recentConversations = conversations?.slice(0, 5) || []
  const recentDocuments = documentsData?.documents || []

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* 페이지 헤더 */}
      <div>
        <h1 className="text-3xl font-bold">대시보드</h1>
        <p className="text-muted-foreground">팀 위키 챗봇 현황을 한눈에 확인하세요</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 문서 수</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {documentsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{documentsData?.total || 0}</div>
            )}
            <p className="text-xs text-muted-foreground">업로드된 문서</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 대화 수</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {conversationsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{conversations?.length || 0}</div>
            )}
            <p className="text-xs text-muted-foreground">진행된 대화</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">팀 멤버 수</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">5</div>
            <p className="text-xs text-muted-foreground">활성 멤버</p>
          </CardContent>
        </Card>
      </div>

      {/* 최근 대화 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>최근 대화</CardTitle>
              <CardDescription>최근에 진행된 대화 목록입니다</CardDescription>
            </div>
            <Button asChild size="sm">
              <Link href="/chat">
                <Plus className="mr-2 h-4 w-4" />
                새 대화
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {conversationsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessageSquare className="mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">아직 대화가 없습니다</p>
              <Button asChild className="mt-4" variant="outline">
                <Link href="/chat">첫 대화 시작하기</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentConversations.map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/chat/${conversation.id}`}
                  className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted"
                >
                  <div>
                    <h4 className="font-medium">{conversation.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {new Date(conversation.updatedAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 최근 업로드 문서 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>최근 업로드 문서</CardTitle>
              <CardDescription>최근에 업로드된 문서 목록입니다</CardDescription>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/documents">전체 보기</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {documentsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">업로드된 문서가 없습니다</p>
              <Button asChild className="mt-4" variant="outline">
                <Link href="/documents/upload">첫 문서 업로드하기</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <h4 className="font-medium">{doc.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {(doc.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      doc.status === 'ready'
                        ? 'default'
                        : doc.status === 'error'
                          ? 'destructive'
                          : 'secondary'
                    }
                  >
                    {doc.status === 'ready'
                      ? '완료'
                      : doc.status === 'processing'
                        ? '처리중'
                        : doc.status === 'pending'
                          ? '대기중'
                          : '오류'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
