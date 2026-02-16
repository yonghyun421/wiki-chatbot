import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { documentService } from '@wiki-chatbot/backend/services/document-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'

// POST 요청 스키마
const createDocumentSchema = z.object({
  teamId: z.string().uuid(),
  title: z.string().min(1).max(500),
  filePath: z.string().min(1),
  fileType: z.string().min(1).max(50),
  fileSize: z.number().int().positive(),
})

/**
 * GET /api/documents?teamId=xxx&page=1&limit=20&status=ready
 * 문서 목록 조회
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
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = parseInt(searchParams.get('limit') ?? '20')
    const status = searchParams.get('status') as
      | 'pending'
      | 'processing'
      | 'ready'
      | 'error'
      | null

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

    // 문서 목록 조회
    const result = await documentService.list(teamId, {
      page,
      limit,
      status: status ?? undefined,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('문서 목록 조회 중 오류:', error)
    return NextResponse.json(
      { error: '문서 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/documents
 * 문서 메타데이터 생성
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
    const validated = createDocumentSchema.parse(body)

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

    // 문서 생성
    const document = await documentService.create({
      teamId: validated.teamId,
      uploadedBy: session.user.id,
      title: validated.title,
      filePath: validated.filePath,
      fileType: validated.fileType,
      fileSize: validated.fileSize,
    })

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    console.error('문서 생성 중 오류:', error)
    return NextResponse.json({ error: '문서 생성에 실패했습니다.' }, { status: 500 })
  }
}
