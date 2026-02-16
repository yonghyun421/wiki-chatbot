import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import type { DocumentStatus } from '@/types/document'

/**
 * 문서 목록 조회 훅
 */
export function useDocuments(
  teamId: string | null,
  params?: { page?: number; limit?: number; status?: DocumentStatus }
) {
  return useQuery({
    queryKey: ['documents', teamId, params],
    queryFn: async () => {
      if (!teamId) {
        throw new Error('Team ID is required')
      }
      const response = await api.documents.list(teamId, {
        page: params?.page,
        limit: params?.limit,
      })

      // 클라이언트 사이드 필터링 (상태별)
      if (params?.status) {
        return {
          ...response,
          documents: response.documents.filter((doc) => doc.status === params.status),
        }
      }

      return response
    },
    enabled: !!teamId,
  })
}

/**
 * 문서 상세 조회 훅
 */
export function useDocument(documentId: string | null) {
  return useQuery({
    queryKey: ['document', documentId],
    queryFn: async () => {
      if (!documentId) {
        throw new Error('Document ID is required')
      }
      return api.documents.get(documentId)
    },
    enabled: !!documentId,
  })
}

/**
 * 파일 업로드 mutation
 */
export function useUploadDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ file, teamId }: { file: File; teamId: string }) => {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('teamId', teamId)

      return api.documents.upload(formData)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

/**
 * 문서 삭제 mutation
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (documentId: string) => api.documents.delete(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}
