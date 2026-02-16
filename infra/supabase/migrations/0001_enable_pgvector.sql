-- pgvector 확장 활성화
-- 이 확장은 PostgreSQL에서 벡터 데이터 타입과 벡터 유사도 검색 기능을 제공합니다.
-- OpenAI 임베딩 벡터(1536차원)를 저장하고 검색하는 데 사용됩니다.

CREATE EXTENSION IF NOT EXISTS vector;

-- 벡터 확장이 성공적으로 활성화되었는지 확인
-- SELECT * FROM pg_extension WHERE extname = 'vector';
