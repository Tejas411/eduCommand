import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Plus, Upload, Search } from 'lucide-react'

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: { q?: string; class_id?: string }
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('school_id, role')
    .eq('id', user.id)
    .single()
  if (!profile) return null

  let query = supabase
    .from('students')
    .select(`
      *,
      student_class_enrollments (
        roll_number, academic_year,
        class:classes (name, section)
      )
    `)
    .eq('school_id', profile.school_id)
    .eq('is_active', true)
    .order('full_name')

  if (searchParams.q) {
    query = query.or(`full_name.ilike.%${searchParams.q}%,admission_number.ilike.%${searchParams.q}%`)
  }

  const { data: students } = await query

  const { data: classes } = await supabase
    .from('classes')
    .select('id, name, section')
    .eq('school_id', profile.school_id)
    .order('name')

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)

  return (
    <div>
      <TopBar title="Students" />
      <div className="p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                name="q"
                defaultValue={searchParams.q}
                placeholder="Search students…"
                className="h-9 rounded-md border border-input bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring w-64"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">Search</Button>
          </form>
          {isAdmin && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/students/import"><Upload className="h-4 w-4 mr-1" />Import CSV</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/dashboard/students/new"><Plus className="h-4 w-4 mr-1" />Add Student</Link>
              </Button>
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Student</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Admission No.</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Class</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">DOB</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Gender</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {students?.length ? students.map((s: any) => {
                const enrollment = s.student_class_enrollments?.[0]
                const cls = enrollment?.class
                return (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{s.full_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.admission_number}</td>
                    <td className="px-4 py-3">
                      {cls ? (
                        <Badge variant="secondary">{cls.name}{cls.section ? ` - ${cls.section}` : ''}</Badge>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(s.date_of_birth)}</td>
                    <td className="px-4 py-3 capitalize text-gray-500">{s.gender ?? '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/dashboard/students/${s.id}`} className="text-primary hover:underline text-xs font-medium">View</Link>
                    </td>
                  </tr>
                )
              }) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">No students found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400">{students?.length ?? 0} students</p>
      </div>
    </div>
  )
}
