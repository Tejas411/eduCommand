import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Users, CalendarCheck, BookOpen, DollarSign } from 'lucide-react'

export default async function ParentHomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: links } = await supabase
    .from('parent_student_links')
    .select(`*, student:students(*, student_class_enrollments(class:classes(name, section)))`)
    .eq('parent_id', user.id)

  const { data: notices } = await supabase
    .from('notices')
    .select('id, title, published_at, audience')
    .not('published_at', 'is', null)
    .in('audience', ['all', 'parents'])
    .order('published_at', { ascending: false })
    .limit(3)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
        <p className="text-gray-500">Here's a summary of your child's school life</p>
      </div>

      {links?.map((link: any) => {
        const student = link.student
        const enrollment = student?.student_class_enrollments?.[0]
        const cls = enrollment?.class
        return (
          <Card key={link.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
                    {student?.full_name?.[0]}
                  </div>
                  <div>
                    <CardTitle>{student?.full_name}</CardTitle>
                    <p className="text-sm text-gray-500">
                      {cls ? `${cls.name}${cls.section ? ` - ${cls.section}` : ''}` : 'Not enrolled'} · {link.relation}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary">{student?.admission_number}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                <Link href="/parent/attendance" className="flex items-center gap-2 rounded-lg border p-3 hover:bg-gray-50 transition-colors">
                  <CalendarCheck className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Attendance</span>
                </Link>
                <Link href="/parent/grades" className="flex items-center gap-2 rounded-lg border p-3 hover:bg-gray-50 transition-colors">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Grades</span>
                </Link>
                <Link href="/parent/fees" className="flex items-center gap-2 rounded-lg border p-3 hover:bg-gray-50 transition-colors">
                  <DollarSign className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Fees</span>
                </Link>
                <Link href="/parent/activities" className="flex items-center gap-2 rounded-lg border p-3 hover:bg-gray-50 transition-colors">
                  <Users className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Activities</span>
                </Link>
              </div>
            </CardContent>
          </Card>
        )
      })}

      {notices && notices.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Recent Notices</CardTitle>
            <Link href="/parent/notices" className="text-xs text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="border-b last:border-0 pb-2 last:pb-0">
                <p className="text-sm font-medium">{n.title}</p>
                <p className="text-xs text-gray-400">{formatDate(n.published_at)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {!links?.length && (
        <div className="text-center py-12 text-gray-400">
          <Users className="h-12 w-12 mx-auto mb-3" />
          <p>No children linked to your account. Contact the school admin.</p>
        </div>
      )}
    </div>
  )
}
