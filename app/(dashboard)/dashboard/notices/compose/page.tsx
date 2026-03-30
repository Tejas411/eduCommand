'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function ComposeNoticePage() {
  const router = useRouter()
  const [classes, setClasses] = useState<any[]>([])
  const [form, setForm] = useState({ title: '', body: '', audience: 'all', class_id: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/classes').then(r => r.json()).then(d => setClasses(d.data ?? []))
  }, [])

  async function handleSubmit(publish: boolean) {
    setLoading(true)
    setError('')
    const res = await fetch('/api/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, publish }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to save notice')
      setLoading(false)
      return
    }
    router.push('/dashboard/notices')
  }

  return (
    <div>
      <TopBar title="Compose Notice" />
      <div className="p-6 max-w-2xl space-y-6">
        <Link href="/dashboard/notices" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Notices
        </Link>

        <Card>
          <CardHeader><CardTitle>New Notice</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Notice title…"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                value={form.body}
                onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                placeholder="Write your notice here…"
                rows={6}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Audience</Label>
                <Select value={form.audience} onValueChange={v => setForm(f => ({ ...f, audience: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All (Staff & Parents)</SelectItem>
                    <SelectItem value="parents">Parents only</SelectItem>
                    <SelectItem value="staff">Staff only</SelectItem>
                    <SelectItem value="class">Specific class</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.audience === 'class' && (
                <div className="space-y-2">
                  <Label>Class</Label>
                  <Select value={form.class_id} onValueChange={v => setForm(f => ({ ...f, class_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>
                      {classes.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}{c.section ? ` - ${c.section}` : ''}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => handleSubmit(false)} disabled={loading}>
                Save as Draft
              </Button>
              <Button onClick={() => handleSubmit(true)} disabled={loading}>
                {loading ? 'Publishing…' : 'Publish Now'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
