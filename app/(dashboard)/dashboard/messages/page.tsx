'use client'
import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { Send, MessageSquare } from 'lucide-react'

export default function MessagesPage() {
  const [messages, setMessages] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [selected, setSelected] = useState<any | null>(null)
  const [compose, setCompose] = useState({ recipient_id: '', subject: '', body: '' })
  const [showCompose, setShowCompose] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/messages/inbox').then(r => r.json()).then(d => setMessages(d.data ?? []))
    fetch('/api/staff').then(r => r.json()).then(d => setUsers(d.data ?? []))
  }, [])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(compose),
    })
    setShowCompose(false)
    setCompose({ recipient_id: '', subject: '', body: '' })
    fetch('/api/messages/inbox').then(r => r.json()).then(d => setMessages(d.data ?? []))
    setLoading(false)
  }

  async function markRead(id: string) {
    await fetch(`/api/messages/${id}/read`, { method: 'PATCH' })
    setMessages(prev => prev.map(m => m.id === id ? { ...m, is_read: true } : m))
  }

  return (
    <div>
      <TopBar title="Messages" />
      <div className="p-6">
        <div className="flex gap-6 h-[calc(100vh-8rem)]">
          {/* Inbox list */}
          <div className="w-80 shrink-0 flex flex-col border rounded-xl bg-white overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">Inbox</h3>
              <Button size="sm" onClick={() => setShowCompose(true)}>
                <Send className="h-4 w-4 mr-1" /> Compose
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y">
              {messages.map(m => (
                <button
                  key={m.id}
                  onClick={() => { setSelected(m); if (!m.is_read) markRead(m.id) }}
                  className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${selected?.id === m.id ? 'bg-primary/5' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm truncate ${!m.is_read ? 'font-semibold' : 'font-medium text-gray-700'}`}>
                      {m.sender?.full_name ?? 'Unknown'}
                    </p>
                    {!m.is_read && <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                  </div>
                  {m.subject && <p className="text-xs text-gray-500 truncate mt-0.5">{m.subject}</p>}
                  <p className="text-xs text-gray-400 mt-1">{formatDate(m.sent_at)}</p>
                </button>
              ))}
              {!messages.length && (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                  <MessageSquare className="h-8 w-8 mb-2" />
                  <p className="text-sm">No messages</p>
                </div>
              )}
            </div>
          </div>

          {/* Message view / compose */}
          <div className="flex-1 border rounded-xl bg-white overflow-hidden">
            {showCompose ? (
              <form onSubmit={sendMessage} className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">New Message</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowCompose(false)}>Cancel</Button>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">To</label>
                  <select
                    value={compose.recipient_id}
                    onChange={e => setCompose(f => ({ ...f, recipient_id: e.target.value }))}
                    className="h-9 w-full rounded-md border border-input px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    required
                  >
                    <option value="">Select recipient…</option>
                    {users.map((u: any) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Subject</label>
                  <Input value={compose.subject} onChange={e => setCompose(f => ({ ...f, subject: e.target.value }))} placeholder="Optional subject" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Message</label>
                  <Textarea value={compose.body} onChange={e => setCompose(f => ({ ...f, body: e.target.value }))} rows={6} required />
                </div>
                <Button type="submit" disabled={loading}><Send className="h-4 w-4 mr-1" />{loading ? 'Sending…' : 'Send'}</Button>
              </form>
            ) : selected ? (
              <div className="p-6 space-y-4">
                <div className="border-b pb-4">
                  <h3 className="font-semibold text-lg">{selected.subject ?? '(No subject)'}</h3>
                  <p className="text-sm text-gray-500 mt-1">From {selected.sender?.full_name} · {formatDate(selected.sent_at)}</p>
                </div>
                <p className="text-sm whitespace-pre-wrap">{selected.body}</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <MessageSquare className="h-12 w-12 mb-3" />
                <p>Select a message to read</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
