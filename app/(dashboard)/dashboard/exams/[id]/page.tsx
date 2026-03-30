import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate, formatTime } from '@/lib/utils'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function ExamDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: exam } = await supabase.from('exams').select('*').eq('id', params.id).single()
  if (!exam) notFound()

  const { data: schedule } = await supabase
    .from('exam_schedule')
    .select('*, subject:subjects(name), class:classes(name, section)')
    .eq('exam_id', params.id)
    .order('exam_date')

  const { data: grades } = await supabase
    .from('grades')
    .select('*, student:students(full_name, admission_number), subject:subjects(name)')
    .eq('exam_id', params.id)
    .order('student_id')
    .limit(50)

  return (
    <div>
      <TopBar title={exam.name} />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/exams" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Exams
        </Link>

        <div>
          <h2 className="text-xl font-bold">{exam.name}</h2>
          <p className="text-sm text-gray-500">{exam.academic_year} · {formatDate(exam.start_date)} — {formatDate(exam.end_date)}</p>
        </div>

        <Tabs defaultValue="schedule">
          <TabsList>
            <TabsTrigger value="schedule">Schedule ({schedule?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="grades">Grades</TabsTrigger>
          </TabsList>

          <TabsContent value="schedule">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Date</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Subject</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Class</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Time</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Duration</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {schedule?.map((s: any) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3">{formatDate(s.exam_date)}</td>
                        <td className="px-4 py-3 font-medium">{s.subject?.name}</td>
                        <td className="px-4 py-3">{s.class?.name}{s.class?.section ? ` - ${s.class.section}` : ''}</td>
                        <td className="px-4 py-3 text-gray-500">{formatTime(s.start_time)}</td>
                        <td className="px-4 py-3 text-gray-500">{s.duration_minutes ? `${s.duration_minutes} min` : '—'}</td>
                        <td className="px-4 py-3 text-gray-500">{s.room ?? '—'}</td>
                      </tr>
                    ))}
                    {!schedule?.length && (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No schedule entries yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="grades">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Student</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Subject</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Marks</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Grade</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {grades?.map((g: any) => (
                      <tr key={g.id}>
                        <td className="px-4 py-3">
                          <Link href={`/dashboard/students/${g.student_id}`} className="font-medium hover:text-primary">{g.student?.full_name}</Link>
                        </td>
                        <td className="px-4 py-3">{g.subject?.name}</td>
                        <td className="px-4 py-3">{g.marks_obtained}/{g.max_marks}</td>
                        <td className="px-4 py-3 font-medium">{g.grade_letter ?? '—'}</td>
                        <td className="px-4 py-3 text-gray-500">{g.remarks ?? '—'}</td>
                      </tr>
                    ))}
                    {!grades?.length && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No grades entered yet.</td></tr>
                    )}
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
