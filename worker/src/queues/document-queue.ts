import { Queue, QueueEvents } from 'bullmq'
import { config } from '../config.js'

// Redis 연결 옵션 (URL에서 host/port 추출)
function parseRedisUrl(url: string) {
  const parsed = new URL(url)
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    maxRetriesPerRequest: null as null,
  }
}

// 문서 처리 큐 - 3단계 파이프라인
export const documentQueue = new Queue('document-processing', {
  connection: parseRedisUrl(config.redis.url),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
})

// 작업 타입 정의
export interface ParseJobData {
  documentId: string
  filePath: string
  fileType: string
}

export interface ChunkJobData {
  documentId: string
  content: string
  title: string
}

export interface EmbedJobData {
  documentId: string
  chunks: Array<{
    content: string
    chunkIndex: number
    tokenCount: number
    metadata: Record<string, unknown>
  }>
}

export type DocumentJobData =
  | { step: 'parse'; data: ParseJobData }
  | { step: 'chunk'; data: ChunkJobData }
  | { step: 'embed'; data: EmbedJobData }

// 큐에 문서 처리 작업 추가
export async function addDocumentJob(data: ParseJobData) {
  return documentQueue.add('process-document', {
    step: 'parse',
    data,
  } as DocumentJobData, {
    jobId: `doc-${data.documentId}`,
  })
}

// 큐 이벤트
export const queueEvents = new QueueEvents('document-processing', {
  connection: parseRedisUrl(config.redis.url),
})
