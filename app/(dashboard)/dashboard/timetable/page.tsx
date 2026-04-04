'use client'
import { useState, useEffect, useCallback } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { formatTime, getDayName } from '@/lib/utils'
import { AddSlotDialog } from './AddSlotDialog'

const DAYS = [1, 2, 3, 4, 5, 6]

export default function TimetablePage() {
  const [classes, setClasses] = useState<any[]>([])
  const [classId, setClassId] = useState('')
  const [slots, setSlots] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/classes').then(r => r.json()).then(d => setClasses(d.data ?? []))
  }, [])

  const loadSlots = useCallback(() => {
    if (!classId) return
    fetch(`/api/timetable/${classId}`)
      .then(r => r.json())
      .then(d => setSlots(d.data ?? []))
  }, [classId])

  useEffect(() => { loadSlots() }, [loadSlots])

  const slotsByDay = DAYS.map(day => ({
    day,
    name: getDayName(day),
    slots: slots.filter(s => s.day_of_week === day).sort((a, b) => a.start_time.localeCompare(b.start_time)),
  }))

  return (
    <div>
      <TopBar title="Timetable" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Select Class</label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Choose a class" /></SelectTrigger>
              <SelectContent>
                {classes.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}{c.section ? ` - ${c.section}` : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <AddSlotDialog classId={classId} classes={classes} onSuccess={loadSlots} />
        </div>

        {classId && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slotsByDay.map(({ day, name, slots }) => (
              <Card key={day}>
                <div className="px-4 py-3 border-b bg-gray-50">
                  <h3 className="font-semibold text-sm">{name}</h3>
                </div>
                <CardContent className="p-0">
                  {slots.length ? (
                    <div className="divide-y">
                      {slots.map((s: any) => (
                        <div key={s.id} className="flex items-start gap-3 px-4 py-3">
                          <div className="text-xs text-gray-400 mt-0.5 w-20 shrink-0">
                            {formatTime(s.start_time)}<br />{formatTime(s.end_time)}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{s.subject?.name}</p>
                            <p className="text-xs text-gray-400">{s.teacher?.full_name ?? '—'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-4 py-3 text-sm text-gray-400">No classes</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!classId && (
          <div className="text-center py-16 text-gray-400">Select a class to view the timetable</div>
        )}
      </div>
    </div>
  )
}
