import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProcessingStatus } from '@/components/documents/processing-status'
import { FileText, File, Trash2 } from 'lucide-react'
import type { Document } from '@/types/document'

interface DocumentCardProps {
  document: Document
  onDelete?: (documentId: string) => void
}

/**
 * 문서 카드 컴포넌트
 * 제목, 파일타입 아이콘, 크기, 상태 뱃지 표시
 * 상태별 색상: pending=노란, processing=파란, ready=초록, error=빨간
 */
export function DocumentCard({ document, onDelete }: DocumentCardProps) {
  const getFileIcon = () => {
    const ext = document.fileType.toLowerCase()
    if (ext === 'pdf') {
      return <FileText className="h-8 w-8 text-red-500" />
    }
    if (ext === 'md' || ext === 'markdown') {
      return <FileText className="h-8 w-8 text-blue-500" />
    }
    return <File className="h-8 w-8 text-muted-foreground" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          {getFileIcon()}
          <div className="flex-1 overflow-hidden">
            <h3 className="truncate font-semibold">{document.title}</h3>
            <p className="text-sm text-muted-foreground">
              {formatFileSize(document.fileSize)} • {document.fileType.toUpperCase()}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <ProcessingStatus status={document.status} errorMessage={document.errorMessage} />

        {document.status === 'ready' && (
          <div className="mt-2 text-sm text-muted-foreground">
            {document.chunkCount}개의 청크로 분할됨
          </div>
        )}
      </CardContent>

      <CardFooter className="justify-between border-t pt-3">
        <p className="text-xs text-muted-foreground">
          {new Date(document.createdAt).toLocaleDateString('ko-KR')}
        </p>
        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(document.id)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
