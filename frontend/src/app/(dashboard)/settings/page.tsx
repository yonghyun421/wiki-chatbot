'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useTeam, useUpdateTeam } from '@/hooks/use-teams'
import { Loader2 } from 'lucide-react'

// 팀 설정 폼 스키마
const teamSettingsSchema = z.object({
  name: z.string().min(2, '팀 이름은 최소 2자 이상이어야 합니다'),
  description: z.string().optional(),
})

type TeamSettingsFormData = z.infer<typeof teamSettingsSchema>

/**
 * 팀 설정 페이지
 * 팀 이름/설명 수정
 */
export default function SettingsPage() {
  // 임시 팀 ID
  const teamId = 'team-1'

  const { data: team, isLoading } = useTeam(teamId)
  const updateTeam = useUpdateTeam()

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<TeamSettingsFormData>({
    resolver: zodResolver(teamSettingsSchema),
    values: team
      ? {
          name: team.name,
          description: team.description || '',
        }
      : undefined,
  })

  const onSubmit = async (data: TeamSettingsFormData) => {
    try {
      await updateTeam.mutateAsync({
        teamId,
        data,
      })
    } catch (error) {
      console.error('Failed to update team:', error)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* 헤더 */}
        <div>
          <h1 className="text-3xl font-bold">설정</h1>
          <p className="text-muted-foreground">팀 정보를 관리하세요</p>
        </div>

        {/* 팀 정보 */}
        <Card>
          <CardHeader>
            <CardTitle>팀 정보</CardTitle>
            <CardDescription>팀 이름과 설명을 수정할 수 있습니다</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">팀 이름</Label>
                  <Input id="name" {...register('name')} />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">설명</Label>
                  <Textarea
                    id="description"
                    placeholder="팀에 대한 간단한 설명을 입력하세요"
                    rows={4}
                    {...register('description')}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description.message}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={!isDirty || updateTeam.isPending}
                  >
                    {updateTeam.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    저장
                  </Button>
                  {updateTeam.isSuccess && (
                    <p className="flex items-center text-sm text-green-600">저장되었습니다</p>
                  )}
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* 팀 정보 표시 */}
        {team && (
          <Card>
            <CardHeader>
              <CardTitle>추가 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">팀 슬러그:</span>
                <span className="font-mono">{team.slug}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">생성일:</span>
                <span>{new Date(team.createdAt).toLocaleDateString('ko-KR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">마지막 수정:</span>
                <span>{new Date(team.updatedAt).toLocaleDateString('ko-KR')}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
