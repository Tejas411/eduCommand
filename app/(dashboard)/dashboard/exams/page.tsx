import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Plus, BookOpen } from 'lucide-react'

export default async function ExamsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const { data: exams } = await supabase
    .from('exams')
    .select('*')
    .eq('school_id', profile.school_id)
    .order('start_date', { ascending: false })

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)

  return (
    <div>
      <TopBar title="Exams & Grades" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/exams/new"><Plus className="h-4 w-4 mr-1" />New Exam</Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams?.length ? exams.map((exam) => (
            <Card key={exam.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{exam.name}</CardTitle>
                  <BookOpen className="h-5 w-5 text-gray-400" />
                </div>
                <p className="text-xs text-gray-500">{exam.academic_year}</p>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-sm text-gray-600">
                  {formatDate(exam.start_date)} — {formatDate(exam.end_date)}
                </div>
                <Link href={`/dashboard/exams/${exam.id}`} className="block text-center text-sm font-medium text-primary hover:underline mt-2">
                  View schedule & grades →
                </Link>
              </CardContent>
            </Card>
          )) : (
            <div className="col-span-3 py-12 text-center text-gray-400">
              No exams yet. {isAdmin && <Link href="/dashboard/exams/new" className="text-primary hover:underline">Create the first exam</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
