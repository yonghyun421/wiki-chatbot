// Worker의 파싱 로직을 Backend에서도 사용하기 위한 Re-export
import pdfParse from 'pdf-parse'
import { marked } from 'marked'

// 파싱 결과 인터페이스
export interface ParseResult {
  content: string   // 파싱된 텍스트 내용
  title: string     // 문서 제목
  metadata: {
    pageCount?: number
    wordCount: number
    fileType: string
  }
}

// 메인 파싱 함수
export async function parseDocument(
  fileBuffer: Buffer,
  fileType: string,
  fileName: string
): Promise<ParseResult> {
  switch (fileType) {
    case 'application/pdf':
    case 'pdf':
      return parsePDF(fileBuffer, fileName)
    case 'text/markdown':
    case 'md':
      return parseMarkdown(fileBuffer, fileName)
    case 'text/plain':
    case 'txt':
      return parseTXT(fileBuffer, fileName)
    default:
      throw new Error(`지원하지 않는 파일 형식: ${fileType}`)
  }
}

// PDF 파싱 (pdf-parse 사용)
async function parsePDF(buffer: Buffer, fileName: string): Promise<ParseResult> {
  const data = await pdfParse(buffer)
  return {
    content: data.text,
    title: fileName.replace('.pdf', ''),
    metadata: {
      pageCount: data.numpages,
      wordCount: data.text.split(/\s+/).length,
      fileType: 'pdf',
    },
  }
}

// Markdown 파싱 (HTML 태그 제거하여 순수 텍스트 추출)
async function parseMarkdown(buffer: Buffer, fileName: string): Promise<ParseResult> {
  const text = buffer.toString('utf-8')
  // marked로 HTML 변환 후 태그 제거
  const html = await marked(text)
  const plainText = html.replace(/<[^>]*>/g, '').trim()
  // 첫 번째 # 헤딩을 제목으로 사용
  const titleMatch = text.match(/^#\s+(.+)$/m)
  return {
    content: plainText,
    title: titleMatch ? titleMatch[1] : fileName.replace('.md', ''),
    metadata: {
      wordCount: plainText.split(/\s+/).length,
      fileType: 'md',
    },
  }
}

// TXT 파싱
async function parseTXT(buffer: Buffer, fileName: string): Promise<ParseResult> {
  const text = buffer.toString('utf-8')
  return {
    content: text,
    title: fileName.replace('.txt', ''),
    metadata: {
      wordCount: text.split(/\s+/).length,
      fileType: 'txt',
    },
  }
}
