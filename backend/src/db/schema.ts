import { pgTable, text, timestamp, varchar, integer, jsonb, pgEnum, index, uuid } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { customType } from 'drizzle-orm/pg-core'

// pgvector 커스텀 타입 정의 (1536차원 벡터)
const vector = customType<{ data: number[]; driverParam: string }>({
  dataType() {
    return 'vector(1536)'
  },
  toDriver(value: number[]) {
    return `[${value.join(',')}]`
  },
  fromDriver(value: unknown) {
    // "[1.0,2.0,3.0]" 형식의 문자열을 배열로 파싱
    const str = String(value)
    return str
      .slice(1, -1)
      .split(',')
      .map((v) => parseFloat(v))
  },
})

// Enums 정의
export const userRoleEnum = pgEnum('user_role', ['admin', 'member'])
export const teamRoleEnum = pgEnum('team_role', ['owner', 'admin', 'member'])
export const documentStatusEnum = pgEnum('document_status', ['pending', 'processing', 'ready', 'error'])
export const messageRoleEnum = pgEnum('message_role', ['user', 'assistant'])

// ========================================
// 테이블 정의
// ========================================

// 사용자 테이블
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  image: text('image'),
  hashedPassword: text('hashed_password'),
  role: userRoleEnum('role').default('member').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// 팀 테이블
export const teams = pgTable('teams', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// 팀 멤버 테이블
export const teamMembers = pgTable(
  'team_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: teamRoleEnum('role').default('member').notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => ({
    teamUserIdx: index('team_members_team_user_idx').on(table.teamId, table.userId),
  })
)

// 문서 테이블
export const documents = pgTable(
  'documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    uploadedBy: uuid('uploaded_by')
      .notNull()
      .references(() => users.id),
    title: varchar('title', { length: 500 }).notNull(),
    filePath: text('file_path').notNull(),
    fileType: varchar('file_type', { length: 50 }).notNull(),
    fileSize: integer('file_size').notNull(),
    status: documentStatusEnum('status').default('pending').notNull(),
    chunkCount: integer('chunk_count').default(0),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    teamIdx: index('documents_team_idx').on(table.teamId),
    statusIdx: index('documents_status_idx').on(table.status),
  })
)

// 문서 청크 테이블 (벡터 임베딩 저장)
export const documentChunks = pgTable(
  'document_chunks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    chunkIndex: integer('chunk_index').notNull(),
    embedding: vector('embedding'),
    metadata: jsonb('metadata').$type<{ heading?: string; pageNumber?: number }>(),
    tokenCount: integer('token_count').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    documentIdx: index('document_chunks_document_idx').on(table.documentId),
  })
)

// 대화 테이블
export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    title: varchar('title', { length: 500 }).default('새 대화').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    teamIdx: index('conversations_team_idx').on(table.teamId),
    userIdx: index('conversations_user_idx').on(table.userId),
  })
)

// 메시지 테이블
export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: messageRoleEnum('role').notNull(),
    content: text('content').notNull(),
    sources: jsonb('sources').$type<
      Array<{
        chunkId: string
        documentId: string
        title: string
        score: number
        content: string
      }>
    >(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    conversationIdx: index('messages_conversation_idx').on(table.conversationId),
  })
)

// ========================================
// Relations 정의
// ========================================

// users relations
export const usersRelations = relations(users, ({ many }) => ({
  teamMembers: many(teamMembers),
  documents: many(documents),
  conversations: many(conversations),
}))

// teams relations
export const teamsRelations = relations(teams, ({ many }) => ({
  teamMembers: many(teamMembers),
  documents: many(documents),
  conversations: many(conversations),
}))

// teamMembers relations
export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [teamMembers.userId],
    references: [users.id],
  }),
}))

// documents relations
export const documentsRelations = relations(documents, ({ one, many }) => ({
  team: one(teams, {
    fields: [documents.teamId],
    references: [teams.id],
  }),
  uploader: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
  chunks: many(documentChunks),
}))

// documentChunks relations
export const documentChunksRelations = relations(documentChunks, ({ one }) => ({
  document: one(documents, {
    fields: [documentChunks.documentId],
    references: [documents.id],
  }),
}))

// conversations relations
export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  team: one(teams, {
    fields: [conversations.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [conversations.userId],
    references: [users.id],
  }),
  messages: many(messages),
}))

// messages relations
export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}))

// ========================================
// 타입 내보내기
// ========================================

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type Team = typeof teams.$inferSelect
export type NewTeam = typeof teams.$inferInsert

export type TeamMember = typeof teamMembers.$inferSelect
export type NewTeamMember = typeof teamMembers.$inferInsert

export type Document = typeof documents.$inferSelect
export type NewDocument = typeof documents.$inferInsert

export type DocumentChunk = typeof documentChunks.$inferSelect
export type NewDocumentChunk = typeof documentChunks.$inferInsert

export type Conversation = typeof conversations.$inferSelect
export type NewConversation = typeof conversations.$inferInsert

export type Message = typeof messages.$inferSelect
export type NewMessage = typeof messages.$inferInsert
