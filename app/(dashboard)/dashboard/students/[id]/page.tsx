import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

export default async function StudentDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: student } = await supabase
    .from('students')
    .select(`
      *,
      student_class_enrollments (
        roll_number, academic_year,
        class:classes (name, section)
      ),
      parent_student_links (
        relation,
        parent:user_profiles (full_name, phone, role)
      )
    `)
    .eq('id', params.id)
    .single()

  if (!student) notFound()

  const { data: recentAttendance } = await supabase
    .from('attendance_students')
    .select('date, status')
    .eq('student_id', params.id)
    .order('date', { ascending: false })
    .limit(10)

  const { data: achievements } = await supabase
    .from('activity_achievements')
    .select('title, date, description, activity:extracurricular_activities(name)')
    .eq('student_id', params.id)
    .order('date', { ascending: false })
    .limit(5)

  const statusColors: Record<string, string> = {
    present: 'success',
    absent: 'destructive',
    late: 'warning',
    excused: 'secondary',
  }

  return (
    <div>
      <TopBar title="Student Profile" />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/students" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Profile card */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">
                  {student.full_name[0]}
                </div>
                <div>
                  <CardTitle>{student.full_name}</CardTitle>
                  <p className="text-sm text-gray-500">{student.admission_number}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">DOB</span>
                <span>{formatDate(student.date_of_birth)}</span>
                <span className="text-gray-500">Gender</span>
                <span className="capitalize">{student.gender ?? '—'}</span>
                <span className="text-gray-500">Blood Group</span>
                <span>{student.blood_group ?? '—'}</span>
                <span className="text-gray-500">Admitted</span>
                <span>{formatDate(student.admission_date)}</span>
              </div>
              {student.address && (
                <div className="pt-2 border-t">
                  <p className="text-gray-500">Address</p>
                  <p className="mt-1">{student.address}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {/* Enrollment */}
            <Card>
              <CardHeader><CardTitle className="text-base">Class Enrollment</CardTitle></CardHeader>
              <CardContent>
                {student.student_class_enrollments?.length ? (
                  <table className="w-full text-sm">
                    <thead><tr className="border-b text-gray-500"><th className="pb-2 text-left">Class</th><th className="pb-2 text-left">Roll No.</th><th className="pb-2 text-left">Year</th></tr></thead>
                    <tbody>
                      {student.student_class_enrollments.map((e: any) => (
                        <tr key={e.academic_year} className="border-b last:border-0">
                          <td className="py-2">{e.class?.name}{e.class?.section ? ` - ${e.class.section}` : ''}</td>
                          <td className="py-2">{e.roll_number ?? '—'}</td>
                          <td className="py-2">{e.academic_year}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : <p className="text-sm text-gray-400">Not enrolled in any class.</p>}
              </CardContent>
            </Card>

            {/* Parents */}
            <Card>
              <CardHeader><CardTitle className="text-base">Parents / Guardians</CardTitle></CardHeader>
              <CardContent>
                {student.parent_student_links?.length ? (
                  <div className="space-y-2">
                    {student.parent_student_links.map((l: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-sm border-b last:border-0 pb-2 last:pb-0">
                        <div>
                          <p className="font-medium">{l.parent?.full_name}</p>
                          <p className="text-gray-400">{l.parent?.phone}</p>
                        </div>
                        <Badge variant="secondary" className="capitalize">{l.relation}</Badge>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">No parents linked.</p>}
              </CardContent>
            </Card>

            {/* Recent attendance */}
            <Card>
              <CardHeader><CardTitle className="text-base">Recent Attendance</CardTitle></CardHeader>
              <CardContent>
                {recentAttendance?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {recentAttendance.map((a) => (
                      <div key={a.date} className="flex items-center gap-1.5 text-xs">
                        <span className="text-gray-500">{formatDate(a.date)}</span>
                        <Badge variant={statusColors[a.status] as any} className="capitalize">{a.status}</Badge>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">No attendance records.</p>}
              </CardContent>
            </Card>

            {/* Achievements */}
            {achievements && achievements.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Achievements</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {achievements.map((a: any) => (
                    <div key={a.title + a.date} className="text-sm border-b last:border-0 pb-2 last:pb-0">
                      <p className="font-medium">{a.title}</p>
                      {a.activity && <p className="text-gray-500 text-xs">{a.activity.name} · {formatDate(a.date)}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
