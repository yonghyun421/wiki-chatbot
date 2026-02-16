import { createClient } from '@supabase/supabase-js'
import { config } from '../config.js'

// Worker용 Supabase 클라이언트 (Service Role Key 사용)
export const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey
)

// Storage 버킷 이름
export const STORAGE_BUCKETS = {
  DOCUMENTS: 'documents',
} as const

// 파일 다운로드
export async function downloadFile(bucket: string, path: string): Promise<Buffer> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .download(path)

  if (error) {
    throw new Error(`파일 다운로드 실패: ${error.message}`)
  }

  // Blob을 Buffer로 변환
  const arrayBuffer = await data.arrayBuffer()
  return Buffer.from(arrayBuffer)
}
