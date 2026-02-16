import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { documentService } from '@wiki-chatbot/backend/services/document-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'
import { deleteFile, STORAGE_BUCKETS } from '@/lib/supabase'

/**
 * GET /api/documents/[id]
 * 문서 상세 조회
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

    const { id: documentId } = await params

    // 문서 조회
    const document = await documentService.getById(documentId)
    if (!document) {
      return NextResponse.json(
        { error: '문서를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 권한 확인
    const canAccess = await permissionService.canAccessDocument(
      session.user.id,
      documentId
    )
    if (!canAccess) {
      return NextResponse.json(
        { error: '해당 문서에 접근 권한이 없습니다.' },
        { status: 403 }
      )
    }

    return NextResponse.json(document)
  } catch (error) {
    console.error('문서 조회 중 오류:', error)
    return NextResponse.json({ error: '문서 조회에 실패했습니다.' }, { status: 500 })
  }
}

/**
 * DELETE /api/documents/[id]
 * 문서 삭제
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

    const { id: documentId } = await params

    // 문서 조회
    const document = await documentService.getById(documentId)
    if (!document) {
      return NextResponse.json(
        { error: '문서를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 관리자 권한 확인
    const isAdmin = await permissionService.isTeamAdmin(
      session.user.id,
      document.teamId
    )
    if (!isAdmin) {
      return NextResponse.json(
        { error: '문서를 삭제할 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // Supabase Storage에서 파일 삭제
    try {
      await deleteFile(STORAGE_BUCKETS.DOCUMENTS, document.filePath)
    } catch (error) {
      console.error('파일 삭제 중 오류:', error)
      // 파일 삭제 실패해도 메타데이터는 삭제 진행
    }

    // 문서 메타데이터 삭제 (chunks는 cascade 삭제됨)
    await documentService.delete(documentId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('문서 삭제 중 오류:', error)
    return NextResponse.json({ error: '문서 삭제에 실패했습니다.' }, { status: 500 })
  }
}
