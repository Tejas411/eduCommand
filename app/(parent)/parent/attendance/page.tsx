import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, attendancePct } from '@/lib/utils'

export default async function ParentAttendancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: links } = await supabase
    .from('parent_student_links')
    .select('student_id, student:students(full_name)')
    .eq('parent_id', user.id)

  const studentId = links?.[0]?.student_id

  const { data: records } = studentId
    ? await supabase
        .from('attendance_students')
        .select('date, status, remarks')
        .eq('student_id', studentId)
        .order('date', { ascending: false })
        .limit(60)
    : { data: [] }

  const total = records?.length ?? 0
  const present = records?.filter(r => r.status === 'present').length ?? 0
  const pct = attendancePct(present, total)

  const statusColor: Record<string, any> = {
    present: 'success', absent: 'destructive', late: 'warning', excused: 'secondary'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Attendance</h1>
        <p className="text-gray-500">{links?.[0]?.student?.full_name ?? ''}</p>
      </div>

      <div className="flex items-center gap-6 p-4 rounded-xl border bg-white">
        <div className="text-center">
          <p className="text-4xl font-bold text-primary">{pct}%</p>
          <p className="text-sm text-gray-500">Overall</p>
        </div>
        <div className="grid grid-cols-3 gap-4 flex-1 text-center">
          <div><p className="text-xl font-semibold text-green-600">{present}</p><p className="text-xs text-gray-500">Present</p></div>
          <div><p className="text-xl font-semibold text-red-500">{records?.filter(r => r.status === 'absent').length}</p><p className="text-xs text-gray-500">Absent</p></div>
          <div><p className="text-xl font-semibold text-yellow-500">{records?.filter(r => r.status === 'late').length}</p><p className="text-xs text-gray-500">Late</p></div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Attendance Log</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Date</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Status</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records?.map((r) => (
                <tr key={r.date}>
                  <td className="px-4 py-3">{formatDate(r.date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={statusColor[r.status] ?? 'secondary'} className="capitalize">{r.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{r.remarks ?? '—'}</td>
                </tr>
              ))}
              {!records?.length && (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">No attendance records.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
