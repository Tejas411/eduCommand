'use client'
import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CheckCircle } from 'lucide-react'

export default function SettingsPage() {
  const [school, setSchool] = useState<any>(null)
  const [form, setForm] = useState({ name: '', short_name: '', email: '', phone: '', address: '', academic_year_start: '', academic_year_end: '' })
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/school').then(r => r.json()).then(d => {
      if (d.data) {
        setSchool(d.data)
        setForm({
          name: d.data.name ?? '',
          short_name: d.data.short_name ?? '',
          email: d.data.email ?? '',
          phone: d.data.phone ?? '',
          address: d.data.address ?? '',
          academic_year_start: d.data.academic_year_start ?? '',
          academic_year_end: d.data.academic_year_end ?? '',
        })
      }
    })
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setSaved(false)
    await fetch('/api/school', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setLoading(false)
    setSaved(true)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  return (
    <div>
      <TopBar title="School Settings" />
      <div className="p-6 max-w-2xl space-y-6">
        <Card>
          <CardHeader><CardTitle>School Profile</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>School Name</Label>
                  <Input name="name" value={form.name} onChange={handleChange} required />
                </div>
                <div className="space-y-2">
                  <Label>Short Name / Abbreviation</Label>
                  <Input name="short_name" value={form.short_name} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input name="email" type="email" value={form.email} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input name="phone" value={form.phone} onChange={handleChange} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input name="address" value={form.address} onChange={handleChange} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Academic Year Start</Label>
                  <Input name="academic_year_start" type="date" value={form.academic_year_start} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label>Academic Year End</Label>
                  <Input name="academic_year_end" type="date" value={form.academic_year_end} onChange={handleChange} />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Save Settings'}</Button>
                {saved && <span className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="h-4 w-4" />Saved</span>}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Invite Staff or Parent</CardTitle></CardHeader>
          <CardContent>
            <InviteForm />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function InviteForm() {
  const [form, setForm] = useState({ email: '', full_name: '', role: 'teacher' })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error ?? 'Failed to send invite'); setLoading(false); return }
    setSent(true)
    setForm({ email: '', full_name: '', role: 'teacher' })
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {sent && <div className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 flex items-center gap-2"><CheckCircle className="h-4 w-4" />Invitation sent!</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Full Name</Label>
          <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Role</Label>
        <select
          value={form.role}
          onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
          className="h-9 w-full rounded-md border border-input px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="school_admin">School Admin</option>
          <option value="teacher">Teacher</option>
          <option value="staff">Staff</option>
          <option value="parent">Parent</option>
        </select>
      </div>
      <Button type="submit" disabled={loading}>{loading ? 'Sending…' : 'Send Invitation'}</Button>
    </form>
  )
}
