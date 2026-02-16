'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Home, MessageSquare, FileText, Settings } from 'lucide-react'

// 네비게이션 링크 목록
const navLinks = [
  {
    href: '/',
    label: '대시보드',
    icon: Home,
  },
  {
    href: '/chat',
    label: '채팅',
    icon: MessageSquare,
  },
  {
    href: '/documents',
    label: '문서',
    icon: FileText,
  },
  {
    href: '/settings',
    label: '설정',
    icon: Settings,
  },
]

/**
 * 네비게이션 링크 컴포넌트
 * 활성 상태 표시
 */
export function NavLinks() {
  const pathname = usePathname()

  return (
    <nav className="space-y-1">
      {navLinks.map((link) => {
        const Icon = link.icon
        const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`)

        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-5 w-5" />
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
