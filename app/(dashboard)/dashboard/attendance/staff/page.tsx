'use client'
import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, XCircle, Clock, CalendarOff } from 'lucide-react'

type StaffStatus = 'present' | 'absent' | 'late' | 'on_leave'

interface StaffMember { id: string; full_name: string; role: string }
interface AttendanceRecord { staff_id: string; status: StaffStatus; check_in_time: string; check_out_time: string }

export default function StaffAttendancePage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord>>({})
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/staff')
      .then(r => r.json())
      .then(d => {
        const list = d.data ?? []
        setStaffList(list)
        const init: Record<string, AttendanceRecord> = {}
        list.forEach((s: StaffMember) => {
          init[s.id] = { staff_id: s.id, status: 'present', check_in_time: '', check_out_time: '' }
        })
        setAttendance(init)
      })
  }, [])

  useEffect(() => {
    fetch(`/api/attendance/staff?date=${date}`)
      .then(r => r.json())
      .then(d => {
        if (d.data?.length) {
          const existing: Record<string, AttendanceRecord> = {}
          d.data.forEach((a: any) => {
            existing[a.staff_id] = {
              staff_id: a.staff_id,
              status: a.status,
              check_in_time: a.check_in_time ?? '',
              check_out_time: a.check_out_time ?? '',
            }
          })
          setAttendance(prev => ({ ...prev, ...existing }))
        }
      })
  }, [date])

  function setStatus(staffId: string, status: StaffStatus) {
    setAttendance(prev => ({ ...prev, [staffId]: { ...prev[staffId], status } }))
  }

  async function handleSave() {
    setLoading(true)
    setSaved(false)
    const records = Object.values(attendance)
    const res = await fetch('/api/attendance/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, records }),
    })
    setLoading(false)
    if (res.ok) setSaved(true)
  }

  const statusIcons: Record<StaffStatus, React.ReactNode> = {
    present: <CheckCircle className="h-4 w-4 text-green-500" />,
    absent: <XCircle className="h-4 w-4 text-red-500" />,
    late: <Clock className="h-4 w-4 text-yellow-500" />,
    on_leave: <CalendarOff className="h-4 w-4 text-blue-500" />,
  }

  return (
    <div>
      <TopBar title="Staff Attendance" />
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-3">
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

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Staff Member</th>
                  {(['present', 'absent', 'late', 'on_leave'] as StaffStatus[]).map(s => (
                    <th key={s} className="px-3 py-3 text-center text-gray-500 font-medium capitalize">{s.replace('_', ' ')}</th>
                  ))}
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Check In</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Check Out</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {staffList.map(staff => (
                  <tr key={staff.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{staff.full_name}</p>
                      <p className="text-xs text-gray-400 capitalize">{staff.role.replace('_', ' ')}</p>
                    </td>
                    {(['present', 'absent', 'late', 'on_leave'] as StaffStatus[]).map(status => (
                      <td key={status} className="px-3 py-3 text-center">
                        <button
                          onClick={() => setStatus(staff.id, status)}
                          className={`flex items-center justify-center mx-auto h-8 w-8 rounded-full transition-colors ${
                            attendance[staff.id]?.status === status ? 'bg-primary/10 ring-2 ring-primary' : 'hover:bg-gray-100'
                          }`}
                        >
                          {statusIcons[status]}
                        </button>
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        value={attendance[staff.id]?.check_in_time ?? ''}
                        onChange={e => setAttendance(prev => ({ ...prev, [staff.id]: { ...prev[staff.id], check_in_time: e.target.value } }))}
                        className="h-8 rounded border border-input px-2 text-xs w-24"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        value={attendance[staff.id]?.check_out_time ?? ''}
                        onChange={e => setAttendance(prev => ({ ...prev, [staff.id]: { ...prev[staff.id], check_out_time: e.target.value } }))}
                        className="h-8 rounded border border-input px-2 text-xs w-24"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={loading || staffList.length === 0}>
            {loading ? 'Saving…' : 'Save Attendance'}
          </Button>
          {saved && <span className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="h-4 w-4" />Saved</span>}
        </div>
      </div>
    </div>
  )
}
