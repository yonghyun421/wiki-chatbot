import type { Conversation, Message } from '@/types/chat'
import type { Document, DocumentListResponse } from '@/types/document'
import type { Team, TeamMember, CreateTeamRequest, InviteMemberRequest } from '@/types/team'

const API_BASE = '/api'

// 에러 클래스 정의
class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

// fetch 래퍼
async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new ApiError(response.status, error.error || 'Request failed')
  }
  return response.json()
}

// API 메서드들
export const api = {
  // 대화
  chat: {
    list: () => fetchApi<Conversation[]>('/chat'),
    create: (teamId: string) =>
      fetchApi<Conversation>('/chat', {
        method: 'POST',
        body: JSON.stringify({ teamId }),
      }),
    get: (id: string) => fetchApi<{ conversation: Conversation; messages: Message[] }>(`/chat/${id}`),
    sendMessage: async (id: string, message: string) => {
      // 스트리밍 처리
      const response = await fetch(`${API_BASE}/chat/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new ApiError(response.status, error.error || 'Request failed')
      }
      return response
    },
    deleteConversation: (id: string) =>
      fetchApi<void>(`/chat/${id}`, {
        method: 'DELETE',
      }),
  },

  // 문서
  documents: {
    list: (teamId: string, params?: { page?: number; limit?: number }) => {
      const query = new URLSearchParams({
        teamId,
        ...(params?.page && { page: params.page.toString() }),
        ...(params?.limit && { limit: params.limit.toString() }),
      })
      return fetchApi<DocumentListResponse>(`/documents?${query}`)
    },
    upload: async (formData: FormData) => {
      const response = await fetch(`${API_BASE}/documents/upload`, {
        method: 'POST',
        body: formData,
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new ApiError(response.status, error.error || 'Upload failed')
      }
      return response.json() as Promise<Document>
    },
    get: (id: string) => fetchApi<Document>(`/documents/${id}`),
    delete: (id: string) =>
      fetchApi<void>(`/documents/${id}`, {
        method: 'DELETE',
      }),
  },

  // 팀
  teams: {
    list: () => fetchApi<Team[]>('/teams'),
    create: (data: CreateTeamRequest) =>
      fetchApi<Team>('/teams', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => fetchApi<Team>(`/teams/${id}`),
    update: (id: string, data: Partial<CreateTeamRequest>) =>
      fetchApi<Team>(`/teams/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      fetchApi<void>(`/teams/${id}`, {
        method: 'DELETE',
      }),
    getMembers: (id: string) => fetchApi<TeamMember[]>(`/teams/${id}/members`),
    inviteMember: (id: string, data: InviteMemberRequest) =>
      fetchApi<TeamMember>(`/teams/${id}/members`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    removeMember: (teamId: string, memberId: string) =>
      fetchApi<void>(`/teams/${teamId}/members/${memberId}`, {
        method: 'DELETE',
      }),
  },
}

export { ApiError }
