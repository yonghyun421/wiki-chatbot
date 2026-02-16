export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'error'

export interface Document {
  id: string
  teamId: string
  uploadedBy: string
  title: string
  filePath: string
  fileType: string
  fileSize: number
  status: DocumentStatus
  chunkCount: number
  errorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface DocumentUploadRequest {
  file: File
  teamId: string
}

export interface DocumentListResponse {
  documents: Document[]
  total: number
  page: number
  limit: number
}
