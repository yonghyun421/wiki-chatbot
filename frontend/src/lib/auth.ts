import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { DrizzleAdapter } from '@auth/drizzle-adapter'
import { db } from '@wiki-chatbot/backend/db'
import { users } from '@wiki-chatbot/backend/db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

/**
 * NextAuth.js v5 설정
 * - Drizzle Adapter 연동
 * - Google OAuth + Credentials Provider
 * - JWT 세션 전략
 */
export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: DrizzleAdapter(db) as any,
  providers: [
    // Google OAuth Provider
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),

    // Credentials Provider (이메일/비밀번호)
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('이메일과 비밀번호를 입력하세요.')
        }

        // 사용자 조회
        const user = await db
          .select()
          .from(users)
          .where(eq(users.email, credentials.email as string))
          .limit(1)

        if (!user[0]) {
          throw new Error('등록되지 않은 이메일입니다.')
        }

        // 비밀번호 확인
        if (!user[0].hashedPassword) {
          throw new Error('소셜 로그인으로 가입된 계정입니다.')
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          user[0].hashedPassword
        )

        if (!isPasswordValid) {
          throw new Error('비밀번호가 일치하지 않습니다.')
        }

        return {
          id: user[0].id,
          email: user[0].email!,
          name: user[0].name || user[0].email!,
          image: user[0].image || undefined,
        }
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30일
  },

  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },

  callbacks: {
    // JWT 콜백: 토큰에 사용자 정보 추가
    async jwt({ token, user, trigger, session }) {
      // 최초 로그인 시
      if (user) {
        token.id = user.id
        token.email = user.email
        token.name = user.name
        token.image = user.image
      }

      // 세션 업데이트 시
      if (trigger === 'update' && session) {
        token = { ...token, ...session }
      }

      return token
    },

    // 세션 콜백: 세션에 사용자 정보 추가
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.email = token.email as string
        session.user.name = token.name as string
        session.user.image = token.image as string
      }

      return session
    },

    // 리디렉션 콜백
    async redirect({ url, baseUrl }) {
      // 상대 경로인 경우
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`
      }
      // 동일 도메인인 경우
      if (new URL(url).origin === baseUrl) {
        return url
      }
      return baseUrl
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
})

/**
 * 서버 컴포넌트에서 세션 가져오기
 */
export async function getServerSession() {
  return await auth()
}

/**
 * 인증이 필요한 페이지에서 사용
 */
export async function requireAuth() {
  const session = await auth()
  if (!session?.user) {
    throw new Error('인증이 필요합니다.')
  }
  return session
}
