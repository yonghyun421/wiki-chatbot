// Worker의 청킹 로직을 Backend에서도 사용하기 위한 Re-export

export interface Chunk {
  content: string
  chunkIndex: number
  tokenCount: number
  metadata: {
    heading?: string
    startChar: number
    endChar: number
  }
}

// 간단한 토큰 카운터 (tiktoken 대신 근사치 사용)
// 영어 ~4자/토큰, 한국어 ~1.5자/토큰
function estimateTokenCount(text: string): number {
  const koreanChars = (text.match(/[\uAC00-\uD7AF]/g) || []).length
  const otherChars = text.length - koreanChars
  return Math.ceil(koreanChars / 1.5 + otherChars / 4)
}

// 재귀적 분할 함수
function recursiveSplit(
  text: string,
  separators: readonly string[],
  maxTokens: number
): string[] {
  if (estimateTokenCount(text) <= maxTokens) return [text]

  // 첫 번째 구분자로 분할 시도
  for (let sepIndex = 0; sepIndex < separators.length; sepIndex++) {
    const sep = separators[sepIndex]
    const parts = text.split(sep).filter(p => p.trim())
    if (parts.length <= 1) continue

    const result: string[] = []
    let current = ''

    for (const part of parts) {
      const combined = current ? current + sep + part : part
      if (estimateTokenCount(combined) <= maxTokens) {
        current = combined
      } else {
        if (current) result.push(current)
        // 단일 파트가 maxTokens 초과하면 더 세분화
        if (estimateTokenCount(part) > maxTokens) {
          const subParts = recursiveSplit(
            part,
            separators.slice(sepIndex + 1),
            maxTokens
          )
          result.push(...subParts)
          current = ''
        } else {
          current = part
        }
      }
    }
    if (current) result.push(current)

    return result
  }

  // 모든 구분자 소진 시 강제 분할
  return forceSplit(text, maxTokens)
}

// 강제 분할 (문자 단위)
function forceSplit(text: string, maxTokens: number): string[] {
  const chunks: string[] = []
  const charsPerToken = 4
  const chunkSize = maxTokens * charsPerToken
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize))
  }
  return chunks
}

// 오버랩 텍스트 추출
function getOverlapText(text: string, overlapTokens: number): string {
  const words = text.split(/\s+/)
  const overlapWords = words.slice(-overlapTokens * 2)  // 근사치
  return overlapWords.join(' ') + ' '
}

// 가장 가까운 heading 찾기
function findNearestHeading(content: string, position: number): string | undefined {
  const headingRegex = /^#{1,6}\s+(.+)$/gm
  let lastHeading: string | undefined
  let match
  while ((match = headingRegex.exec(content)) !== null) {
    if (match.index > position) break
    lastHeading = match[1]
  }
  return lastHeading
}

// 메인 청킹 함수
export function chunkText(
  content: string,
  title: string,
  options: {
    maxTokens?: number
    overlapTokens?: number
    separators?: readonly string[]
  } = {}
): Chunk[] {
  const maxTokens = options.maxTokens || 512
  const overlapTokens = options.overlapTokens || 50
  const separators = options.separators || ['\n\n', '\n', '. ', ' ', '']

  const chunks: Chunk[] = []

  // 재귀적으로 텍스트를 분할
  const rawChunks = recursiveSplit(content, separators, maxTokens)

  // 오버랩 적용
  let chunkIndex = 0
  for (let i = 0; i < rawChunks.length; i++) {
    let chunkContent = rawChunks[i].trim()
    if (!chunkContent) continue

    // 이전 청크의 끝부분을 오버랩으로 추가
    if (i > 0 && overlapTokens > 0) {
      const prevChunk = rawChunks[i - 1]
      const overlapText = getOverlapText(prevChunk, overlapTokens)
      chunkContent = overlapText + chunkContent
    }

    const tokenCount = estimateTokenCount(chunkContent)
    const startChar = content.indexOf(rawChunks[i].trim())

    // 현재 위치 기준으로 가장 가까운 heading 찾기
    const heading = findNearestHeading(content, startChar)

    chunks.push({
      content: chunkContent,
      chunkIndex,
      tokenCount,
      metadata: {
        heading,
        startChar,
        endChar: startChar + rawChunks[i].trim().length,
      },
    })
    chunkIndex++
  }

  return chunks
}
