'use client'
import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

interface AddSlotDialogProps {
  classId: string
  classes: { id: string; name: string; section?: string }[]
  onSuccess: () => void
}

export function AddSlotDialog({ classId, classes, onSuccess }: AddSlotDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [subjects, setSubjects] = useState<any[]>([])
  const [staff, setStaff] = useState<any[]>([])
  const [form, setForm] = useState({
    class_id: classId || '', subject_id: '', teacher_id: '',
    day_of_week: '1', start_time: '', end_time: '',
  })

  useEffect(() => {
    if (open) {
      fetch('/api/staff').then(r => r.json()).then(d => setStaff(d.data ?? []))
      if (form.class_id) {
        fetch(`/api/classes/${form.class_id}/subjects`).then(r => r.json()).then(d => setSubjects(d.data ?? []))
      }
    }
  }, [open, form.class_id])

  useEffect(() => {
    setForm(f => ({ ...f, class_id: classId || '' }))
  }, [classId])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/timetable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          day_of_week: parseInt(form.day_of_week),
          teacher_id: form.teacher_id || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to add slot'); return }
      setOpen(false)
      setForm(f => ({ ...f, subject_id: '', teacher_id: '', day_of_week: '1', start_time: '', end_time: '' }))
      onSuccess()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" />Add Slot
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Timetable Slot</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div className="space-y-1.5">
              <Label htmlFor="class_id">Class <span className="text-red-500">*</span></Label>
              <select
                id="class_id" name="class_id" value={form.class_id} onChange={handleChange}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                required
              >
                <option value="">Select class…</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}{c.section ? ` - ${c.section}` : ''}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="subject_id">Subject <span className="text-red-500">*</span></Label>
              <select
                id="subject_id" name="subject_id" value={form.subject_id} onChange={handleChange}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                required
              >
                <option value="">Select subject…</option>
                {subjects.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="teacher_id">Teacher</Label>
              <select
                id="teacher_id" name="teacher_id" value={form.teacher_id} onChange={handleChange}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="">Select teacher…</option>
                {staff.filter((s: any) => s.role === 'teacher').map((s: any) => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="day_of_week">Day <span className="text-red-500">*</span></Label>
              <select
                id="day_of_week" name="day_of_week" value={form.day_of_week} onChange={handleChange}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                required
              >
                {[1, 2, 3, 4, 5, 6].map(d => (
                  <option key={d} value={d}>{DAY_NAMES[d]}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="start_time">Start Time <span className="text-red-500">*</span></Label>
                <Input id="start_time" name="start_time" type="time" value={form.start_time} onChange={handleChange} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end_time">End Time <span className="text-red-500">*</span></Label>
                <Input id="end_time" name="end_time" type="time" value={form.end_time} onChange={handleChange} required />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Adding…' : 'Add Slot'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
