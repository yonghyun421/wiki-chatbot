import 'dotenv/config'

export const config = {
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    maxRetriesPerRequest: null,
  },
  database: {
    url: process.env.DATABASE_URL!,
  },
  supabase: {
    url: process.env.SUPABASE_URL!,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY!,
    embeddingModel: 'text-embedding-3-small',
    embeddingDimensions: 1536,
    embeddingBatchSize: 100,
  },
  chunking: {
    maxTokens: 512,
    overlapTokens: 50,
    separators: ['\n\n', '\n', '. ', ' ', ''],
  },
} as const
