import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { Megaphone } from 'lucide-react'

export default async function ParentNoticesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id').eq('id', user.id).single()
  if (!profile) return null

  const { data: notices } = await supabase
    .from('notices')
    .select('*, author:user_profiles!notices_created_by_fkey(full_name)')
    .eq('school_id', profile.school_id)
    .not('published_at', 'is', null)
    .in('audience', ['all', 'parents'])
    .order('published_at', { ascending: false })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Notices</h1>

      <div className="space-y-4">
        {notices?.map((n: any) => (
          <Card key={n.id}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="font-semibold text-gray-900">{n.title}</h3>
                    <p className="mt-2 text-sm text-gray-600 whitespace-pre-wrap">{n.body}</p>
                    <p className="mt-3 text-xs text-gray-400">{n.author?.full_name} · {formatDate(n.published_at)}</p>
                  </div>
                </div>
                {n.attachment_url && (
                  <a href={n.attachment_url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-primary hover:underline">Attachment</a>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {!notices?.length && (
          <div className="text-center py-12 text-gray-400">
            <Megaphone className="h-12 w-12 mx-auto mb-3" />
            <p>No notices published yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
