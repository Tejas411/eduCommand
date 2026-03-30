import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Plus } from 'lucide-react'

export default async function LeavePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)

  const query = supabase
    .from('leave_requests')
    .select('*, staff:user_profiles!leave_requests_staff_id_fkey(full_name), reviewer:user_profiles!leave_requests_reviewed_by_fkey(full_name)')
    .eq('school_id', profile.school_id)
    .order('created_at', { ascending: false })

  // Non-admins only see their own requests
  const { data: requests } = isAdmin ? await query : await query.eq('staff_id', user.id)

  const statusColor: Record<string, any> = {
    pending: 'warning', approved: 'success', rejected: 'destructive'
  }

  return (
    <div>
      <TopBar title="Leave Requests" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {!isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/leave/new"><Plus className="h-4 w-4 mr-1" />Apply for Leave</Link>
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  {isAdmin && <th className="px-4 py-3 text-left text-gray-500 font-medium">Staff</th>}
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Type</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">From</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">To</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Reason</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-left text-gray-500 font-medium">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {requests?.map((r: any) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    {isAdmin && <td className="px-4 py-3 font-medium">{r.staff?.full_name}</td>}
                    <td className="px-4 py-3 capitalize">{r.leave_type}</td>
                    <td className="px-4 py-3">{formatDate(r.from_date)}</td>
                    <td className="px-4 py-3">{formatDate(r.to_date)}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{r.reason ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusColor[r.status] ?? 'secondary'} className="capitalize">{r.status}</Badge>
                    </td>
                    {isAdmin && r.status === 'pending' && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <form action={`/api/leave-requests/${r.id}`} method="post">
                            <input type="hidden" name="status" value="approved" />
                            <button type="submit" className="text-xs text-green-600 font-medium hover:underline">Approve</button>
                          </form>
                          <form action={`/api/leave-requests/${r.id}`} method="post">
                            <input type="hidden" name="status" value="rejected" />
                            <button type="submit" className="text-xs text-red-500 font-medium hover:underline">Reject</button>
                          </form>
                        </div>
                      </td>
                    )}
                    {isAdmin && r.status !== 'pending' && (
                      <td className="px-4 py-3 text-xs text-gray-400">{r.reviewer?.full_name ?? '—'}</td>
                    )}
                  </tr>
                ))}
                {!requests?.length && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No leave requests.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
