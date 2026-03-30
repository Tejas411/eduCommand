'use client'
import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, XCircle, Clock, FileText } from 'lucide-react'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

interface Student { id: string; full_name: string; admission_number: string }
interface Class { id: string; name: string; section?: string }
interface AttendanceRecord { student_id: string; status: AttendanceStatus; remarks: string }

export default function StudentAttendancePage() {
  const [classes, setClasses] = useState<Class[]>([])
  const [classId, setClassId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [students, setStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord>>({})
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/classes').then(r => r.json()).then(d => setClasses(d.data ?? []))
  }, [])

  useEffect(() => {
    if (!classId) return
    setStudents([])
    fetch(`/api/students?class_id=${classId}`)
      .then(r => r.json())
      .then(d => {
        const list = d.data ?? []
        setStudents(list)
        const init: Record<string, AttendanceRecord> = {}
        list.forEach((s: Student) => { init[s.id] = { student_id: s.id, status: 'present', remarks: '' } })
        setAttendance(init)
      })

    // Load existing attendance for this date
    fetch(`/api/attendance/students?class_id=${classId}&date=${date}`)
      .then(r => r.json())
      .then(d => {
        if (d.data?.length) {
          const existing: Record<string, AttendanceRecord> = {}
          d.data.forEach((a: any) => {
            existing[a.student_id] = { student_id: a.student_id, status: a.status, remarks: a.remarks ?? '' }
          })
          setAttendance(prev => ({ ...prev, ...existing }))
        }
      })
  }, [classId, date])

  function setStatus(studentId: string, status: AttendanceStatus) {
    setAttendance(prev => ({ ...prev, [studentId]: { ...prev[studentId], status } }))
  }

  function markAll(status: AttendanceStatus) {
    setAttendance(prev => {
      const next = { ...prev }
      students.forEach(s => { next[s.id] = { ...next[s.id], status } })
      return next
    })
  }

  async function handleSave() {
    setLoading(true)
    setSaved(false)
    const records = Object.values(attendance)
    const res = await fetch('/api/attendance/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ class_id: classId, date, records }),
    })
    setLoading(false)
    if (res.ok) setSaved(true)
  }

  const statusIcons: Record<AttendanceStatus, React.ReactNode> = {
    present: <CheckCircle className="h-4 w-4 text-green-500" />,
    absent: <XCircle className="h-4 w-4 text-red-500" />,
    late: <Clock className="h-4 w-4 text-yellow-500" />,
    excused: <FileText className="h-4 w-4 text-blue-500" />,
  }

  const summary = Object.values(attendance)
  const presentCount = summary.filter(a => a.status === 'present').length
  const absentCount = summary.filter(a => a.status === 'absent').length

  return (
    <div>
      <TopBar title="Student Attendance" />
      <div className="p-6 space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap gap-3 items-end">
          <div className="space-y-1">
            <label className="text-sm font-medium">Class</label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-48"><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>
                {classes.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}{c.section ? ` - ${c.section}` : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="h-9 rounded-md border border-input px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {students.length > 0 && (
          <>
            {/* Quick actions + summary */}
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => markAll('present')}>All Present</Button>
              <Button variant="outline" size="sm" onClick={() => markAll('absent')}>All Absent</Button>
              <div className="flex gap-3 ml-auto text-sm text-gray-500">
                <span className="text-green-600 font-medium">{presentCount} present</span>
                <span className="text-red-600 font-medium">{absentCount} absent</span>
              </div>
            </div>

            {/* Attendance table */}
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Student</th>
                      {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map(s => (
                        <th key={s} className="px-3 py-3 text-center text-gray-500 font-medium capitalize">{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {students.map(student => (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium">{student.full_name}</p>
                          <p className="text-xs text-gray-400">{student.admission_number}</p>
                        </td>
                        {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map(status => (
                          <td key={status} className="px-3 py-3 text-center">
                            <button
                              onClick={() => setStatus(student.id, status)}
                              className={`flex items-center justify-center mx-auto h-8 w-8 rounded-full transition-colors ${
                                attendance[student.id]?.status === status
                                  ? 'bg-primary/10 ring-2 ring-primary'
                                  : 'hover:bg-gray-100'
                              }`}
                            >
                              {statusIcons[status]}
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={loading || !classId}>
                {loading ? 'Saving…' : 'Save Attendance'}
              </Button>
              {saved && <span className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="h-4 w-4" />Saved</span>}
            </div>
          </>
        )}

        {classId && students.length === 0 && (
          <p className="text-sm text-gray-400">No students enrolled in this class.</p>
        )}
      </div>
    </div>
  )
}
