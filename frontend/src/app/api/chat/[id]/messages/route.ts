import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { chatService } from '@wiki-chatbot/backend/services/chat-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

// POST 요청 스키마
const sendMessageSchema = z.object({
  query: z.string().min(1).max(5000),
})

/**
 * POST /api/chat/[id]/messages
 * 질문 전송 → RAG 응답 스트리밍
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

    const { id: conversationId } = await params

    // 대화 조회
    const result = await chatService.getConversation(conversationId)
    if (!result) {
      return NextResponse.json(
        { error: '대화를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 본인의 대화인지 확인
    if (result.conversation.userId !== session.user.id) {
      return NextResponse.json(
        { error: '해당 대화에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(
      session.user.id,
      result.conversation.teamId
    )
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 팀에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 요청 바디 검증
    const body = await request.json()
    const validated = sendMessageSchema.parse(body)

    // 사용자 메시지 저장
    await chatService.saveMessage({
      conversationId,
      role: 'user',
      content: validated.query,
    })

    // 첫 메시지인 경우 제목 자동 생성
    if (result.messages.length === 0) {
      await chatService.generateTitle(conversationId, validated.query)
    }

    // 대화 히스토리 추출 (최근 5개)
    const history = result.messages.slice(-5).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }))

    // RAG 기반 응답 생성 (스트리밍)
    const stream = await chatService.generateAnswer({
      conversationId,
      query: validated.query,
      teamId: result.conversation.teamId,
      history,
    })

    // 스트리밍 응답 반환
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('메시지 전송 중 오류:', error)
    return NextResponse.json(
      { error: '메시지 전송에 실패했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/chat/[id]/messages
 * 대화의 메시지 목록 조회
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

    const { id: conversationId } = await params

    // 대화 조회
    const result = await chatService.getConversation(conversationId)
    if (!result) {
      return NextResponse.json(
        { error: '대화를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 본인의 대화인지 확인
    if (result.conversation.userId !== session.user.id) {
      return NextResponse.json(
        { error: '해당 대화에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    return NextResponse.json({ messages: result.messages })
  } catch (error) {
    console.error('메시지 조회 중 오류:', error)
    return NextResponse.json(
      { error: '메시지 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
