import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { documentService } from '@wiki-chatbot/backend/services/document-service'
import { permissionService } from '@wiki-chatbot/backend/services/permission-service'
import { uploadFile, STORAGE_BUCKETS } from '@/lib/supabase'
import { documentQueue } from '@wiki-chatbot/backend/worker/queues'

// 허용되는 파일 타입
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/msword', // .doc
]

// 최대 파일 크기 (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024

/**
 * POST /api/documents/upload
 * 파일 업로드 → 문서 생성 → Worker 큐에 추가
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    // FormData 파싱
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const teamId = formData.get('teamId') as string | null
    const title = formData.get('title') as string | null

    if (!file || !teamId) {
      return NextResponse.json(
        { error: 'file과 teamId가 필요합니다.' },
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

    // 파일 타입 검증
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: '지원하지 않는 파일 형식입니다.' },
        { status: 400 }
      )
    }

    // 파일 크기 검증
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: '파일 크기는 50MB를 초과할 수 없습니다.' },
        { status: 400 }
      )
    }

    // 파일명에서 확장자 추출
    const fileExtension = file.name.split('.').pop() ?? 'unknown'

    // 고유한 파일 경로 생성
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const filePath = `${teamId}/${timestamp}-${randomString}.${fileExtension}`

    // Supabase Storage에 업로드
    const { path: uploadedPath } = await uploadFile({
      bucket: STORAGE_BUCKETS.DOCUMENTS,
      path: filePath,
      file,
      contentType: file.type,
    })

    // 문서 메타데이터 생성
    const document = await documentService.create({
      teamId,
      uploadedBy: session.user.id,
      title: title ?? file.name,
      filePath: uploadedPath,
      fileType: file.type,
      fileSize: file.size,
    })

    // Worker 큐에 작업 추가
    await documentQueue.add('process-document', {
      documentId: document.id,
      filePath: uploadedPath,
      fileType: file.type,
    })

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    console.error('파일 업로드 중 오류:', error)
    return NextResponse.json(
      { error: '파일 업로드에 실패했습니다.' },
      { status: 500 }
    )
  }
}
