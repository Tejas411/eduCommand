/**
 * Generates a unique receipt number: RCP-YYYYMMDD-XXXXX
 * e.g. RCP-20250814-00042
 */
export function generateReceiptNumber(sequenceNumber: number): string {
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
  const seq = String(sequenceNumber).padStart(5, '0')
  return `RCP-${dateStr}-${seq}`
}

/** Gets the next sequence number for receipts today from the DB count. */
export async function nextReceiptNumber(supabase: ReturnType<typeof import('@supabase/supabase-js').createClient>): Promise<string> {
  const today = new Date().toISOString().slice(0, 10)
  const { count } = await supabase
    .from('fee_payments')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', `${today}T00:00:00Z`)
    .lte('created_at', `${today}T23:59:59Z`)

  return generateReceiptNumber((count ?? 0) + 1)
}
