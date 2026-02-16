import { Queue } from 'bullmq'

/**
 * 문서 처리 큐
 * - 문서 파싱
 * - 청크 분할
 * - 임베딩 생성
 */
export const documentQueue = new Queue('document-processing', {
  connection: {
    host: new URL(process.env.REDIS_URL ?? 'redis://localhost:6379').hostname,
    port: Number(new URL(process.env.REDIS_URL ?? 'redis://localhost:6379').port) || 6379,
    maxRetriesPerRequest: null,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 100, // 최근 100개의 완료된 작업만 보관
      age: 24 * 3600, // 24시간 후 삭제
    },
    removeOnFail: {
      count: 500, // 최근 500개의 실패한 작업만 보관
      age: 7 * 24 * 3600, // 7일 후 삭제
    },
  },
})

/**
 * 문서 처리 작업 데이터 타입
 */
export interface DocumentProcessingJob {
  documentId: string
  filePath: string
  fileType: string
}

/**
 * 큐에 문서 처리 작업 추가
 */
export async function addDocumentProcessingJob(data: DocumentProcessingJob) {
  return await documentQueue.add('process-document', data, {
    jobId: data.documentId, // 중복 작업 방지
  })
}

/**
 * 큐 상태 조회
 */
export async function getQueueStatus() {
  const [waiting, active, completed, failed] = await Promise.all([
    documentQueue.getWaitingCount(),
    documentQueue.getActiveCount(),
    documentQueue.getCompletedCount(),
    documentQueue.getFailedCount(),
  ])

  return {
    waiting,
    active,
    completed,
    failed,
  }
}

/**
 * 특정 작업 조회
 */
export async function getJob(jobId: string) {
  return await documentQueue.getJob(jobId)
}

/**
 * 실패한 작업 재시도
 */
export async function retryFailedJob(jobId: string) {
  const job = await documentQueue.getJob(jobId)
  if (job) {
    await job.retry()
  }
}

/**
 * 큐 정리 (완료/실패한 작업 삭제)
 */
export async function cleanQueue() {
  await documentQueue.clean(1000, 100, 'completed')
  await documentQueue.clean(1000, 100, 'failed')
}
