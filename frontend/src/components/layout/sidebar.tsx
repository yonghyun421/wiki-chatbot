'use client'

import { useUiStore } from '@/stores/ui-store'
import { cn } from '@/lib/utils'
import { NavLinks } from '@/components/layout/nav-links'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { LogOut, X } from 'lucide-react'

/**
 * 사이드바 컴포넌트
 * 네비게이션, 팀 선택, 사용자 프로필 표시
 * 모바일에서 슬라이드 오버레이
 */
export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useUiStore()

  // 임시 사용자 데이터
  const user = {
    name: '홍길동',
    email: 'hong@example.com',
    image: undefined,
  }

  // 임시 팀 데이터
  const currentTeam = {
    name: '개발팀',
  }

  const handleLogout = () => {
    // TODO: 로그아웃 로직
    console.log('Logout')
  }

  return (
    <>
      {/* 모바일 오버레이 */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 사이드바 */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r bg-background transition-transform lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* 헤더 */}
        <div className="flex h-16 items-center justify-between border-b px-4">
          <h2 className="text-lg font-semibold">팀 위키 챗봇</h2>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* 팀 선택 드롭다운 */}
        <div className="border-b p-4">
          <div className="flex items-center justify-between rounded-lg border p-2">
            <span className="truncate text-sm font-medium">{currentTeam.name}</span>
          </div>
        </div>

        {/* 네비게이션 */}
        <ScrollArea className="flex-1 px-4 py-4">
          <NavLinks />
        </ScrollArea>

        {/* 사용자 프로필 */}
        <div className="border-t p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.image} alt={user.name} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-1 flex-col overflow-hidden">
              <span className="truncate text-sm font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
