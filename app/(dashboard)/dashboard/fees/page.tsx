import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { StatCard } from '@/components/dashboard/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { DollarSign, AlertCircle, Plus } from 'lucide-react'

export default async function FeesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const today = new Date()
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)

  const [{ data: payments }, { data: recentPayments }, { data: structures }] = await Promise.all([
    supabase.from('fee_payments').select('amount_paid').eq('school_id', profile.school_id).gte('payment_date', firstOfMonth),
    supabase
      .from('fee_payments')
      .select('*, student:students(full_name), fee_structure:fee_structures(name)')
      .eq('school_id', profile.school_id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase.from('fee_structures').select('*').eq('school_id', profile.school_id).order('name'),
  ])

  const monthlyTotal = payments?.reduce((sum, p) => sum + (p.amount_paid || 0), 0) ?? 0

  return (
    <div>
      <TopBar title="Fee Management" />
      <div className="p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard title="Collected This Month" value={formatCurrency(monthlyTotal)} icon={DollarSign} color="green" />
        </div>

        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-gray-800">Recent Payments</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/fees/structures">Fee Structures</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/dashboard/fees/record"><Plus className="h-4 w-4 mr-1" />Record Payment</Link>
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Receipt</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Student</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Fee Type</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Amount</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Date</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {recentPayments?.map((p: any) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.receipt_number}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/fees/student/${p.student_id}`} className="font-medium hover:text-primary">
                        {p.student?.full_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.fee_structure?.name ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-green-700">{formatCurrency(p.amount_paid)}</td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(p.payment_date)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="capitalize">{p.payment_method?.replace('_', ' ') ?? '—'}</Badge>
                    </td>
                  </tr>
                ))}
                {!recentPayments?.length && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No payments recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
