-- 벡터 검색 인덱스 생성
-- IVFFlat 인덱스는 대규모 벡터 데이터셋에서 빠른 근사 최근접 이웃 검색을 위해 사용됩니다.
-- 이 인덱스는 document_chunks 테이블이 Drizzle 마이그레이션으로 생성된 후 적용되어야 합니다.

-- 코사인 유사도를 사용한 IVFFlat 인덱스 생성
-- lists = 100: 벡터를 100개의 클러스터로 나누어 검색 성능을 최적화
CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx
  ON document_chunks
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- 인덱스 생성 후 VACUUM ANALYZE를 실행하여 통계 정보를 업데이트하는 것이 좋습니다.
-- VACUUM ANALYZE document_chunks;
