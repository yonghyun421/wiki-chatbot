# API Routes Documentation

모든 API 엔드포인트는 NextAuth.js 세션 인증이 필요합니다.

## 인증 (Authentication)

### `POST /api/auth/signin`
NextAuth.js 자동 처리

### `POST /api/auth/signout`
NextAuth.js 자동 처리

## 채팅 (Chat)

### `GET /api/chat?teamId={teamId}`
**설명**: 대화 목록 조회

**Query Parameters**:
- `teamId` (required): 팀 ID

**Response**:
```json
{
  "conversations": [
    {
      "id": "uuid",
      "teamId": "uuid",
      "userId": "uuid",
      "title": "새 대화",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

### `POST /api/chat`
**설명**: 새 대화 생성

**Request Body**:
```json
{
  "teamId": "uuid",
  "title": "선택적 제목"
}
```

**Response**: (201 Created)
```json
{
  "id": "uuid",
  "teamId": "uuid",
  "userId": "uuid",
  "title": "새 대화",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

---

### `GET /api/chat/[id]`
**설명**: 대화 상세 + 메시지 조회

**Response**:
```json
{
  "conversation": {
    "id": "uuid",
    "teamId": "uuid",
    "userId": "uuid",
    "title": "대화 제목",
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  },
  "messages": [
    {
      "id": "uuid",
      "conversationId": "uuid",
      "role": "user",
      "content": "질문 내용",
      "sources": null,
      "createdAt": "2024-01-01T00:00:00Z"
    },
    {
      "id": "uuid",
      "conversationId": "uuid",
      "role": "assistant",
      "content": "답변 내용",
      "sources": [
        {
          "chunkId": "uuid",
          "documentId": "uuid",
          "title": "문서 제목",
          "score": 0.95,
          "content": "관련 컨텍스트"
        }
      ],
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

### `DELETE /api/chat/[id]`
**설명**: 대화 삭제

**Response**:
```json
{
  "success": true
}
```

---

### `POST /api/chat/[id]/messages`
**설명**: 질문 전송 → RAG 응답 스트리밍

**Request Body**:
```json
{
  "query": "질문 내용"
}
```

**Response**: (text/plain, streaming)
```
응답 내용이 스트리밍으로 전송됩니다...
```

---

### `GET /api/chat/[id]/messages`
**설명**: 대화의 메시지 목록 조회

**Response**:
```json
{
  "messages": [...]
}
```

## 문서 (Documents)

### `GET /api/documents?teamId={teamId}&page={page}&limit={limit}&status={status}`
**설명**: 문서 목록 조회

**Query Parameters**:
- `teamId` (required): 팀 ID
- `page` (optional): 페이지 번호 (default: 1)
- `limit` (optional): 페이지 크기 (default: 20)
- `status` (optional): pending | processing | ready | error

**Response**:
```json
{
  "documents": [
    {
      "id": "uuid",
      "teamId": "uuid",
      "uploadedBy": "uuid",
      "title": "문서 제목",
      "filePath": "team-id/file.pdf",
      "fileType": "application/pdf",
      "fileSize": 1024000,
      "status": "ready",
      "chunkCount": 42,
      "errorMessage": null,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 100
}
```

---

### `POST /api/documents`
**설명**: 문서 메타데이터 생성

**Request Body**:
```json
{
  "teamId": "uuid",
  "title": "문서 제목",
  "filePath": "team-id/file.pdf",
  "fileType": "application/pdf",
  "fileSize": 1024000
}
```

**Response**: (201 Created)
```json
{
  "id": "uuid",
  "teamId": "uuid",
  "uploadedBy": "uuid",
  "title": "문서 제목",
  "filePath": "team-id/file.pdf",
  "fileType": "application/pdf",
  "fileSize": 1024000,
  "status": "pending",
  "chunkCount": 0,
  "errorMessage": null,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

---

### `GET /api/documents/[id]`
**설명**: 문서 상세 조회

**Response**: (문서 객체)

---

### `DELETE /api/documents/[id]`
**설명**: 문서 삭제 (Supabase Storage 파일 + DB 메타데이터)

**Response**:
```json
{
  "success": true
}
```

---

### `POST /api/documents/upload`
**설명**: 파일 업로드 → 문서 생성 → Worker 큐 추가

**Request Body**: (multipart/form-data)
- `file` (required): 파일 (PDF, TXT, MD, DOCX, DOC)
- `teamId` (required): 팀 ID
- `title` (optional): 문서 제목 (기본값: 파일명)

**제약사항**:
- 최대 파일 크기: 50MB
- 허용 타입: PDF, TXT, MD, DOCX, DOC

**Response**: (201 Created)
```json
{
  "id": "uuid",
  "teamId": "uuid",
  "uploadedBy": "uuid",
  "title": "문서 제목",
  "filePath": "team-id/1234567890-abc.pdf",
  "fileType": "application/pdf",
  "fileSize": 1024000,
  "status": "pending",
  "chunkCount": 0,
  "errorMessage": null,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## 팀 (Teams)

### `GET /api/teams`
**설명**: 사용자가 속한 팀 목록 조회

**Response**:
```json
{
  "teams": [
    {
      "id": "uuid",
      "name": "팀 이름",
      "slug": "team-slug",
      "description": "팀 설명",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "role": "owner",
      "joinedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

### `POST /api/teams`
**설명**: 새 팀 생성

**Request Body**:
```json
{
  "name": "팀 이름",
  "slug": "team-slug",
  "description": "팀 설명 (선택)"
}
```

**Response**: (201 Created)
```json
{
  "id": "uuid",
  "name": "팀 이름",
  "slug": "team-slug",
  "description": "팀 설명",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

---

### `GET /api/teams/[id]`
**설명**: 팀 상세 조회

**Response**:
```json
{
  "id": "uuid",
  "name": "팀 이름",
  "slug": "team-slug",
  "description": "팀 설명",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "userRole": "owner"
}
```

---

### `PUT /api/teams/[id]`
**설명**: 팀 정보 수정 (관리자만)

**Request Body**:
```json
{
  "name": "새 팀 이름",
  "description": "새 설명"
}
```

**Response**: (수정된 팀 객체)

---

### `DELETE /api/teams/[id]`
**설명**: 팀 삭제 (소유자만)

**Response**:
```json
{
  "success": true
}
```

---

### `GET /api/teams/[id]/members`
**설명**: 팀 멤버 목록 조회

**Response**:
```json
{
  "members": [
    {
      "id": "uuid",
      "userId": "uuid",
      "email": "user@example.com",
      "name": "사용자 이름",
      "image": "https://...",
      "role": "owner",
      "joinedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

### `POST /api/teams/[id]/members`
**설명**: 팀 멤버 초대 (관리자만)

**Request Body**:
```json
{
  "email": "newuser@example.com",
  "role": "member"
}
```

**Response**: (201 Created)
```json
{
  "id": "uuid",
  "userId": "uuid",
  "email": "newuser@example.com",
  "name": "사용자 이름",
  "image": "https://...",
  "role": "member",
  "joinedAt": "2024-01-01T00:00:00Z"
}
```

---

### `DELETE /api/teams/[id]/members`
**설명**: 팀 멤버 제거 (관리자만, owner는 제거 불가)

**Request Body**:
```json
{
  "userId": "uuid"
}
```

**Response**:
```json
{
  "success": true
}
```

## 에러 응답

모든 에러는 다음 형식으로 반환됩니다:

```json
{
  "error": "에러 메시지"
}
```

### HTTP 상태 코드
- `400`: 잘못된 요청
- `401`: 인증 필요
- `403`: 권한 없음
- `404`: 리소스 없음
- `409`: 충돌 (중복 등)
- `500`: 서버 오류

## 권한 관리

### 팀 역할
- **owner**: 팀 소유자 (팀 삭제 가능)
- **admin**: 관리자 (멤버 관리, 문서 삭제 가능)
- **member**: 일반 멤버 (문서 업로드, 채팅 가능)

### 권한 체크
1. 모든 API는 NextAuth 세션 확인
2. 팀 관련 작업은 팀 멤버십 확인
3. 관리 작업은 admin/owner 권한 확인
4. 본인의 리소스만 접근 가능 (대화 등)
