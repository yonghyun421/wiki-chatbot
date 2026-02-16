'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useTeamMembers, useInviteMember, useRemoveMember } from '@/hooks/use-teams'
import { Loader2, UserPlus, Trash2 } from 'lucide-react'
import type { TeamRole } from '@/types/team'

// 멤버 초대 폼 스키마
const inviteMemberSchema = z.object({
  email: z.string().email('올바른 이메일 주소를 입력해주세요'),
  role: z.enum(['owner', 'admin', 'member']),
})

type InviteMemberFormData = z.infer<typeof inviteMemberSchema>

/**
 * 멤버 관리 페이지
 * 멤버 목록, 초대, 제거
 */
export default function MembersPage() {
  // 임시 팀 ID
  const teamId = 'team-1'

  const { data: members, isLoading } = useTeamMembers(teamId)
  const inviteMember = useInviteMember()
  const removeMember = useRemoveMember()

  const [selectedRole, setSelectedRole] = useState<TeamRole>('member')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteMemberFormData>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      role: 'member',
    },
  })

  const onSubmit = async (data: InviteMemberFormData) => {
    try {
      await inviteMember.mutateAsync({
        teamId,
        data,
      })
      reset()
    } catch (error) {
      console.error('Failed to invite member:', error)
    }
  }

  const handleRemove = async (memberId: string) => {
    if (!confirm('정말 이 멤버를 제거하시겠습니까?')) return

    try {
      await removeMember.mutateAsync({ teamId, memberId })
    } catch (error) {
      console.error('Failed to remove member:', error)
    }
  }

  const getRoleBadge = (role: TeamRole) => {
    const config = {
      owner: { label: '소유자', variant: 'default' as const },
      admin: { label: '관리자', variant: 'secondary' as const },
      member: { label: '멤버', variant: 'outline' as const },
    }
    const { label, variant } = config[role]
    return <Badge variant={variant}>{label}</Badge>
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* 헤더 */}
        <div>
          <h1 className="text-3xl font-bold">멤버 관리</h1>
          <p className="text-muted-foreground">팀 멤버를 초대하고 관리하세요</p>
        </div>

        {/* 멤버 초대 */}
        <Card>
          <CardHeader>
            <CardTitle>멤버 초대</CardTitle>
            <CardDescription>이메일로 새로운 멤버를 초대하세요</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">이메일</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="member@example.com"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">역할</Label>
                  <select
                    id="role"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    {...register('role')}
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as TeamRole)}
                  >
                    <option value="member">멤버</option>
                    <option value="admin">관리자</option>
                    <option value="owner">소유자</option>
                  </select>
                </div>
              </div>

              <Button type="submit" disabled={inviteMember.isPending}>
                {inviteMember.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="mr-2 h-4 w-4" />
                )}
                초대하기
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 멤버 목록 */}
        <Card>
          <CardHeader>
            <CardTitle>팀 멤버</CardTitle>
            <CardDescription>
              현재 팀에 속한 멤버 목록입니다 ({members?.length || 0}명)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : !members || members.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                아직 팀 멤버가 없습니다
              </div>
            ) : (
              <div className="space-y-2">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={member.user?.image} alt={member.user?.name} />
                        <AvatarFallback>
                          {member.user?.name?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.user?.name || '알 수 없음'}</p>
                        <p className="text-sm text-muted-foreground">
                          {member.user?.email || ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {getRoleBadge(member.role)}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemove(member.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
