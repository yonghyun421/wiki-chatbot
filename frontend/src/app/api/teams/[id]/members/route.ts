import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { db } from '@wiki-chatbot/backend/db'
import { users, teamMembers } from '@wiki-chatbot/backend/db/schema'
import type { NewTeamMember } from '@wiki-chatbot/backend/db/schema'
import { eq, and } from 'drizzle-orm'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

// POST 요청 스키마 (멤버 초대)
const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'member']).default('member'),
})

// DELETE 요청 스키마 (멤버 제거)
const removeMemberSchema = z.object({
  userId: z.string().uuid(),
})

/**
 * GET /api/teams/[id]/members
 * 팀 멤버 목록 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    const { id: teamId } = await params

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(session.user.id, teamId)
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 팀에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 팀 멤버 목록 조회
    const members = await db
      .select({
        id: teamMembers.id,
        userId: users.id,
        email: users.email,
        name: users.name,
        image: users.image,
        role: teamMembers.role,
        joinedAt: teamMembers.joinedAt,
      })
      .from(teamMembers)
      .innerJoin(users, eq(users.id, teamMembers.userId))
      .where(eq(teamMembers.teamId, teamId))

    return NextResponse.json({ members })
  } catch (error) {
    console.error('팀 멤버 목록 조회 중 오류:', error)
    return NextResponse.json(
      { error: '팀 멤버 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/teams/[id]/members
 * 팀 멤버 초대
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    const { id: teamId } = await params

    // 관리자 권한 확인
    const isAdmin = await permissionService.isTeamAdmin(session.user.id, teamId)
    if (!isAdmin) {
      return NextResponse.json(
        { error: '멤버를 초대할 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 요청 바디 검증
    const body = await request.json()
    const validated = inviteMemberSchema.parse(body)

    // 초대할 사용자 조회
    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, validated.email))
      .limit(1)

    if (user.length === 0) {
      return NextResponse.json(
        { error: '해당 이메일의 사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 이미 팀 멤버인지 확인
    const existingMember = await db
      .select()
      .from(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, user[0].id)))
      .limit(1)

    if (existingMember.length > 0) {
      return NextResponse.json(
        { error: '이미 팀 멤버입니다.' },
        { status: 409 }
      )
    }

    // 멤버 추가
    const newMember: NewTeamMember = {
      teamId,
      userId: user[0].id,
      role: validated.role,
    }

    const createdMember = await db.insert(teamMembers).values(newMember).returning()

    // 사용자 정보와 함께 반환
    return NextResponse.json(
      {
        id: createdMember[0].id,
        userId: user[0].id,
        email: user[0].email,
        name: user[0].name,
        image: user[0].image,
        role: createdMember[0].role,
        joinedAt: createdMember[0].joinedAt,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('멤버 초대 중 오류:', error)
    return NextResponse.json({ error: '멤버 초대에 실패했습니다.' }, { status: 500 })
  }
}

/**
 * DELETE /api/teams/[id]/members
 * 팀 멤버 제거
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    const { id: teamId } = await params

    // 요청 바디 검증
    const body = await request.json()
    const validated = removeMemberSchema.parse(body)

    // 관리자 권한 확인
    const isAdmin = await permissionService.isTeamAdmin(session.user.id, teamId)
    if (!isAdmin) {
      return NextResponse.json(
        { error: '멤버를 제거할 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 제거할 멤버의 역할 확인
    const targetRole = await permissionService.getTeamRole(validated.userId, teamId)

    // owner는 제거할 수 없음
    if (targetRole === 'owner') {
      return NextResponse.json(
        { error: '팀 소유자는 제거할 수 없습니다.' },
        { status: 400 }
      )
    }

    // 멤버 제거
    const result = await db
      .delete(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, validated.userId)))
      .returning()

    if (result.length === 0) {
      return NextResponse.json(
        { error: '해당 멤버를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('멤버 제거 중 오류:', error)
    return NextResponse.json({ error: '멤버 제거에 실패했습니다.' }, { status: 500 })
  }
}
