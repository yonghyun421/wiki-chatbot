import { db } from '../db'
import { documents, documentChunks } from '../db/schema'
import type { Document, NewDocument } from '../db/schema'
import { eq, and, desc, count } from 'drizzle-orm'

interface ListOptions {
  page?: number
  limit?: number
  status?: 'pending' | 'processing' | 'ready' | 'error'
}

interface ListResult {
  documents: Document[]
  total: number
}

/**
 * 문서 서비스: 문서 CRUD 및 관리
 */
export const documentService = {
  /**
   * 문서 목록 조회 (팀 기반, 페이지네이션)
   */
  async list(teamId: string, options: ListOptions = {}): Promise<ListResult> {
    const { page = 1, limit = 20, status } = options
    const offset = (page - 1) * limit

    // WHERE 조건 구성
    const conditions = [eq(documents.teamId, teamId)]
    if (status) {
      conditions.push(eq(documents.status, status))
    }

    // 문서 목록 조회
    const documentList = await db
      .select()
      .from(documents)
      .where(and(...conditions))
      .orderBy(desc(documents.createdAt))
      .limit(limit)
      .offset(offset)

    // 전체 개수 조회
    const totalResult = await db
      .select({ count: count() })
      .from(documents)
      .where(and(...conditions))

    return {
      documents: documentList,
      total: totalResult[0]?.count ?? 0,
    }
  },

  /**
   * 문서 상세 조회
   */
  async getById(id: string): Promise<Document | null> {
    const result = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    return result[0] ?? null
  },

  /**
   * 문서 생성 (메타데이터만)
   */
  async create(data: {
    teamId: string
    uploadedBy: string
    title: string
    filePath: string
    fileType: string
    fileSize: number
  }): Promise<Document> {
    const newDocument: NewDocument = {
      teamId: data.teamId,
      uploadedBy: data.uploadedBy,
      title: data.title,
      filePath: data.filePath,
      fileType: data.fileType,
      fileSize: data.fileSize,
      status: 'pending',
      chunkCount: 0,
    }

    const result = await db
      .insert(documents)
      .values(newDocument)
      .returning()

    return result[0]
  },

  /**
   * 문서 상태 업데이트
   */
  async updateStatus(
    id: string,
    status: 'pending' | 'processing' | 'ready' | 'error',
    chunkCount?: number,
    errorMessage?: string
  ): Promise<Document> {
    const updateData: Partial<Document> = {
      status,
      updatedAt: new Date(),
    }

    if (chunkCount !== undefined) {
      updateData.chunkCount = chunkCount
    }

    if (errorMessage !== undefined) {
      updateData.errorMessage = errorMessage
    }

    const result = await db
      .update(documents)
      .set(updateData)
      .where(eq(documents.id, id))
      .returning()

    return result[0]
  },

  /**
   * 문서 삭제 (연관 chunks는 cascade 삭제됨)
   */
  async delete(id: string): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id))
  },

  /**
   * 문서의 청크 개수 조회
   */
  async getChunkCount(documentId: string): Promise<number> {
    const result = await db
      .select({ count: count() })
      .from(documentChunks)
      .where(eq(documentChunks.documentId, documentId))

    return result[0]?.count ?? 0
  },
}
