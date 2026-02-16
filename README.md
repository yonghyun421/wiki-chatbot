# Wiki Chatbot

팀 위키 문서를 기반으로 질문에 답변하는 **RAG(Retrieval-Augmented Generation)** 챗봇

## 주요 기능

- **RAG 기반 Q&A** - 업로드된 문서에서 관련 정보를 검색하여 정확한 답변 생성
- **문서 관리** - PDF, Markdown, TXT 파일 업로드 및 자동 인덱싱
- **실시간 스트리밍** - GPT-4o 기반 스트리밍 응답 + 출처 표시
- **팀 협업** - 다중 팀 지원, 역할 기반 권한 관리
- **비동기 처리** - BullMQ로 문서 파싱/청킹/임베딩 백그라운드 처리

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | Next.js 15, React 19, Tailwind CSS, shadcn/ui |
| 상태 관리 | Zustand, TanStack Query |
| Backend | Next.js API Routes, Drizzle ORM |
| DB | Supabase (PostgreSQL + pgvector) |
| Auth | NextAuth.js v5 (Google OAuth + Credentials) |
| LLM | OpenAI GPT-4o + text-embedding-3-small |
| Worker | BullMQ + Redis |
| 모노레포 | Turborepo + pnpm workspaces |

## 아키텍처

```
┌─────────────────────────────────────────────────┐
│              Frontend (Next.js 15)               │
│   채팅 UI │ 문서관리 │ 대시보드 │ 설정          │
├──────────────────────┬──────────────────────────┤
│    API Routes        │     Services Layer        │
│  Auth │ Chat │ Docs  │  Search │ Embed │ Perms   │
├──────────────────────┴──────────────────────────┤
│  Worker (BullMQ)        │  Supabase              │
│  Parse → Chunk → Embed  │  PostgreSQL + pgvector  │
│                         │  Storage                │
└─────────────────────────┴────────────────────────┘
```

## 프로젝트 구조

```
wiki-chatbot/
├── frontend/           # Next.js 애플리케이션
│   └── src/
│       ├── app/        # App Router (페이지 + API Routes)
│       ├── components/ # React 컴포넌트
│       ├── hooks/      # TanStack Query 훅
│       ├── stores/     # Zustand 스토어
│       ├── lib/        # Auth, Supabase, 유틸리티
│       └── types/      # TypeScript 타입 정의
├── backend/            # DB 스키마 + 서비스 레이어
│   └── src/
│       ├── db/         # Drizzle ORM 스키마 + 마이그레이션
│       ├── services/   # 문서, 채팅, 검색, 임베딩, 권한
│       └── utils/      # 프롬프트 빌더, 청커, 파서
├── worker/             # BullMQ 문서 처리 워커
│   └── src/
│       ├── processors/ # 파서, 청커, 임베딩 프로세서
│       └── queues/     # 큐 정의
└── infra/              # Docker, Supabase 설정
    ├── docker-compose.yml
    └── supabase/
```

## 시작하기

### 사전 요구사항

- Node.js 20+
- pnpm 9+
- Docker Desktop

### 설치

```bash
# 의존성 설치
pnpm install

# 환경변수 설정
cp infra/env.example .env
# .env 파일에 실제 값 입력
```

### 환경변수

```env
# Supabase
DATABASE_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Auth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# OpenAI
OPENAI_API_KEY=sk-your-key

# Redis
REDIS_URL=redis://localhost:6379
```

### 실행

```bash
# Redis 시작
pnpm docker:up

# DB 마이그레이션
pnpm db:generate
pnpm db:migrate

# 개발 서버 시작
pnpm dev
```

## RAG 파이프라인

### 문서 인덱싱

```
파일 업로드 → Supabase Storage 저장
  → BullMQ 큐 추가
  → 파싱 (PDF/MD/TXT)
  → 청킹 (512 토큰, 50 토큰 오버랩)
  → 임베딩 (text-embedding-3-small)
  → pgvector 저장
```

### 질의응답

```
질문 입력
  → 질문 임베딩 생성
  → pgvector 코사인 유사도 검색 (top-10)
  → LLM Rerank (top-5)
  → RAG 프롬프트 구성
  → GPT-4o 스트리밍 응답
  → 출처 정보 첨부
```

### Hallucination 완화

- 시스템 프롬프트: 컨텍스트 기반 답변만 허용
- 유사도 임계값 0.7 미만 시 경고 표시
- 답변에 `[출처: 문서제목]` 형식으로 출처 명시

## DB 스키마

| 테이블 | 설명 |
|--------|------|
| `users` | 사용자 정보 (NextAuth 연동) |
| `teams` | 팀 정보 |
| `team_members` | 팀 멤버십 + 역할 (owner/admin/member) |
| `documents` | 업로드 문서 메타데이터 + 처리 상태 |
| `document_chunks` | 문서 청크 + 벡터 임베딩 (pgvector 1536차원) |
| `conversations` | 대화 세션 |
| `messages` | 채팅 메시지 + 출처 정보 |

## 주요 명령어

```bash
pnpm dev          # 개발 서버
pnpm build        # 프로덕션 빌드
pnpm lint         # 린트
pnpm db:generate  # DB 마이그레이션 생성
pnpm db:migrate   # DB 마이그레이션 적용
pnpm docker:up    # Redis 시작
pnpm docker:down  # Redis 중지
```

## 라이선스

MIT
