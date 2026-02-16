import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { chatService } from '@wiki-chatbot/backend/services/chat-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

/**
 * GET /api/chat/[id]
 * 대화 상세 + 메시지 조회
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

    // 팀 멤버 권한 확인
    const isMember = await permissionService.isTeamMember(
      session.user.id,
      result.conversation.teamId
    )
    if (!isMember) {
      return NextResponse.json(
        { error: '해당 대화에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 본인의 대화인지 확인
    if (result.conversation.userId !== session.user.id) {
      return NextResponse.json(
        { error: '해당 대화에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('대화 조회 중 오류:', error)
    return NextResponse.json({ error: '대화 조회에 실패했습니다.' }, { status: 500 })
  }
}

/**
 * DELETE /api/chat/[id]
 * 대화 삭제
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
        { error: '해당 대화를 삭제할 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 대화 삭제
    await chatService.deleteConversation(conversationId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('대화 삭제 중 오류:', error)
    return NextResponse.json({ error: '대화 삭제에 실패했습니다.' }, { status: 500 })
  }
}
