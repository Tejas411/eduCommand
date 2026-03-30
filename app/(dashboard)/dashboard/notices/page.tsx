import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Plus, Megaphone } from 'lucide-react'

export default async function NoticesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const { data: notices } = await supabase
    .from('notices')
    .select('*, author:user_profiles!notices_created_by_fkey(full_name)')
    .eq('school_id', profile.school_id)
    .order('created_at', { ascending: false })

  const canWrite = ['super_admin', 'school_admin', 'teacher'].includes(profile.role)
  const audienceColor: Record<string, any> = {
    all: 'default', parents: 'success', staff: 'secondary', class: 'warning'
  }

  return (
    <div>
      <TopBar title="Notices" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {canWrite && (
            <Button size="sm" asChild>
              <Link href="/dashboard/notices/compose"><Plus className="h-4 w-4 mr-1" />Compose Notice</Link>
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {notices?.map((n: any) => (
            <Card key={n.id} className={n.published_at ? '' : 'border-dashed opacity-75'}>
              <CardContent className="flex items-start gap-4 p-4">
                <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-gray-900">{n.title}</h3>
                    <div className="flex shrink-0 gap-2">
                      {!n.published_at && <Badge variant="outline">Draft</Badge>}
                      <Badge variant={audienceColor[n.audience] ?? 'secondary'} className="capitalize">{n.audience}</Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">{n.body}</p>
                  <p className="mt-2 text-xs text-gray-400">
                    {n.author?.full_name} · {n.published_at ? `Published ${formatDate(n.published_at)}` : `Draft · Created ${formatDate(n.created_at)}`}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
          {!notices?.length && (
            <div className="text-center py-12 text-gray-400">
              No notices yet. {canWrite && <Link href="/dashboard/notices/compose" className="text-primary hover:underline">Create one</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
