'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DocumentList } from '@/components/documents/document-list'
import { useDocuments, useDeleteDocument } from '@/hooks/use-documents'
import { Upload, Grid, List } from 'lucide-react'
import type { DocumentStatus } from '@/types/document'

/**
 * 문서 목록 페이지
 * 필터: 상태별 (전체, 처리중, 완료, 오류)
 * 그리드/리스트 뷰 토글
 */
export default function DocumentsPage() {
  // 임시 팀 ID
  const teamId = 'team-1'

  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const { data, isLoading } = useDocuments(
    teamId,
    statusFilter === 'all' ? undefined : { status: statusFilter }
  )
  const deleteDocument = useDeleteDocument()

  const handleDelete = async (documentId: string) => {
    if (!confirm('정말 이 문서를 삭제하시겠습니까?')) return

    try {
      await deleteDocument.mutateAsync(documentId)
    } catch (error) {
      console.error('Failed to delete document:', error)
    }
  }

  const statusFilters: Array<{ value: DocumentStatus | 'all'; label: string }> = [
    { value: 'all', label: '전체' },
    { value: 'pending', label: '대기중' },
    { value: 'processing', label: '처리중' },
    { value: 'ready', label: '완료' },
    { value: 'error', label: '오류' },
  ]

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">문서 관리</h1>
          <p className="text-muted-foreground">팀의 문서를 업로드하고 관리하세요</p>
        </div>
        <Button asChild>
          <Link href="/documents/upload">
            <Upload className="mr-2 h-4 w-4" />
            문서 업로드
          </Link>
        </Button>
      </div>

      {/* 필터 및 뷰 모드 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* 상태 필터 */}
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((filter) => (
                <Button
                  key={filter.value}
                  variant={statusFilter === filter.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(filter.value)}
                >
                  {filter.label}
                  {data && filter.value === 'all' && ` (${data.total})`}
                </Button>
              ))}
            </div>

            {/* 뷰 모드 토글 */}
            <div className="flex gap-1 rounded-lg border p-1">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="px-3"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="px-3"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 문서 목록 */}
      <DocumentList
        documents={data?.documents || []}
        isLoading={isLoading}
        onDelete={handleDelete}
      />
    </div>
  )
}
