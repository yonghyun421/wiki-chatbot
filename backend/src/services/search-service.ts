import { db } from '../db'
import { documentChunks, documents } from '../db/schema'
import { eq, and, sql } from 'drizzle-orm'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

interface SearchResult {
  id: string
  documentId: string
  content: string
  similarity: number
  metadata: {
    heading?: string
    pageNumber?: number
  } | null
  documentTitle?: string
}

interface RerankResult {
  content: string
  score: number
  originalIndex: number
}

/**
 * 검색 서비스: 벡터 유사도 검색 및 Rerank
 */
export const searchService = {
  /**
   * 벡터 유사도 검색 (pgvector cosine similarity)
   */
  async searchSimilar(params: {
    embedding: number[]
    teamId: string
    topK?: number
    threshold?: number
  }): Promise<SearchResult[]> {
    const { embedding, teamId, topK = 10, threshold = 0.7 } = params

    // 임베딩을 pgvector 형식으로 변환
    const embeddingStr = `[${embedding.join(',')}]`

    // SQL raw query로 벡터 유사도 검색
    // 1 - (embedding <=> $1) = cosine similarity
    const results = await db.execute<{
      id: string
      document_id: string
      content: string
      similarity: number
      metadata: { heading?: string; pageNumber?: number } | null
      document_title: string
    }>(sql`
      SELECT
        dc.id,
        dc.document_id,
        dc.content,
        1 - (dc.embedding <=> ${embeddingStr}::vector) as similarity,
        dc.metadata,
        d.title as document_title
      FROM document_chunks dc
      INNER JOIN documents d ON dc.document_id = d.id
      WHERE d.team_id = ${teamId}
        AND d.status = 'ready'
        AND 1 - (dc.embedding <=> ${embeddingStr}::vector) >= ${threshold}
      ORDER BY dc.embedding <=> ${embeddingStr}::vector
      LIMIT ${topK}
    `)

    return (results as unknown as Array<{
      id: string
      document_id: string
      content: string
      similarity: number
      metadata: { heading?: string; pageNumber?: number } | null
      document_title: string
    }>).map((row) => ({
      id: row.id,
      documentId: row.document_id,
      content: row.content,
      similarity: row.similarity,
      metadata: row.metadata,
      documentTitle: row.document_title,
    }))
  },

  /**
   * Rerank: LLM 기반 재정렬 (상위 5개 선택)
   */
  async rerank(
    query: string,
    chunks: Array<{ content: string; similarity: number }>
  ): Promise<RerankResult[]> {
    if (chunks.length === 0) {
      return []
    }

    // 상위 10개만 Rerank 수행
    const chunksToRerank = chunks.slice(0, 10)

    try {
      // GPT를 사용하여 각 청크의 관련성 점수 평가
      const prompt = `다음은 사용자의 질문과 관련 문서 조각들입니다.
각 문서 조각이 질문에 얼마나 관련이 있는지 0-100점으로 평가하세요.

질문: ${query}

문서 조각들:
${chunksToRerank.map((chunk, idx) => `[${idx}] ${chunk.content.substring(0, 500)}`).join('\n\n')}

다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
[
  {"index": 0, "score": 85},
  {"index": 1, "score": 72},
  ...
]`

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              '당신은 문서의 관련성을 평가하는 전문가입니다. 질문과 문서 조각의 관련성을 정확하게 점수화하세요.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      })

      const content = response.choices[0].message.content
      if (!content) {
        throw new Error('Rerank 응답이 비어있습니다.')
      }

      // JSON 파싱
      const parsed = JSON.parse(content) as
        | { scores: Array<{ index: number; score: number }> }
        | Array<{ index: number; score: number }>

      const scores = Array.isArray(parsed) ? parsed : parsed.scores

      // 점수 기준으로 정렬하고 상위 5개 선택
      const rankedResults = scores
        .map((item) => ({
          content: chunksToRerank[item.index].content,
          score: item.score,
          originalIndex: item.index,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)

      return rankedResults
    } catch (error) {
      console.error('Rerank 중 오류 발생:', error)
      // Rerank 실패 시 원본 similarity 점수를 사용
      return chunksToRerank.slice(0, 5).map((chunk, index) => ({
        content: chunk.content,
        score: chunk.similarity * 100,
        originalIndex: index,
      }))
    }
  },

  /**
   * 하이브리드 검색: 벡터 검색 + Rerank
   */
  async hybridSearch(params: {
    query: string
    embedding: number[]
    teamId: string
    topK?: number
    threshold?: number
  }): Promise<SearchResult[]> {
    // 1단계: 벡터 유사도 검색
    const searchResults = await this.searchSimilar(params)

    if (searchResults.length === 0) {
      return []
    }

    // 2단계: Rerank로 재정렬
    const chunksToRerank = searchResults.map((result) => ({
      content: result.content,
      similarity: result.similarity,
    }))

    const rerankedResults = await this.rerank(params.query, chunksToRerank)

    // Rerank 결과를 원본 SearchResult와 매칭
    return rerankedResults.map((reranked) => {
      const original = searchResults[reranked.originalIndex]
      return {
        ...original,
        similarity: reranked.score / 100, // 0-1 범위로 정규화
      }
    })
  },
}
