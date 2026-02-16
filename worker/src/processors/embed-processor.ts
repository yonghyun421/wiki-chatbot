import OpenAI from 'openai'
import { config } from '../config.js'

const openai = new OpenAI({ apiKey: config.openai.apiKey })

// 배치 임베딩 생성
export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return []
  }

  const { embeddingModel, embeddingBatchSize } = config.openai
  const allEmbeddings: number[][] = []

  // 배치 단위로 처리
  for (let i = 0; i < texts.length; i += embeddingBatchSize) {
    const batch = texts.slice(i, i + embeddingBatchSize)

    const response = await openai.embeddings.create({
      model: embeddingModel,
      input: batch,
    })

    const embeddings = response.data
      .sort((a, b) => a.index - b.index)
      .map(item => item.embedding)

    allEmbeddings.push(...embeddings)
  }

  return allEmbeddings
}

// 단일 텍스트 임베딩
export async function generateSingleEmbedding(text: string): Promise<number[]> {
  const [embedding] = await generateEmbeddings([text])
  return embedding
}
