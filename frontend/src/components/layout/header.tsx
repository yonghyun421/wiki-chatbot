'use client'

import { useUiStore } from '@/stores/ui-store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Menu } from 'lucide-react'

interface HeaderProps {
  title?: string
}

/**
 * 헤더 컴포넌트
 * 모바일 메뉴 토글, 페이지 제목, 사용자 아바타 표시
 */
export function Header({ title }: HeaderProps) {
  const { toggleSidebar } = useUiStore()

  // 임시 사용자 데이터
  const user = {
    name: '홍길동',
    image: undefined,
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 lg:px-6">
      {/* 모바일 메뉴 토글 */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={toggleSidebar}>
          <Menu className="h-5 w-5" />
        </Button>
        {title && <h1 className="text-lg font-semibold">{title}</h1>}
      </div>

      {/* 사용자 아바타 */}
      <Avatar className="h-8 w-8 lg:hidden">
        <AvatarImage src={user.image} alt={user.name} />
        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
      </Avatar>
    </header>
  )
}
