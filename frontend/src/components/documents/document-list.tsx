import { DocumentCard } from '@/components/documents/document-card'
import { Skeleton } from '@/components/ui/skeleton'
import { FileText } from 'lucide-react'
import type { Document } from '@/types/document'

interface DocumentListProps {
  documents: Document[]
  isLoading?: boolean
  onDelete?: (documentId: string) => void
}

/**
 * 문서 카드 그리드 레이아웃
 * 빈 상태 표시
 * Skeleton 로딩 상태
 */
export function DocumentList({ documents, isLoading = false, onDelete }: DocumentListProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
        <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
        <h3 className="mb-2 text-lg font-medium">업로드된 문서가 없습니다</h3>
        <p className="text-sm text-muted-foreground">
          문서를 업로드하여 AI 챗봇이 학습할 수 있도록 하세요
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((document) => (
        <DocumentCard key={document.id} document={document} onDelete={onDelete} />
      ))}
    </div>
  )
}
