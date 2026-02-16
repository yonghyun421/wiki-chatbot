import { db } from '../db'
import { conversations, messages } from '../db/schema'
import type { Conversation, Message, NewConversation, NewMessage } from '../db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { embeddingService } from './embedding-service'
import { searchService } from './search-service'
import { buildRAGPrompt, formatContext, formatHistory } from '../utils/prompt-builder'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

interface Source {
  chunkId: string
  documentId: string
  title: string
  score: number
  content: string
}

/**
 * 채팅 서비스: 대화 관리 및 RAG 기반 응답 생성
 */
export const chatService = {
  /**
   * 대화 목록 조회
   */
  async listConversations(userId: string, teamId: string): Promise<Conversation[]> {
    const result = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.userId, userId), eq(conversations.teamId, teamId)))
      .orderBy(desc(conversations.updatedAt))

    return result
  },

  /**
   * 대화 생성
   */
  async createConversation(
    userId: string,
    teamId: string,
    title?: string
  ): Promise<Conversation> {
    const newConversation: NewConversation = {
      userId,
      teamId,
      title: title ?? '새 대화',
    }

    const result = await db.insert(conversations).values(newConversation).returning()

    return result[0]
  },

  /**
   * 대화 상세 + 메시지 조회
   */
  async getConversation(
    id: string
  ): Promise<{ conversation: Conversation; messages: Message[] } | null> {
    // 대화 조회
    const conversationResult = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1)

    if (conversationResult.length === 0) {
      return null
    }

    // 메시지 조회
    const messageList = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt)

    return {
      conversation: conversationResult[0],
      messages: messageList,
    }
  },

  /**
   * 메시지 저장
   */
  async saveMessage(data: {
    conversationId: string
    role: 'user' | 'assistant'
    content: string
    sources?: Source[]
  }): Promise<Message> {
    const newMessage: NewMessage = {
      conversationId: data.conversationId,
      role: data.role,
      content: data.content,
      sources: data.sources ?? null,
    }

    const result = await db.insert(messages).values(newMessage).returning()

    // 대화의 updatedAt 갱신
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, data.conversationId))

    return result[0]
  },

  /**
   * 대화 제목 자동 생성
   */
  async generateTitle(conversationId: string, firstMessage: string): Promise<string> {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              '사용자의 첫 메시지를 바탕으로 대화의 제목을 한국어로 생성하세요. 제목은 20자 이내로 간결하게 작성하세요.',
          },
          {
            role: 'user',
            content: `다음 메시지의 제목을 생성하세요: ${firstMessage}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 50,
      })

      const title = response.choices[0].message.content?.trim() ?? '새 대화'

      // 대화 제목 업데이트
      await db
        .update(conversations)
        .set({ title })
        .where(eq(conversations.id, conversationId))

      return title
    } catch (error) {
      console.error('제목 생성 중 오류 발생:', error)
      return '새 대화'
    }
  },

  /**
   * RAG 기반 응답 생성 (스트리밍)
   */
  async generateAnswer(params: {
    conversationId: string
    query: string
    teamId: string
    history?: Array<{ role: string; content: string }>
  }): Promise<ReadableStream> {
    const { conversationId, query, teamId, history = [] } = params

    // 1. 질문 임베딩 생성
    const queryEmbedding = await embeddingService.createEmbedding(query)

    // 2. 하이브리드 검색 (벡터 검색 + Rerank)
    const searchResults = await searchService.hybridSearch({
      query,
      embedding: queryEmbedding,
      teamId,
      topK: 10,
      threshold: 0.7,
    })

    // 3. 컨텍스트 포맷팅
    const context = formatContext(searchResults)

    // 4. 프롬프트 구성
    const promptMessages = buildRAGPrompt({
      query,
      context,
      history: formatHistory(
        history.map((msg) => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
        }))
      ),
    })

    // 5. GPT-4o 스트리밍 응답
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: promptMessages,
      temperature: 0.7,
      stream: true,
    })

    // Source 정보 추출 (나중에 메시지 저장 시 사용)
    const sources: Source[] = searchResults.map((result) => ({
      chunkId: result.id,
      documentId: result.documentId,
      title: result.documentTitle ?? '제목 없음',
      score: result.similarity,
      content: result.content,
    }))

    // 스트리밍 응답을 ReadableStream으로 변환
    let fullResponse = ''

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content
            if (content) {
              fullResponse += content
              controller.enqueue(new TextEncoder().encode(content))
            }
          }

          // 스트리밍 완료 후 메시지 저장
          await chatService.saveMessage({
            conversationId,
            role: 'assistant',
            content: fullResponse,
            sources,
          })

          controller.close()
        } catch (error) {
          console.error('스트리밍 중 오류 발생:', error)
          controller.error(error)
        }
      },
    })

    return readableStream
  },

  /**
   * 대화 삭제
   */
  async deleteConversation(id: string): Promise<void> {
    await db.delete(conversations).where(eq(conversations.id, id))
  },
}
