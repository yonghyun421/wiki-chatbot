import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// 환경 변수에서 DATABASE_URL 읽기
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('DATABASE_URL 환경 변수가 설정되지 않았습니다.')
}

// PostgreSQL 연결 클라이언트 생성
const client = postgres(databaseUrl)

// Drizzle ORM 인스턴스 생성
export const db = drizzle(client, { schema })

// 타입 내보내기
export { schema }
export type Database = typeof db
