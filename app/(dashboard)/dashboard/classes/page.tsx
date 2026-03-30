import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { Plus, Users } from 'lucide-react'

export default async function ClassesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('school_id, role')
    .eq('id', user.id)
    .single()
  if (!profile) return null

  const { data: classes } = await supabase
    .from('classes')
    .select(`
      *,
      class_teacher:user_profiles!classes_class_teacher_id_fkey (full_name),
      student_class_enrollments (count)
    `)
    .eq('school_id', profile.school_id)
    .order('name')

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)

  return (
    <div>
      <TopBar title="Classes" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/classes/new"><Plus className="h-4 w-4 mr-1" />New Class</Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes?.length ? classes.map((cls: any) => (
            <Card key={cls.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {cls.name}{cls.section ? ` — Section ${cls.section}` : ''}
                </CardTitle>
                <p className="text-xs text-gray-500">{cls.academic_year}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Users className="h-4 w-4 text-gray-400" />
                  {cls.student_class_enrollments?.[0]?.count ?? 0} students
                </div>
                {cls.class_teacher && (
                  <p className="text-sm text-gray-600">
                    Teacher: <span className="font-medium">{cls.class_teacher.full_name}</span>
                  </p>
                )}
                <Link
                  href={`/dashboard/classes/${cls.id}`}
                  className="block text-center text-sm font-medium text-primary hover:underline mt-2"
                >
                  View class →
                </Link>
              </CardContent>
            </Card>
          )) : (
            <div className="col-span-3 text-center py-12 text-gray-400">
              No classes yet. {isAdmin && <Link href="/dashboard/classes/new" className="text-primary hover:underline">Create the first class</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
