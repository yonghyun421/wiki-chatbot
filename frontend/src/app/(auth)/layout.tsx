interface AuthLayoutProps {
  children: React.ReactNode
}

/**
 * 인증 페이지 공통 레이아웃
 * 중앙 정렬된 카드 형태
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
