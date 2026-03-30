import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'

export default async function ParentFeesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: links } = await supabase
    .from('parent_student_links')
    .select('student_id, student:students(full_name)')
    .eq('parent_id', user.id)

  const studentId = links?.[0]?.student_id

  const { data: payments } = studentId
    ? await supabase
        .from('fee_payments')
        .select('*, fee_structure:fee_structures(name, amount)')
        .eq('student_id', studentId)
        .order('payment_date', { ascending: false })
    : { data: [] }

  const total = payments?.reduce((s, p) => s + (p.amount_paid ?? 0), 0) ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Fees</h1>
        <p className="text-gray-500">{links?.[0]?.student?.full_name ?? ''}</p>
      </div>

      <div className="p-4 rounded-xl border bg-white flex items-center justify-between">
        <p className="text-gray-500">Total Paid</p>
        <p className="text-2xl font-bold text-green-700">{formatCurrency(total)}</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Receipt</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Fee Type</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Amount</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Date</th>
                <th className="px-4 py-3 text-left text-gray-500 font-medium">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments?.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.receipt_number}</td>
                  <td className="px-4 py-3">{(p as any).fee_structure?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-green-700">{formatCurrency(p.amount_paid)}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(p.payment_date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="capitalize">{p.payment_method?.replace('_', ' ') ?? '—'}</Badge>
                  </td>
                </tr>
              ))}
              {!payments?.length && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No payment records.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
