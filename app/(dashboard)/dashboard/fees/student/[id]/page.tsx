import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { notFound } from 'next/navigation'

export default async function StudentFeeLedgerPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const [{ data: student }, { data: payments }] = await Promise.all([
    supabase.from('students').select('full_name, admission_number').eq('id', params.id).single(),
    supabase
      .from('fee_payments')
      .select('*, fee_structure:fee_structures(name, amount)')
      .eq('student_id', params.id)
      .order('payment_date', { ascending: false }),
  ])

  if (!student) notFound()

  const total = payments?.reduce((sum, p) => sum + (p.amount_paid || 0), 0) ?? 0

  return (
    <div>
      <TopBar title="Fee Ledger" />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/fees" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Fees
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold">{student.full_name}</h2>
            <p className="text-sm text-gray-500">Admission: {student.admission_number}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Total Paid</p>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(total)}</p>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Receipt</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Fee Type</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Amount</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Date</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Method</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Remarks</th>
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
                    <td className="px-4 py-3 text-gray-500">{p.remarks ?? '—'}</td>
                  </tr>
                ))}
                {!payments?.length && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No payment records found.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
