# Wiki Chatbot

팀 위키 문서를 기반으로 질문에 답변하는 RAG(Retrieval-Augmented Generation) 챗봇 시스템

## 프로젝트 개요

### 주요 기능
- **문서 업로드 및 처리**: PDF, Markdown, TXT 파일 업로드 및 자동 청킹
- **벡터 검색**: OpenAI 임베딩을 사용한 의미 기반 문서 검색
- **실시간 챗봇**: RAG 기반 질문-답변 시스템
- **팀 관리**: 다중 팀 지원 및 권한 관리
- **비동기 처리**: BullMQ를 사용한 백그라운드 작업 처리

### 기술 스택

#### Frontend
- **프레임워크**: Next.js 15 (App Router)
- **언어**: TypeScript
- **UI**:
  - Tailwind CSS
  - shadcn/ui
  - Radix UI
- **상태 관리**: Zustand
- **폼 처리**: React Hook Form + Zod
- **데이터 패칭**: TanStack Query (React Query)
- **인증**: NextAuth.js

#### Backend
- **데이터베이스**: PostgreSQL (Supabase)
- **ORM**: Drizzle ORM
- **벡터 검색**: pgvector
- **AI**: OpenAI API (GPT-4, text-embedding-3-small)

#### Worker
- **큐**: BullMQ (Redis)
- **작업**: 문서 처리, 임베딩 생성

#### Infrastructure
- **모노레포**: Turborepo + pnpm workspaces
- **컨테이너**: Docker Compose (Redis)
- **로컬 개발**: Supabase CLI

## 디렉토리 구조

```
wiki-chatbot/
├── frontend/          # Next.js 애플리케이션
│   ├── src/
│   │   ├── app/       # App Router 페이지
│   │   ├── components/ # React 컴포넌트
│   │   ├── hooks/     # 커스텀 훅
│   │   ├── lib/       # 유틸리티 함수
│   │   ├── stores/    # Zustand 스토어
│   │   └── types/     # TypeScript 타입
│   └── package.json
├── backend/           # 데이터베이스 스키마 및 서비스
│   ├── src/
│   │   ├── db/        # Drizzle ORM 스키마
│   │   │   ├── schema.ts      # 테이블 정의
│   │   │   ├── index.ts       # DB 연결
│   │   │   └── migrations/    # 마이그레이션 파일
│   │   ├── services/  # 비즈니스 로직
│   │   └── utils/     # 유틸리티
│   ├── drizzle.config.ts
│   └── package.json
├── worker/            # BullMQ 워커
│   ├── src/
│   │   ├── processors/ # 작업 프로세서
│   │   └── queues/    # 큐 정의
│   └── package.json
├── infra/             # 인프라 설정
│   ├── docker-compose.yml     # Redis 컨테이너
│   ├── env.example           # 환경 변수 템플릿
│   └── supabase/
│       ├── config.toml       # Supabase 설정
│       └── migrations/       # SQL 마이그레이션
├── turbo.json         # Turborepo 설정
├── pnpm-workspace.yaml
└── package.json
```

## 데이터베이스 스키마

### 주요 테이블
- **users**: 사용자 정보
- **teams**: 팀 정보
- **team_members**: 팀 멤버십 및 권한
- **documents**: 업로드된 문서 메타데이터
- **document_chunks**: 문서 청크 및 벡터 임베딩 (pgvector)
- **conversations**: 대화 세션
- **messages**: 채팅 메시지 및 출처

## 개발 환경 설정

### 사전 요구사항
- Node.js 20+
- pnpm 9+
- Docker Desktop
- Supabase CLI

### 초기 설정

1. **의존성 설치**
```bash
pnpm install
```

2. **환경 변수 설정**
```bash
# 루트 디렉토리에 .env 파일 생성
cp infra/env.example .env
# .env 파일을 편집하여 실제 값 입력
```

3. **Supabase 로컬 시작**
```bash
supabase start
# 출력된 URL과 API 키를 .env에 복사
```

4. **Redis 시작**
```bash
cd infra
docker-compose up -d
```

5. **데이터베이스 마이그레이션**
```bash
# pgvector 확장 활성화
supabase db reset

# Drizzle 마이그레이션 생성 및 적용
cd backend
pnpm db:generate
pnpm db:migrate
```

