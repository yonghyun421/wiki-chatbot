import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { db } from '@wiki-chatbot/backend/db'
import { teams } from '@wiki-chatbot/backend/db/schema'
import { eq } from 'drizzle-orm'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

// PUT 요청 스키마
const updateTeamSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
})

/**
 * GET /api/teams/[id]
 * 팀 상세 조회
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

    // 팀 조회
    const team = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1)

    if (team.length === 0) {
      return NextResponse.json({ error: '팀을 찾을 수 없습니다.' }, { status: 404 })
    }

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(session.user.id, teamId)
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 팀에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 사용자의 역할 조회
    const role = await permissionService.getTeamRole(session.user.id, teamId)

    return NextResponse.json({
      ...team[0],
      userRole: role,
    })
  } catch (error) {
    console.error('팀 조회 중 오류:', error)
    return NextResponse.json({ error: '팀 조회에 실패했습니다.' }, { status: 500 })
  }
}

/**
 * PUT /api/teams/[id]
 * 팀 정보 수정
 */
export async function PUT(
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
        { error: '팀을 수정할 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 요청 바디 검증
    const body = await request.json()
    const validated = updateTeamSchema.parse(body)

    // 업데이트할 데이터 구성
    const updateData: Partial<{ name: string; description: string | null }> = {}

    if (validated.name !== undefined) {
      updateData.name = validated.name
    }

    if (validated.description !== undefined) {
      updateData.description = validated.description || null
    }

    // 팀 정보 업데이트
    const updatedTeam = await db
      .update(teams)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(teams.id, teamId))
      .returning()

    if (updatedTeam.length === 0) {
      return NextResponse.json({ error: '팀을 찾을 수 없습니다.' }, { status: 404 })
    }

    return NextResponse.json(updatedTeam[0])
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('팀 수정 중 오류:', error)
    return NextResponse.json({ error: '팀 수정에 실패했습니다.' }, { status: 500 })
  }
}

/**
 * DELETE /api/teams/[id]
 * 팀 삭제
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

    // 소유자 권한 확인
    const isOwner = await permissionService.isTeamOwner(session.user.id, teamId)
    if (!isOwner) {
      return NextResponse.json(
        { error: '팀을 삭제할 권한이 없습니다. 소유자만 삭제할 수 있습니다.' },
        { status: 403 }
      )
    }

    // 팀 삭제 (연관 데이터는 cascade 삭제됨)
    await db.delete(teams).where(eq(teams.id, teamId))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('팀 삭제 중 오류:', error)
    return NextResponse.json({ error: '팀 삭제에 실패했습니다.' }, { status: 500 })
  }
}
