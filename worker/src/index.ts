import { Worker } from 'bullmq'
import { eq } from 'drizzle-orm'
import { config } from './config.js'
import { type DocumentJobData, documentQueue } from './queues/document-queue.js'
import { db } from './utils/db.js'
import { documents, documentChunks } from '@wiki-chatbot/backend/db/schema'
import { downloadFile, STORAGE_BUCKETS } from './utils/storage.js'
import { parseDocument } from './processors/parse-processor.js'
import { chunkText } from './processors/chunk-processor.js'
import { generateEmbeddings } from './processors/embed-processor.js'

function parseRedisUrl(url: string) {
  const parsed = new URL(url)
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    maxRetriesPerRequest: null as null,
  }
}

const connection = parseRedisUrl(config.redis.url)

console.log('🚀 문서 처리 워커 시작...')

const worker = new Worker<DocumentJobData>(
  'document-processing',
  async (job) => {
    console.log(`📋 작업 처리 중: ${job.id} (${job.data.step})`)

    try {
      switch (job.data.step) {
        case 'parse': {
          const { documentId, filePath, fileType } = job.data.data
          console.log(`📄 문서 파싱 시작: ${documentId}`)

          // 문서 상태를 'processing'으로 업데이트
          await db
            .update(documents)
            .set({ status: 'processing', updatedAt: new Date() })
            .where(eq(documents.id, documentId))

          // Supabase Storage에서 파일 다운로드
          job.updateProgress(10)
          const fileBuffer = await downloadFile(STORAGE_BUCKETS.DOCUMENTS, filePath)
          console.log(`📥 파일 다운로드 완료: ${filePath}`)

          // 파일 파싱
          job.updateProgress(30)
          const fileName = filePath.split('/').pop() || 'unknown'
          const parseResult = await parseDocument(fileBuffer, fileType, fileName)
          console.log(`✅ 파싱 완료: ${parseResult.title} (${parseResult.metadata.wordCount} 단어)`)

          // 다음 단계(chunk)로 진행
          job.updateProgress(50)
          await documentQueue.add('process-document', {
            step: 'chunk',
            data: {
              documentId,
              content: parseResult.content,
              title: parseResult.title,
            },
          })

          console.log(`✂️ 청킹 단계로 이동: ${documentId}`)
          break
        }

        case 'chunk': {
          const { documentId, content, title } = job.data.data
          console.log(`✂️ 텍스트 청킹 시작: ${documentId}`)

          // 텍스트 청킹
          job.updateProgress(20)
          const chunks = chunkText(content, title)
          console.log(`✅ 청킹 완료: ${chunks.length}개 청크 생성`)

          if (chunks.length === 0) {
            throw new Error('청크가 생성되지 않았습니다.')
          }

          // 다음 단계(embed)로 진행
          job.updateProgress(50)
          await documentQueue.add('process-document', {
            step: 'embed',
            data: {
              documentId,
              chunks: chunks.map(c => ({
                content: c.content,
                chunkIndex: c.chunkIndex,
                tokenCount: c.tokenCount,
                metadata: c.metadata,
              })),
            },
          })

          console.log(`🧮 임베딩 단계로 이동: ${documentId}`)
          break
        }

        case 'embed': {
          const { documentId, chunks } = job.data.data
          console.log(`🧮 임베딩 생성 시작: ${documentId} (${chunks.length}개 청크)`)

          // 배치 임베딩 생성
          job.updateProgress(30)
          const texts = chunks.map(c => c.content)
          const embeddings = await generateEmbeddings(texts)
          console.log(`✅ 임베딩 생성 완료: ${embeddings.length}개`)

          if (embeddings.length !== chunks.length) {
            throw new Error(
              `임베딩 개수 불일치: ${embeddings.length} vs ${chunks.length}`
            )
          }

          // DB에 청크와 임베딩 배치 삽입
          job.updateProgress(70)
          const chunkRecords = chunks.map((chunk, index) => ({
            documentId,
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
            tokenCount: chunk.tokenCount,
            embedding: embeddings[index],
            metadata: chunk.metadata,
          }))

          await db.insert(documentChunks).values(chunkRecords)
          console.log(`💾 DB 저장 완료: ${chunkRecords.length}개 청크`)

          // 문서 상태를 'ready'로 업데이트
          job.updateProgress(90)
          await db
            .update(documents)
            .set({
              status: 'ready',
              chunkCount: chunks.length,
              updatedAt: new Date(),
            })
            .where(eq(documents.id, documentId))

          console.log(`✅ 문서 처리 완료: ${documentId}`)
          job.updateProgress(100)
          break
        }
      }
    } catch (error) {
      console.error(`❌ 작업 실패: ${job.id}`, error)

      // 문서 상태를 'error'로 업데이트
      const documentId =
        job.data.step === 'parse'
          ? job.data.data.documentId
          : job.data.step === 'chunk'
          ? job.data.data.documentId
          : job.data.data.documentId

      await db
        .update(documents)
        .set({
          status: 'error',
          errorMessage: error instanceof Error ? error.message : '알 수 없는 오류',
          updatedAt: new Date(),
        })
        .where(eq(documents.id, documentId))

      throw error
    }
  },
  {
    connection,
    concurrency: 5,
  }
)

worker.on('completed', (job) => {
  console.log(`✅ 작업 완료: ${job.id}`)
})

worker.on('failed', (job, err) => {
  console.error(`❌ 작업 실패: ${job?.id}`, err.message)
})

// 정상 종료 처리
process.on('SIGTERM', async () => {
  console.log('📦 워커 종료 중...')
  await worker.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  console.log('📦 워커 종료 중...')
  await worker.close()
  process.exit(0)
})
