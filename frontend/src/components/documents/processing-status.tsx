import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import type { DocumentStatus } from '@/types/document'

interface ProcessingStatusProps {
  status: DocumentStatus
  errorMessage?: string
}

/**
 * 문서 처리 상태 표시 컴포넌트
 * pending → processing → ready
 * 프로그레스 바, 상태별 아이콘과 텍스트
 */
export function ProcessingStatus({ status, errorMessage }: ProcessingStatusProps) {
  const statusConfig = {
    pending: {
      icon: Clock,
      label: '대기중',
      color: 'bg-yellow-500',
      variant: 'secondary' as const,
      progress: 25,
    },
    processing: {
      icon: Loader2,
      label: '처리중',
      color: 'bg-blue-500',
      variant: 'secondary' as const,
      progress: 50,
    },
    ready: {
      icon: CheckCircle2,
      label: '완료',
      color: 'bg-green-500',
      variant: 'default' as const,
      progress: 100,
    },
    error: {
      icon: XCircle,
      label: '오류',
      color: 'bg-red-500',
      variant: 'destructive' as const,
      progress: 0,
    },
  }

  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon
            className={`h-4 w-4 ${status === 'processing' ? 'animate-spin' : ''}`}
            style={{ color: `var(--${config.color})` }}
          />
          <span className="text-sm font-medium">{config.label}</span>
        </div>
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>

      {/* 프로그레스 바 */}
      {status !== 'error' && <Progress value={config.progress} className="h-2" />}

      {/* 에러 메시지 */}
      {status === 'error' && errorMessage && (
        <p className="text-sm text-destructive">{errorMessage}</p>
      )}
    </div>
  )
}
