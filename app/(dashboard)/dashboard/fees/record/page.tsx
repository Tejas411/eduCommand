'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { ArrowLeft, CheckCircle } from 'lucide-react'

export default function RecordPaymentPage() {
  const router = useRouter()
  const [students, setStudents] = useState<any[]>([])
  const [structures, setStructures] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ receipt: string } | null>(null)
  const [form, setForm] = useState({
    student_id: '',
    fee_structure_id: '',
    amount_paid: '',
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: 'cash',
    reference_number: '',
    remarks: '',
  })

  useEffect(() => {
    fetch('/api/students').then(r => r.json()).then(d => setStudents(d.data ?? []))
    fetch('/api/fee-structures').then(r => r.json()).then(d => setStructures(d.data ?? []))
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    // Auto-fill amount when fee structure selected
    if (name === 'fee_structure_id' && value) {
      const s = structures.find((s: any) => s.id === value)
      if (s) setForm(f => ({ ...f, fee_structure_id: value, amount_paid: String(s.amount) }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(null)
    try {
      const res = await fetch('/api/fee-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount_paid: parseFloat(form.amount_paid),
          fee_structure_id: form.fee_structure_id || undefined,
          reference_number: form.reference_number || undefined,
          remarks: form.remarks || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to record payment'); return }
      setSuccess({ receipt: data.data.receipt_number })
      setForm(f => ({ ...f, student_id: '', fee_structure_id: '', amount_paid: '', reference_number: '', remarks: '' }))
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <TopBar title="Record Payment" />
      <div className="p-6 max-w-2xl space-y-6">
        <Link href="/dashboard/fees" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Fees
        </Link>

        <Card>
          <CardHeader><CardTitle>New Fee Payment</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {success && (
              <div className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Payment recorded! Receipt: <span className="font-mono font-semibold">{success.receipt}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="student_id">Student <span className="text-red-500">*</span></Label>
                <select
                  id="student_id" name="student_id" value={form.student_id} onChange={handleChange}
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  required
                >
                  <option value="">Select student…</option>
                  {students.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.full_name} ({s.admission_number})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fee_structure_id">Fee Type</Label>
                <select
                  id="fee_structure_id" name="fee_structure_id" value={form.fee_structure_id} onChange={handleChange}
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="">Select fee type (optional)…</option>
                  {structures.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} — ₹{s.amount}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="amount_paid">Amount (₹) <span className="text-red-500">*</span></Label>
                  <Input id="amount_paid" name="amount_paid" type="number" min="0" step="0.01"
                    value={form.amount_paid} onChange={handleChange} placeholder="0.00" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="payment_date">Payment Date <span className="text-red-500">*</span></Label>
                  <Input id="payment_date" name="payment_date" type="date"
                    value={form.payment_date} onChange={handleChange} required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="payment_method">Payment Method</Label>
                  <select
                    id="payment_method" name="payment_method" value={form.payment_method} onChange={handleChange}
                    className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reference_number">Reference / Cheque No.</Label>
                  <Input id="reference_number" name="reference_number"
                    value={form.reference_number} onChange={handleChange} placeholder="Optional" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="remarks">Remarks</Label>
                <Input id="remarks" name="remarks"
                  value={form.remarks} onChange={handleChange} placeholder="Optional notes" />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Recording…' : 'Record Payment'}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.push('/dashboard/fees')}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
