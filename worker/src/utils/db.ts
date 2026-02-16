import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { config } from '../config.js'
import * as schema from '@wiki-chatbot/backend/db/schema'

// PostgreSQL 연결
const sql = postgres(config.database.url)

// Drizzle ORM 인스턴스
export const db = drizzle(sql, { schema })

// 연결 종료
export async function closeDb() {
  await sql.end()
}
