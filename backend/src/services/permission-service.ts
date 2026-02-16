import { db } from '../db'
import { teamMembers, documents } from '../db/schema'
import { eq, and } from 'drizzle-orm'

/**
 * 권한 서비스: 팀 멤버십 및 권한 확인
 */
export const permissionService = {
  /**
   * 팀 멤버 여부 확인
   */
  async isTeamMember(userId: string, teamId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(teamMembers)
      .where(and(eq(teamMembers.userId, userId), eq(teamMembers.teamId, teamId)))
      .limit(1)

    return result.length > 0
  },

  /**
   * 팀 내 역할 확인
   */
  async getTeamRole(
    userId: string,
    teamId: string
  ): Promise<'owner' | 'admin' | 'member' | null> {
    const result = await db
      .select()
      .from(teamMembers)
      .where(and(eq(teamMembers.userId, userId), eq(teamMembers.teamId, teamId)))
      .limit(1)

    return result[0]?.role ?? null
  },

  /**
   * 문서 접근 권한 확인 (팀 멤버만)
   */
  async canAccessDocument(userId: string, documentId: string): Promise<boolean> {
    // 문서의 teamId 조회
    const document = await db
      .select({ teamId: documents.teamId })
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1)

    if (!document[0]) {
      return false
    }

    // 해당 팀의 멤버인지 확인
    return this.isTeamMember(userId, document[0].teamId)
  },

  /**
   * 관리자 권한 확인 (owner 또는 admin)
   */
  async isTeamAdmin(userId: string, teamId: string): Promise<boolean> {
    const role = await this.getTeamRole(userId, teamId)
    return role === 'owner' || role === 'admin'
  },

  /**
   * 팀 소유자 확인
   */
  async isTeamOwner(userId: string, teamId: string): Promise<boolean> {
    const role = await this.getTeamRole(userId, teamId)
    return role === 'owner'
  },

  /**
   * 사용자가 속한 모든 팀 조회
   */
  async getUserTeams(userId: string): Promise<
    Array<{
      teamId: string
      role: 'owner' | 'admin' | 'member'
      joinedAt: Date
    }>
  > {
    const result = await db
      .select({
        teamId: teamMembers.teamId,
        role: teamMembers.role,
        joinedAt: teamMembers.joinedAt,
      })
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))

    return result
  },

  /**
   * 팀의 모든 멤버 조회
   */
  async getTeamMembers(teamId: string): Promise<
    Array<{
      userId: string
      role: 'owner' | 'admin' | 'member'
      joinedAt: Date
    }>
  > {
    const result = await db
      .select({
        userId: teamMembers.userId,
        role: teamMembers.role,
        joinedAt: teamMembers.joinedAt,
      })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId))

    return result
  },
}
