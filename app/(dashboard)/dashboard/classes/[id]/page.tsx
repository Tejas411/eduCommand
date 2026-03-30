import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { formatTime, getDayName } from '@/lib/utils'

export default async function ClassDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: cls } = await supabase
    .from('classes')
    .select(`*, class_teacher:user_profiles!classes_class_teacher_id_fkey(full_name, phone)`)
    .eq('id', params.id)
    .single()

  if (!cls) notFound()

  const [
    { data: enrollments },
    { data: subjects },
    { data: timetable },
  ] = await Promise.all([
    supabase
      .from('student_class_enrollments')
      .select('*, student:students(full_name, admission_number)')
      .eq('class_id', params.id)
      .order('roll_number'),
    supabase
      .from('subjects')
      .select('*, teacher:user_profiles(full_name)')
      .eq('class_id', params.id),
    supabase
      .from('timetable_slots')
      .select('*, subject:subjects(name), teacher:user_profiles(full_name)')
      .eq('class_id', params.id)
      .order('day_of_week')
      .order('start_time'),
  ])

  return (
    <div>
      <TopBar title={`${cls.name}${cls.section ? ` — ${cls.section}` : ''}`} />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/classes" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Classes
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold">{cls.name}{cls.section ? ` — Section ${cls.section}` : ''}</h2>
            <p className="text-sm text-gray-500">{cls.academic_year}</p>
          </div>
          {cls.class_teacher && (
            <div className="text-right text-sm">
              <p className="text-gray-500">Class Teacher</p>
              <p className="font-medium">{cls.class_teacher.full_name}</p>
            </div>
          )}
        </div>

        <Tabs defaultValue="students">
          <TabsList>
            <TabsTrigger value="students">Students ({enrollments?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="subjects">Subjects ({subjects?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="timetable">Timetable</TabsTrigger>
          </TabsList>

          <TabsContent value="students">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Roll No.</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Name</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Admission No.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {enrollments?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-500">{e.roll_number ?? '—'}</td>
                        <td className="px-4 py-3 font-medium">
                          <Link href={`/dashboard/students/${e.student_id}`} className="hover:text-primary">
                            {e.student?.full_name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{e.student?.admission_number}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subjects">
            <div className="grid gap-3 sm:grid-cols-2">
              {subjects?.map((s: any) => (
                <Card key={s.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      {s.code && <p className="text-xs text-gray-400">{s.code}</p>}
                      {s.teacher && <p className="text-sm text-gray-500 mt-1">Teacher: {s.teacher.full_name}</p>}
                    </div>
                    <Badge variant="secondary">/{s.max_marks}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="timetable">
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Day</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Time</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Subject</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Teacher</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {timetable?.map((slot: any) => (
                      <tr key={slot.id}>
                        <td className="px-4 py-3 font-medium">{getDayName(slot.day_of_week)}</td>
                        <td className="px-4 py-3 text-gray-500">{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</td>
                        <td className="px-4 py-3">{slot.subject?.name}</td>
                        <td className="px-4 py-3 text-gray-500">{slot.teacher?.full_name ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
