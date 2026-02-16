import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase 환경 변수가 설정되지 않았습니다.')
}

/**
 * Supabase 클라이언트 (클라이언트/서버 공용)
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

/**
 * 서버 전용 Supabase 클라이언트
 */
export const supabaseServer = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? supabaseAnonKey
)

/**
 * Storage 버킷 이름
 */
export const STORAGE_BUCKETS = {
  DOCUMENTS: 'documents',
} as const

/**
 * 파일 업로드 헬퍼
 */
export async function uploadFile(params: {
  bucket: string
  path: string
  file: File | Buffer
  contentType?: string
}): Promise<{ path: string; url: string }> {
  const { bucket, path, file, contentType } = params

  const { data, error } = await supabaseServer.storage
    .from(bucket)
    .upload(path, file, {
      contentType,
      upsert: false,
    })

  if (error) {
    throw new Error(`파일 업로드 실패: ${error.message}`)
  }

  // 공개 URL 생성
  const {
    data: { publicUrl },
  } = supabaseServer.storage.from(bucket).getPublicUrl(data.path)

  return {
    path: data.path,
    url: publicUrl,
  }
}

/**
 * 파일 삭제 헬퍼
 */
export async function deleteFile(bucket: string, path: string): Promise<void> {
  const { error } = await supabaseServer.storage.from(bucket).remove([path])

  if (error) {
    throw new Error(`파일 삭제 실패: ${error.message}`)
  }
}

/**
 * 파일 다운로드 URL 생성
 */
export function getFileUrl(bucket: string, path: string): string {
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path)

  return publicUrl
}

/**
 * 서명된 URL 생성 (일시적 접근용)
 */
export async function createSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 3600
): Promise<string> {
  const { data, error } = await supabaseServer.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn)

  if (error) {
    throw new Error(`서명된 URL 생성 실패: ${error.message}`)
  }

  return data.signedUrl
}
