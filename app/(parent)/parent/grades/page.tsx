import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function ParentGradesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: links } = await supabase
    .from('parent_student_links')
    .select('student_id, student:students(full_name)')
    .eq('parent_id', user.id)

  const studentId = links?.[0]?.student_id

  const { data: grades } = studentId
    ? await supabase
        .from('grades')
        .select('*, subject:subjects(name), exam:exams(name)')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
    : { data: [] }

  // Group by exam
  const examMap: Record<string, { examName: string; grades: any[] }> = {}
  grades?.forEach((g: any) => {
    const key = g.exam_id
    if (!examMap[key]) examMap[key] = { examName: g.exam?.name ?? 'Unknown', grades: [] }
    examMap[key].grades.push(g)
  })

  const gradeColor = (letter: string) => {
    if (['A+', 'A'].includes(letter)) return 'success'
    if (letter?.startsWith('B')) return 'default'
    if (letter === 'F') return 'destructive'
    return 'secondary'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Grades</h1>
        <p className="text-gray-500">{links?.[0]?.student?.full_name ?? ''}</p>
      </div>

      {Object.entries(examMap).map(([examId, { examName, grades: examGrades }]) => {
        const totalMarks = examGrades.reduce((s, g) => s + (g.marks_obtained ?? 0), 0)
        const maxMarks = examGrades.reduce((s, g) => s + (g.max_marks ?? 100), 0)
        const pct = maxMarks ? Math.round((totalMarks / maxMarks) * 100) : 0

        return (
          <Card key={examId}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">{examName}</CardTitle>
              <span className="text-sm text-gray-500">{totalMarks}/{maxMarks} ({pct}%)</span>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-500 font-medium">Subject</th>
                    <th className="px-4 py-3 text-left text-gray-500 font-medium">Marks</th>
                    <th className="px-4 py-3 text-left text-gray-500 font-medium">Grade</th>
                    <th className="px-4 py-3 text-left text-gray-500 font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {examGrades.map((g: any) => (
                    <tr key={g.id}>
                      <td className="px-4 py-3 font-medium">{g.subject?.name}</td>
                      <td className="px-4 py-3">{g.marks_obtained ?? '—'}/{g.max_marks ?? 100}</td>
                      <td className="px-4 py-3">
                        {g.grade_letter && <Badge variant={gradeColor(g.grade_letter) as any}>{g.grade_letter}</Badge>}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{g.remarks ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )
      })}

      {!Object.keys(examMap).length && (
        <div className="text-center py-12 text-gray-400">No grade records available.</div>
      )}
    </div>
  )
}
