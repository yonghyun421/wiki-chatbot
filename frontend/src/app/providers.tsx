'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useState } from 'react'

interface ProvidersProps {
  children: React.ReactNode
}

/**
 * 전역 Provider 컴포넌트
 * TanStack Query 설정
 */
export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 5분간 캐시 유지
            staleTime: 1000 * 60 * 5,
            // 에러 발생 시 재시도 1회
            retry: 1,
            // 윈도우 포커스 시 자동 재검증 비활성화
            refetchOnWindowFocus: false,
          },
          mutations: {
            // mutation 에러 발생 시 재시도 안함
            retry: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
