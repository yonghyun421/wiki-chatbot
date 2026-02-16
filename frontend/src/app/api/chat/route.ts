import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { chatService } from '@wiki-chatbot/backend/services/chat-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

// POST 요청 스키마
const createConversationSchema = z.object({
  teamId: z.string().uuid(),
  title: z.string().optional(),
})

/**
 * POST /api/chat
 * 새 대화 생성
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
    const validated = createConversationSchema.parse(body)

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(
      session.user.id,
      validated.teamId
    )
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 팀에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 대화 생성
    const conversation = await chatService.createConversation(
      session.user.id,
      validated.teamId,
      validated.title
    )

    return NextResponse.json(conversation, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('대화 생성 중 오류:', error)
    return NextResponse.json(
      { error: '대화 생성에 실패했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/chat?teamId=xxx
 * 대화 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    // Query 파라미터 추출
    const { searchParams } = new URL(request.url)
    const teamId = searchParams.get('teamId')

    if (!teamId) {
      return NextResponse.json(
        { error: 'teamId 파라미터가 필요합니다.' },
        { status: 400 }
      )
    }

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(session.user.id, teamId)
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 팀에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 대화 목록 조회
    const conversations = await chatService.listConversations(session.user.id, teamId)

    return NextResponse.json({ conversations })
  } catch (error) {
    console.error('대화 목록 조회 중 오류:', error)
    return NextResponse.json(
      { error: '대화 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
