# Wiki Chatbot - Backend

백엔드 서비스 및 API 구현

## 디렉토리 구조

```
backend/
├── src/
│   ├── db/
│   │   ├── schema.ts          # Drizzle ORM 스키마 정의
│   │   └── index.ts           # DB 연결
│   ├── services/
│   │   ├── document-service.ts     # 문서 CRUD
│   │   ├── embedding-service.ts    # OpenAI 임베딩
│   │   ├── search-service.ts       # 벡터 검색 + Rerank
│   │   ├── chat-service.ts         # 채팅 + RAG
│   │   └── permission-service.ts   # 권한 관리
│   ├── utils/
│   │   └── prompt-builder.ts       # RAG 프롬프트 구성
│   └── worker/
│       └── queues.ts               # BullMQ 큐 설정
```

## 주요 기능

### 1. 문서 서비스 (`document-service.ts`)
- 문서 목록 조회 (팀 기반, 페이지네이션)
- 문서 상세 조회
- 문서 생성 (메타데이터)
- 문서 상태 업데이트
- 문서 삭제

### 2. 임베딩 서비스 (`embedding-service.ts`)
- OpenAI `text-embedding-3-small` 모델 사용 (1536차원)
- 단일 텍스트 임베딩 생성
- 배치 임베딩 생성 (최대 100개씩)
- 대용량 배치 자동 분할 처리

### 3. 검색 서비스 (`search-service.ts`)
- **벡터 유사도 검색**: pgvector cosine similarity
- **Rerank**: GPT-4o-mini를 사용한 LLM 기반 재정렬
- **하이브리드 검색**: 벡터 검색 + Rerank 결합

### 4. 채팅 서비스 (`chat-service.ts`)
- 대화 목록 조회
- 대화 생성
- 대화 상세 + 메시지 조회
- 메시지 저장
- **RAG 기반 응답 생성** (스트리밍)
  1. 질문 임베딩 생성
  2. 하이브리드 검색 (top-k=10, rerank top-5)
  3. 프롬프트 구성
  4. GPT-4o 스트리밍 응답
- 대화 제목 자동 생성

### 5. 권한 서비스 (`permission-service.ts`)
- 팀 멤버 여부 확인
- 팀 내 역할 확인 (owner/admin/member)
- 문서 접근 권한 확인
- 관리자 권한 확인
- 사용자가 속한 팀 목록 조회
- 팀의 모든 멤버 조회

### 6. Worker 큐 (`queues.ts`)
- BullMQ를 사용한 비동기 작업 처리
- 문서 처리 큐 (파싱, 청크 분할, 임베딩)
- 재시도 로직 (exponential backoff)
- 큐 상태 조회 및 관리

## 환경 변수

```env
DATABASE_URL=postgresql://...
OPENAI_API_KEY=sk-proj-...
REDIS_URL=redis://localhost:6379
```

## 데이터베이스 스키마

### 주요 테이블
- `users`: 사용자
- `teams`: 팀
- `team_members`: 팀 멤버십
- `documents`: 문서 메타데이터
- `document_chunks`: 문서 청크 + 임베딩 벡터 (pgvector)
- `conversations`: 대화
- `messages`: 메시지

### pgvector 설정
- 벡터 차원: 1536
- 유사도 측정: Cosine similarity (`<=>` 연산자)
- 인덱스: HNSW 권장

## 사용 예시

### 문서 생성 및 처리
```typescript
// 1. 문서 메타데이터 생성
const document = await documentService.create({
  teamId: 'team-id',
  uploadedBy: 'user-id',
  title: '회의록.pdf',
  filePath: 'team-id/1234567890-abc.pdf',
  fileType: 'application/pdf',
  fileSize: 1024000,
})

// 2. Worker 큐에 추가
await documentQueue.add('process-document', {
  documentId: document.id,
  filePath: document.filePath,
  fileType: document.fileType,
})
```

### RAG 기반 질의응답
```typescript
// 스트리밍 응답 생성
const stream = await chatService.generateAnswer({
  conversationId: 'conversation-id',
  query: '우리 팀의 코딩 컨벤션은?',
  teamId: 'team-id',
  history: previousMessages,
})

// 스트림을 클라이언트로 전송
return new Response(stream, {
  headers: { 'Content-Type': 'text/plain; charset=utf-8' },
})
```

## 주의사항

1. **Immutability**: 모든 서비스는 불변성 원칙을 따릅니다.
2. **타입 안정성**: `any` 타입 사용 금지
3. **에러 처리**: 모든 함수는 적절한 에러 처리 포함
4. **트랜잭션**: 필요한 경우 Drizzle의 트랜잭션 사용
5. **권한 확인**: 모든 작업은 권한 서비스를 통해 검증

## 개발 가이드

### 새로운 서비스 추가
1. `src/services/` 디렉토리에 파일 생성
2. DB 작업은 Drizzle ORM 사용
3. 타입은 `schema.ts`에서 import
4. 에러는 명확한 메시지와 함께 throw

### API Route 추가
1. `frontend/src/app/api/` 디렉토리에 route.ts 생성
2. NextAuth 세션 확인
3. Zod로 요청 바디 검증
4. 권한 서비스로 접근 제어
5. try-catch로 에러 처리
6. NextResponse.json() 사용
