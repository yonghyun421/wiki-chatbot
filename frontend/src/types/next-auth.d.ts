import 'next-auth'
import { DefaultSession } from 'next-auth'

/**
 * NextAuth 타입 확장
 * - 세션에 userId 추가
 */
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      image?: string
    } & DefaultSession['user']
  }

  interface User {
    id: string
    email: string
    name: string
    image?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    email: string
    name: string
    image?: string
  }
}
