import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })

  const text = await file.text()
  const lines = text.trim().split('\n')
  if (lines.length < 2) return NextResponse.json({ error: 'CSV is empty or missing header' }, { status: 400 })

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  const supabase = await createClient()

  let imported = 0
  const errors: string[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim())
    const row: Record<string, string> = {}
    headers.forEach((h, idx) => { row[h] = values[idx] ?? '' })

    if (!row.admission_number || !row.full_name) {
      errors.push(`Row ${i + 1}: admission_number and full_name are required`)
      continue
    }

    const { error: insertErr } = await supabase.from('students').upsert({
      school_id: profile!.school_id,
      admission_number: row.admission_number,
      full_name: row.full_name,
      date_of_birth: row.date_of_birth || null,
      gender: row.gender || null,
      blood_group: row.blood_group || null,
      address: row.address || null,
      admission_date: row.admission_date || null,
    }, { onConflict: 'school_id,admission_number' })

    if (insertErr) {
      errors.push(`Row ${i + 1}: ${insertErr.message}`)
    } else {
      imported++
    }
  }

  return NextResponse.json({ imported, errors })
}
