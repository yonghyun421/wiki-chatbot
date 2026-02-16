import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import type { CreateTeamRequest, InviteMemberRequest } from '@/types/team'

/**
 * 팀 목록 조회 훅
 */
export function useTeams() {
  return useQuery({
    queryKey: ['teams'],
    queryFn: () => api.teams.list(),
  })
}

/**
 * 팀 상세 조회 훅
 */
export function useTeam(teamId: string | null) {
  return useQuery({
    queryKey: ['team', teamId],
    queryFn: async () => {
      if (!teamId) {
        throw new Error('Team ID is required')
      }
      return api.teams.get(teamId)
    },
    enabled: !!teamId,
  })
}

/**
 * 팀 멤버 목록 조회 훅
 */
export function useTeamMembers(teamId: string | null) {
  return useQuery({
    queryKey: ['team-members', teamId],
    queryFn: async () => {
      if (!teamId) {
        throw new Error('Team ID is required')
      }
      return api.teams.getMembers(teamId)
    },
    enabled: !!teamId,
  })
}

/**
 * 팀 생성 mutation
 */
export function useCreateTeam() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateTeamRequest) => api.teams.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

/**
 * 팀 정보 수정 mutation
 */
export function useUpdateTeam() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teamId, data }: { teamId: string; data: Partial<CreateTeamRequest> }) =>
      api.teams.update(teamId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['team', variables.teamId] })
    },
  })
}

/**
 * 멤버 초대 mutation
 */
export function useInviteMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teamId, data }: { teamId: string; data: InviteMemberRequest }) =>
      api.teams.inviteMember(teamId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['team-members', variables.teamId] })
    },
  })
}

/**
 * 멤버 제거 mutation
 */
export function useRemoveMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teamId, memberId }: { teamId: string; memberId: string }) =>
      api.teams.removeMember(teamId, memberId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['team-members', variables.teamId] })
    },
  })
}
