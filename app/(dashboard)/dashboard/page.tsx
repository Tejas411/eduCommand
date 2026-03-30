import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { StatCard } from '@/components/dashboard/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, UserCog, CalendarCheck, DollarSign, Megaphone, CalendarDays } from 'lucide-react'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('school_id, role')
    .eq('id', user.id)
    .single()

  if (!profile) return null

  const today = new Date().toISOString().slice(0, 10)

  const [
    { count: totalStudents },
    { count: totalStaff },
    { data: todayStudentAtt },
    { data: todayStaffAtt },
    { data: feePayments },
    { data: upcomingEvents },
    { data: recentNotices },
  ] = await Promise.all([
    supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', profile.school_id).eq('is_active', true),
    supabase.from('user_profiles').select('*', { count: 'exact', head: true }).eq('school_id', profile.school_id).eq('is_active', true).neq('role', 'parent'),
    supabase.from('attendance_students').select('status').eq('school_id', profile.school_id).eq('date', today),
    supabase.from('attendance_staff').select('status').eq('school_id', profile.school_id).eq('date', today),
    supabase.from('fee_payments').select('amount_paid').eq('school_id', profile.school_id).gte('payment_date', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)),
    supabase.from('events').select('id, title, event_date').eq('school_id', profile.school_id).gte('event_date', today).order('event_date').limit(5),
    supabase.from('notices').select('id, title, published_at').eq('school_id', profile.school_id).not('published_at', 'is', null).order('published_at', { ascending: false }).limit(5),
  ])

  const studentAttPct = todayStudentAtt?.length
    ? Math.round((todayStudentAtt.filter(r => r.status === 'present').length / todayStudentAtt.length) * 100)
    : 0

  const staffAttPct = todayStaffAtt?.length
    ? Math.round((todayStaffAtt.filter(r => r.status === 'present').length / todayStaffAtt.length) * 100)
    : 0

  const feeCollected = feePayments?.reduce((sum, p) => sum + (p.amount_paid || 0), 0) ?? 0

  return (
    <div>
      <TopBar title="Dashboard" />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Students" value={totalStudents ?? 0} icon={Users} color="blue" />
          <StatCard title="Total Staff" value={totalStaff ?? 0} icon={UserCog} color="purple" />
          <StatCard title="Today's Attendance" value={`${studentAttPct}%`} subtitle="Students present" icon={CalendarCheck} color="green" />
          <StatCard title="Fee Collection" value={formatCurrency(feeCollected)} subtitle="This month" icon={DollarSign} color="yellow" />
        </div>

        {/* Staff attendance */}
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard title="Staff Attendance Today" value={`${staffAttPct}%`} icon={CalendarCheck} color="green" />
        </div>

        {/* Recent notices & upcoming events */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Recent Notices</CardTitle>
              <Link href="/dashboard/notices" className="text-xs text-primary hover:underline">View all</Link>
            </CardHeader>
            <CardContent>
              {recentNotices?.length ? (
                <ul className="space-y-3">
                  {recentNotices.map((n) => (
                    <li key={n.id} className="flex items-start gap-3">
                      <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-800">{n.title}</p>
                        <p className="text-xs text-gray-400">{formatDate(n.published_at)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-400">No notices published yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Upcoming Events</CardTitle>
              <Link href="/dashboard/events" className="text-xs text-primary hover:underline">View all</Link>
            </CardHeader>
            <CardContent>
              {upcomingEvents?.length ? (
                <ul className="space-y-3">
                  {upcomingEvents.map((e) => (
                    <li key={e.id} className="flex items-start gap-3">
                      <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-800">{e.title}</p>
                        <p className="text-xs text-gray-400">{formatDate(e.event_date)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-400">No upcoming events.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
