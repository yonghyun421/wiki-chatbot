export type TeamRole = 'owner' | 'admin' | 'member'

export interface Team {
  id: string
  name: string
  slug: string
  description?: string
  createdAt: string
  updatedAt: string
}

export interface TeamMember {
  id: string
  teamId: string
  userId: string
  role: TeamRole
  joinedAt: string
  user?: {
    id: string
    name: string
    email: string
    image?: string
  }
}

export interface CreateTeamRequest {
  name: string
  description?: string
}

export interface InviteMemberRequest {
  email: string
  role: TeamRole
}
