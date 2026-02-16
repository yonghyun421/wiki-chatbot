'use client'

import { useCallback, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Upload, File, X, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface UploadDropzoneProps {
  onUpload: (files: File[]) => Promise<void>
  maxSize?: number // bytes
}

/**
 * 파일 업로드 Dropzone 컴포넌트
 * react-dropzone 사용
 * 드래그앤드롭 및 파일 선택
 * 지원 형식: .pdf, .md, .txt
 * 파일 크기 제한: 10MB (기본값)
 */
export function UploadDropzone({ onUpload, maxSize = 10 * 1024 * 1024 }: UploadDropzoneProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
    setError(null)

    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0]
      if (rejection.errors[0]?.code === 'file-too-large') {
        setError(`파일 크기는 ${maxSize / 1024 / 1024}MB를 초과할 수 없습니다`)
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        setError('지원하지 않는 파일 형식입니다 (PDF, MD, TXT만 가능)')
      }
      return
    }

    setSelectedFiles((prev) => [...prev, ...acceptedFiles])
  }, [maxSize])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/markdown': ['.md'],
      'text/plain': ['.txt'],
    },
    maxSize,
    multiple: true,
  })

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return

    try {
      setUploading(true)
      setUploadProgress(0)
      setError(null)

      // 시뮬레이션: 실제로는 각 파일마다 진행률 계산
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90))
      }, 200)

      await onUpload(selectedFiles)

      clearInterval(progressInterval)
      setUploadProgress(100)
      setSelectedFiles([])
    } catch (err) {
      setError(err instanceof Error ? err.message : '업로드 중 오류가 발생했습니다')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <Card>
        <CardContent className="pt-6">
          <div
            {...getRootProps()}
            className={cn(
              'cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-colors',
              isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-primary/50'
            )}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            {isDragActive ? (
              <p className="text-lg font-medium">파일을 여기에 놓으세요</p>
            ) : (
              <>
                <p className="mb-2 text-lg font-medium">
                  파일을 드래그하거나 클릭하여 선택하세요
                </p>
                <p className="text-sm text-muted-foreground">
                  PDF, Markdown, TXT 파일 지원 (최대 {maxSize / 1024 / 1024}MB)
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 에러 메시지 */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* 선택된 파일 목록 */}
      {selectedFiles.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h3 className="mb-3 font-semibold">선택된 파일 ({selectedFiles.length})</h3>
            <div className="space-y-2">
              {selectedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <File className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFile(index)}
                    disabled={uploading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            {/* 업로드 진행률 */}
            {uploading && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>업로드 중...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            )}

            {/* 업로드 버튼 */}
            <Button
              onClick={handleUpload}
              disabled={uploading || selectedFiles.length === 0}
              className="mt-4 w-full"
            >
              {uploading ? '업로드 중...' : '업로드'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
