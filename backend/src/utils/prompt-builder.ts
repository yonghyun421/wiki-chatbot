interface ContextItem {
  content: string
  title: string
  score: number
}

interface HistoryMessage {
  role: string
  content: string
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/**
 * RAG 프롬프트 빌더: 컨텍스트와 히스토리를 결합하여 프롬프트 생성
 */
export function buildRAGPrompt(params: {
  query: string
  context: ContextItem[]
  history?: HistoryMessage[]
}): ChatMessage[] {
  const { query, context, history = [] } = params

  // 시스템 프롬프트
  const systemPrompt = `당신은 팀 위키 문서를 기반으로 질문에 답변하는 AI 어시스턴트입니다.

다음 규칙을 반드시 따르세요:
1. 제공된 컨텍스트에만 기반하여 답변하세요.
2. 컨텍스트에 없는 정보는 추측하지 마세요.
3. 답변에 관련 문서 제목을 [출처: 문서제목] 형식으로 포함하세요.
4. 정보를 찾을 수 없는 경우 "관련 정보를 찾을 수 없습니다"라고 답변하세요.
5. 답변은 명확하고 구조화된 형식으로 작성하세요.
6. 필요한 경우 마크다운 형식을 사용하여 가독성을 높이세요.`

  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: systemPrompt,
    },
  ]

  // 대화 히스토리 추가 (최근 5개만)
  const recentHistory = history.slice(-5)
  for (const msg of recentHistory) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })
    }
  }

  // 컨텍스트와 쿼리 결합
  let userPrompt = ''

  if (context.length > 0) {
    userPrompt += '다음은 관련 문서들의 내용입니다:\n\n'

    context.forEach((item, index) => {
      userPrompt += `--- 문서 ${index + 1}: ${item.title} (관련도: ${Math.round(item.score * 100)}%) ---\n`
      userPrompt += `${item.content}\n\n`
    })

    userPrompt += '---\n\n'
  }

  userPrompt += `질문: ${query}`

  messages.push({
    role: 'user',
    content: userPrompt,
  })

  return messages
}

/**
 * 컨텍스트 포맷팅: 검색 결과를 프롬프트용 컨텍스트로 변환
 */
export function formatContext(
  searchResults: Array<{
    content: string
    similarity: number
    documentTitle?: string
  }>
): ContextItem[] {
  return searchResults.map((result) => ({
    content: result.content,
    title: result.documentTitle ?? '제목 없음',
    score: result.similarity,
  }))
}

/**
 * 히스토리 포맷팅: 메시지 배열을 히스토리 형식으로 변환
 */
export function formatHistory(
  messages: Array<{
    role: 'user' | 'assistant'
    content: string
  }>
): HistoryMessage[] {
  return messages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }))
}
