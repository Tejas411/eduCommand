import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft, Plus } from 'lucide-react'

export default async function FeeStructuresPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const { data: structures } = await supabase
    .from('fee_structures')
    .select('*, class:classes(name, section)')
    .eq('school_id', profile.school_id)
    .order('name')

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)

  return (
    <div>
      <TopBar title="Fee Structures" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/dashboard/fees" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
            <ArrowLeft className="h-4 w-4" /> Back to Fees
          </Link>
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/fees/structures/new"><Plus className="h-4 w-4 mr-1" />Add Structure</Link>
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Name</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Amount</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Frequency</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Applies To</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Due Day</th>
                  <th className="px-4 py-3 text-left text-gray-500 font-medium">Year</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {structures?.map((s: any) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 font-medium text-green-700">{formatCurrency(s.amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="capitalize">{s.frequency?.replace('_', ' ') ?? '—'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {s.class ? `${s.class.name}${s.class.section ? ` - ${s.class.section}` : ''}` : 'All classes'}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{s.due_day ? `Day ${s.due_day}` : '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{s.academic_year ?? '—'}</td>
                  </tr>
                ))}
                {!structures?.length && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No fee structures defined yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
