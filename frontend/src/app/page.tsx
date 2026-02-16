import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageSquare, FileText, Users } from 'lucide-react'

/**
 * 랜딩 페이지
 * 간단한 소개와 시작하기 버튼 제공
 */
export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      <div className="container mx-auto px-4 py-16">
        {/* 헤더 */}
        <header className="mb-16 text-center">
          <h1 className="mb-4 text-5xl font-bold tracking-tight">팀 위키 챗봇</h1>
          <p className="mx-auto max-w-2xl text-xl text-muted-foreground">
            팀의 문서를 업로드하고 AI와 대화하며 필요한 정보를 빠르게 찾아보세요
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link href="/login">시작하기</Link>
            </Button>
          </div>
        </header>

        {/* 기능 소개 카드 */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <MessageSquare className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>자연어 대화</CardTitle>
              <CardDescription>
                복잡한 검색 대신 자연스러운 대화로 원하는 정보를 찾을 수 있습니다
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>문서 관리</CardTitle>
              <CardDescription>
                PDF, Markdown, 텍스트 파일을 업로드하고 자동으로 인덱싱합니다
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>팀 협업</CardTitle>
              <CardDescription>
                팀원을 초대하고 함께 문서를 관리하며 지식을 공유할 수 있습니다
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* 푸터 */}
        <footer className="mt-16 text-center text-sm text-muted-foreground">
          <p>© 2026 팀 위키 챗봇. All rights reserved.</p>
        </footer>
      </div>
    </div>
  )
}
