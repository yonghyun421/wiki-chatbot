'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { UploadDropzone } from '@/components/documents/upload-dropzone'
import { useUploadDocument } from '@/hooks/use-documents'
import { ArrowLeft } from 'lucide-react'

/**
 * 문서 업로드 페이지
 * UploadDropzone 컴포넌트 사용
 */
export default function DocumentUploadPage() {
  const router = useRouter()
  const uploadDocument = useUploadDocument()

  // 임시 팀 ID
  const teamId = 'team-1'

  const handleUpload = async (files: File[]) => {
    try {
      // 각 파일을 순차적으로 업로드
      for (const file of files) {
        await uploadDocument.mutateAsync({ file, teamId })
      }

      // 업로드 완료 후 문서 목록으로 이동
      router.push('/documents')
    } catch (error) {
      console.error('Upload failed:', error)
      throw error
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* 헤더 */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/documents">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">문서 업로드</h1>
            <p className="text-muted-foreground">
              PDF, Markdown, TXT 파일을 업로드하여 AI가 학습할 수 있도록 하세요
            </p>
          </div>
        </div>

        {/* 업로드 카드 */}
        <Card>
          <CardHeader>
            <CardTitle>파일 선택</CardTitle>
            <CardDescription>
              업로드된 문서는 자동으로 처리되어 AI 챗봇이 답변에 활용할 수 있습니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UploadDropzone onUpload={handleUpload} />
          </CardContent>
        </Card>

        {/* 안내 사항 */}
        <Card>
          <CardHeader>
            <CardTitle>업로드 안내</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <ul className="list-inside list-disc space-y-1">
              <li>지원 형식: PDF, Markdown (.md), 텍스트 (.txt)</li>
              <li>최대 파일 크기: 10MB</li>
              <li>업로드된 문서는 자동으로 청크 단위로 분할됩니다</li>
              <li>처리가 완료되면 AI 챗봇이 해당 문서를 참조하여 답변합니다</li>
              <li>여러 파일을 동시에 업로드할 수 있습니다</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
