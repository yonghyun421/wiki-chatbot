'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronDown, ChevronUp, FileText } from 'lucide-react'
import type { Source } from '@/types/chat'

interface SourceCitationProps {
  sources: Source[]
}

/**
 * 출처 정보 표시 컴포넌트
 * 문서 제목, 유사도 점수, 원본 텍스트 펼침/접힘
 */
export function SourceCitation({ sources }: SourceCitationProps) {
  const [expandedSources, setExpandedSources] = useState<Set<string>>(new Set())

  const toggleSource = (chunkId: string) => {
    setExpandedSources((prev) => {
      const next = new Set(prev)
      if (next.has(chunkId)) {
        next.delete(chunkId)
      } else {
        next.add(chunkId)
      }
      return next
    })
  }

  if (sources.length === 0) {
    return null
  }

  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-medium text-muted-foreground">출처:</p>
      <div className="space-y-2">
        {sources.map((source) => {
          const isExpanded = expandedSources.has(source.chunkId)
          const score = Math.round(source.score * 100)

          return (
            <Card key={source.chunkId} className="border-muted">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">{source.title}</CardTitle>
                  </div>
                  <Badge variant="secondary" className="shrink-0">
                    {score}% 일치
                  </Badge>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground">{source.content}</p>
                </CardContent>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full rounded-t-none"
                onClick={() => toggleSource(source.chunkId)}
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="mr-2 h-4 w-4" />
                    접기
                  </>
                ) : (
                  <>
                    <ChevronDown className="mr-2 h-4 w-4" />
                    원문 보기
                  </>
                )}
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
