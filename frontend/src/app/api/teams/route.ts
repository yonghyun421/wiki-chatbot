import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { db } from '@wiki-chatbot/backend/db'
import { teams, teamMembers } from '@wiki-chatbot/backend/db/schema'
import type { NewTeam, NewTeamMember } from '@wiki-chatbot/backend/db/schema'
import { eq } from 'drizzle-orm'

// POST 요청 스키마
const createTeamSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[a-z0-9-]+$/, 'slug는 소문자, 숫자, 하이픈만 사용할 수 있습니다.'),
  description: z.string().optional(),
})

/**
 * GET /api/teams
 * 사용자가 속한 팀 목록 조회
 */
export async function GET(_request: NextRequest) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    // 사용자가 속한 팀 목록 조회
    const userTeams = await db
      .select({
        id: teams.id,
        name: teams.name,
        slug: teams.slug,
        description: teams.description,
        createdAt: teams.createdAt,
        updatedAt: teams.updatedAt,
        role: teamMembers.role,
        joinedAt: teamMembers.joinedAt,
      })
      .from(teams)
      .innerJoin(teamMembers, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.userId, session.user.id))

    return NextResponse.json({ teams: userTeams })
  } catch (error) {
    console.error('팀 목록 조회 중 오류:', error)
    return NextResponse.json(
      { error: '팀 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/teams
 * 새 팀 생성
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    // 요청 바디 검증
    const body = await request.json()
    const validated = createTeamSchema.parse(body)

    // slug 중복 확인
    const existingTeam = await db
      .select()
      .from(teams)
      .where(eq(teams.slug, validated.slug))
      .limit(1)

    if (existingTeam.length > 0) {
      return NextResponse.json(
        { error: '이미 사용 중인 slug입니다.' },
        { status: 409 }
      )
    }

    // 팀 생성
    const newTeam: NewTeam = {
      name: validated.name,
      slug: validated.slug,
      description: validated.description ?? null,
    }

    const createdTeam = await db.insert(teams).values(newTeam).returning()

    // 생성자를 owner로 추가
    const newMember: NewTeamMember = {
      teamId: createdTeam[0].id,
      userId: session.user.id,
      role: 'owner',
    }

    await db.insert(teamMembers).values(newMember)

    return NextResponse.json(createdTeam[0], { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('팀 생성 중 오류:', error)
    return NextResponse.json({ error: '팀 생성에 실패했습니다.' }, { status: 500 })
  }
}
