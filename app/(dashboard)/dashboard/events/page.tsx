import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatTime } from '@/lib/utils'
import Link from 'next/link'
import { Plus, CalendarDays, MapPin, Clock } from 'lucide-react'

export default async function EventsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const today = new Date().toISOString().slice(0, 10)

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('school_id', profile.school_id)
    .gte('event_date', today)
    .order('event_date')

  const { data: pastEvents } = await supabase
    .from('events')
    .select('*')
    .eq('school_id', profile.school_id)
    .lt('event_date', today)
    .order('event_date', { ascending: false })
    .limit(5)

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)
  const categoryColor: Record<string, any> = {
    academic: 'default', sports: 'success', cultural: 'secondary', holiday: 'warning', other: 'outline'
  }

  const EventCard = ({ e }: { e: any }) => (
    <Card>
      <CardContent className="flex gap-4 p-4">
        <div className="flex flex-col items-center justify-center min-w-[56px] rounded-lg bg-primary/10 px-2 py-2">
          <span className="text-xs font-medium text-primary">{new Date(e.event_date).toLocaleString('en', { month: 'short' })}</span>
          <span className="text-2xl font-bold text-primary">{new Date(e.event_date).getDate()}</span>
        </div>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold">{e.title}</h3>
            <Badge variant={categoryColor[e.category] ?? 'outline'} className="capitalize">{e.category}</Badge>
          </div>
          {e.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{e.description}</p>}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            {e.start_time && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatTime(e.start_time)}{e.end_time ? ` – ${formatTime(e.end_time)}` : ''}</span>}
            {e.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div>
      <TopBar title="School Calendar" />
      <div className="p-6 space-y-6">
        <div className="flex justify-end">
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/events/new"><Plus className="h-4 w-4 mr-1" />Add Event</Link>
            </Button>
          )}
        </div>

        <div>
          <h3 className="font-semibold text-gray-800 mb-3">Upcoming Events</h3>
          {events?.length ? (
            <div className="space-y-3">{events.map(e => <EventCard key={e.id} e={e} />)}</div>
          ) : (
            <p className="text-sm text-gray-400">No upcoming events.</p>
          )}
        </div>

        {pastEvents?.length ? (
          <div>
            <h3 className="font-semibold text-gray-800 mb-3 text-gray-500">Past Events</h3>
            <div className="space-y-3 opacity-60">{pastEvents.map(e => <EventCard key={e.id} e={e} />)}</div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
