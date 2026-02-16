import OpenAI from 'openai'

// OpenAI 클라이언트 초기화
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const EMBEDDING_MODEL = 'text-embedding-3-small'
const EMBEDDING_DIMENSION = 1536
const MAX_BATCH_SIZE = 100

/**
 * 임베딩 서비스: OpenAI를 사용한 텍스트 임베딩 생성
 */
export const embeddingService = {
  /**
   * 단일 텍스트 임베딩 생성
   */
  async createEmbedding(text: string): Promise<number[]> {
    if (!text.trim()) {
      throw new Error('임베딩할 텍스트가 비어있습니다.')
    }

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
      dimensions: EMBEDDING_DIMENSION,
    })

    return response.data[0].embedding
  },

  /**
   * 배치 임베딩 생성 (최대 100개씩)
   */
  async createBatchEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return []
    }

    if (texts.length > MAX_BATCH_SIZE) {
      throw new Error(
        `배치 크기가 최대값(${MAX_BATCH_SIZE})을 초과했습니다. ${texts.length}개가 요청되었습니다.`
      )
    }

    // 빈 텍스트 필터링
    const validTexts = texts.filter((text) => text.trim())
    if (validTexts.length === 0) {
      throw new Error('유효한 텍스트가 없습니다.')
    }

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: validTexts,
      dimensions: EMBEDDING_DIMENSION,
    })

    return response.data.map((item) => item.embedding)
  },

  /**
   * 대용량 배치 임베딩 생성 (자동으로 청크 단위로 분할)
   */
  async createLargeBatchEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return []
    }

    const results: number[][] = []

    // 청크 단위로 분할하여 처리
    for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
      const chunk = texts.slice(i, i + MAX_BATCH_SIZE)
      const embeddings = await this.createBatchEmbeddings(chunk)
      results.push(...embeddings)
    }

    return results
  },

  /**
   * 임베딩 모델 정보 반환
   */
  getModelInfo() {
    return {
      model: EMBEDDING_MODEL,
      dimension: EMBEDDING_DIMENSION,
      maxBatchSize: MAX_BATCH_SIZE,
    }
  },
}