6. **개발 서버 시작**
```bash
# 루트 디렉토리에서
pnpm dev
```

### 자주 사용하는 명령어

```bash
# 모든 패키지 개발 서버 시작
pnpm dev

# 전체 빌드
pnpm build

# 타입 체크
pnpm type-check

# 린트
pnpm lint

# 데이터베이스 마이그레이션 생성
cd backend
pnpm db:generate

# 데이터베이스 마이그레이션 적용
pnpm db:migrate

# Drizzle Studio (DB GUI)
pnpm db:studio

# Supabase 상태 확인
supabase status

# Redis 재시작
cd infra
docker-compose restart redis
```

## 코딩 컨벤션

### 언어
- **코드 주석**: 한국어
- **커밋 메시지**: 한국어
- **문서**: 한국어
- **변수/함수명**: 영어 (표준 네이밍 규칙 준수)

### 코드 스타일
- **들여쓰기**: 2칸
- **네이밍**:
  - 변수/함수: camelCase
  - 컴포넌트: PascalCase
  - 상수: UPPER_SNAKE_CASE
- **타입**: `any` 사용 금지
- **Immutability**: 항상 새 객체 생성, 절대 직접 수정 금지

### 파일 구조
- **작은 파일 선호**: 200-400줄 권장, 최대 800줄
- **높은 응집도, 낮은 결합도**
- **기능/도메인별 구조**: 타입별 구조 지양

### React 컴포넌트
- **컴포넌트 분리**: 재사용 가능한 작은 컴포넌트
- **반응형 필수**: 모든 화면 크기 지원
- **접근성**: 시맨틱 HTML 및 ARIA 속성 사용

### 에러 처리
- **항상 포괄적으로 처리**
- **사용자 친화적인 메시지**
- **콘솔 로그 금지**: 프로덕션 코드에 `console.log` 사용 금지

### 입력 검증
- **모든 사용자 입력 검증**: Zod 스키마 사용
- **서버 측 검증 필수**: 클라이언트 검증만으로 충분하지 않음

## 워크플로우

### 기능 개발
1. **계획 수립**: 구현 계획 작성
2. **TDD 접근**: 테스트 작성 → 구현 → 리팩토링
3. **코드 리뷰**: 품질 검증
4. **커밋**: 상세한 커밋 메시지 작성

### 커밋 메시지 형식
```
<type>: <description>

<optional body>
```

**타입**: feat, fix, refactor, docs, test, chore, perf, ci

### Pull Request
1. 전체 커밋 히스토리 분석
2. 포괄적인 PR 요약 작성
3. 테스트 계획 포함

## 테스트

### 최소 커버리지: 80%

### 테스트 유형
- **Unit Tests**: 개별 함수, 유틸리티, 컴포넌트
- **Integration Tests**: API 엔드포인트, DB 작업
- **E2E Tests**: 주요 사용자 플로우 (Playwright)

## 성능 최적화

### 이미지 최적화
- Next.js Image 컴포넌트 사용
- WebP 포맷 사용

### 코드 분할
- 동적 import 활용
- React.lazy 사용

### 캐싱
- React Query 캐싱 전략
- Redis 캐싱 (필요 시)

## 보안

### 필수 체크리스트
- [ ] 하드코딩된 시크릿 없음
- [ ] 모든 사용자 입력 검증
- [ ] SQL 인젝션 방지 (파라미터화된 쿼리)
- [ ] XSS 방지 (HTML 새니타이즈)
- [ ] CSRF 보호 활성화
- [ ] 인증/인가 검증
- [ ] 레이트 리미팅
- [ ] 민감한 데이터 노출 방지

### 시크릿 관리
- **환경 변수 사용**: 절대 하드코딩 금지
- **.env 파일**: .gitignore에 추가

## 참고 자료

- [Next.js 문서](https://nextjs.org/docs)
- [Drizzle ORM 문서](https://orm.drizzle.team)
- [pgvector 문서](https://github.com/pgvector/pgvector)
- [BullMQ 문서](https://docs.bullmq.io)
- [shadcn/ui 문서](https://ui.shadcn.com)
- [TanStack Query 문서](https://tanstack.com/query)
