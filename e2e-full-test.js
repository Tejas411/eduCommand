const { chromium } = require('@playwright/test')

;(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 200 })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const results = []

  const log = (module, action, status, note = '') => {
    results.push({ module, action, status, note })
    console.log(status === 'PASS' ? '✓' : '✗', module, '-', action, note ? '| ' + note : '')
  }

  // Navigate and wait for DOM + a bit of JS hydration
  const goto = async (path) => {
    try {
      await page.goto('http://localhost:3003' + path, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForTimeout(2500)
    } catch (e) {
      // retry once
      await page.goto('http://localhost:3003' + path, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForTimeout(2500)
    }
  }

  // Click a nav link and wait for URL to settle on expected pattern
  const clickLink = async (linkText, expectedUrlPart) => {
    try {
      await page.getByRole('link', { name: linkText }).first().click()
      await page.waitForURL(`**/${expectedUrlPart}**`, { timeout: 10000 })
      await page.waitForTimeout(2000)
      return true
    } catch { return false }
  }

  const clickBtn = async (pattern, timeout = 5000) => {
    try {
      const btn = page.getByRole('button', { name: new RegExp(pattern, 'i') }).first()
      await btn.waitFor({ timeout })
      await btn.click()
      return true
    } catch { return false }
  }

  const dialogVisible = () => page.locator('[role="dialog"]').isVisible().catch(() => false)
  const closeDialog = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(500) }
  const mainText = () => page.locator('main').innerText().catch(() => '')
  const isVisible = (locator) => page.locator(locator).first().isVisible().catch(() => false)

  // ── LOGIN ─────────────────────────────────────────────────────────────────
  await page.goto('http://localhost:3003/login', { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('input[type="email"]', { timeout: 20000 })
  await page.locator('input[type="email"]').fill('admin@dummyschool.edu')
  await page.locator('input[type="password"]').fill('admin@123')
  await page.locator('button[type="submit"]').click()
  await page.waitForURL('**/dashboard', { timeout: 30000 })
  await page.waitForTimeout(2000)
  console.log('\n=== Logged in ===\n')

  // ── 1. DASHBOARD ──────────────────────────────────────────────────────────
  console.log('\n--- DASHBOARD ---')
  await goto('/dashboard')
  const dashText = await mainText()
  log('Dashboard', 'Stat cards render', dashText.includes('Total Students') ? 'PASS' : 'FAIL')
  log('Dashboard', 'Recent Notices card', dashText.includes('Recent Notices') ? 'PASS' : 'FAIL')
  log('Dashboard', 'Upcoming Events card', dashText.includes('Upcoming Events') ? 'PASS' : 'FAIL')
  const viewAllLinks = await page.getByRole('link', { name: /view all/i }).count()
  log('Dashboard', 'View all links present', viewAllLinks >= 2 ? 'PASS' : 'FAIL', `${viewAllLinks} found`)

  // ── 2. STUDENTS ───────────────────────────────────────────────────────────
  console.log('\n--- STUDENTS ---')
  await goto('/dashboard/students')
  log('Students', 'Page loads', (await mainText()).includes('Student') ? 'PASS' : 'FAIL')

  let clicked = await clickBtn('Add Student')
  log('Students', '+ Add Student button', clicked ? 'PASS' : 'FAIL')
  if (clicked) {
    await page.waitForTimeout(1200)
    const dv = await dialogVisible()
    log('Students', 'Add Student dialog opens', dv ? 'PASS' : 'FAIL')
    if (dv) {
      log('Students', 'Full Name field', await isVisible('input#full_name') ? 'PASS' : 'FAIL')
      log('Students', 'Admission No. field', await isVisible('input#admission_number') ? 'PASS' : 'FAIL')
      log('Students', 'Gender field', await isVisible('select#gender') ? 'PASS' : 'FAIL')
      log('Students', 'DOB field', await isVisible('input#date_of_birth') ? 'PASS' : 'FAIL')
      await closeDialog()
    }
  }

  log('Students', 'Import CSV button', await page.getByRole('link', { name: /import/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')
  await page.locator('input[placeholder*="Search"]').first().fill('Ravi').catch(() => {})
  await clickBtn('Search')
  await page.waitForTimeout(1500)
  log('Students', 'Search returns results', (await mainText()).includes('Ravi') ? 'PASS' : 'FAIL')
  const viewLink = await page.getByRole('link', { name: /^view$/i }).first().isVisible().catch(() => false)
  log('Students', 'View link per row', viewLink ? 'PASS' : 'FAIL')
  if (viewLink) {
    await page.getByRole('link', { name: /^view$/i }).first().click()
    await page.waitForURL('**/students/**', { timeout: 10000 })
    await page.waitForTimeout(1500)
    log('Students', 'Student detail page loads', (await mainText()).length > 20 ? 'PASS' : 'FAIL')
  }

  // ── 3. CLASSES ────────────────────────────────────────────────────────────
  console.log('\n--- CLASSES ---')
  await goto('/dashboard/classes')
  log('Classes', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('New Class')
  log('Classes', 'New Class button', clicked ? 'PASS' : 'FAIL')
  if (clicked) {
    await page.waitForTimeout(1200)
    log('Classes', 'New Class dialog opens', await dialogVisible() ? 'PASS' : 'FAIL')
    await closeDialog()
  }
  const classViewLink = await page.locator('a', { hasText: /View class/i }).first().isVisible().catch(() => false)
  if (classViewLink) {
    await page.locator('a', { hasText: /View class/i }).first().click()
    await page.waitForURL('**/classes/**', { timeout: 10000 })
    await page.waitForTimeout(1500)
    log('Classes', 'Class detail page loads', (await mainText()).length > 10 ? 'PASS' : 'FAIL')
  }

  // ── 4. ATTENDANCE - STUDENTS ──────────────────────────────────────────────
  console.log('\n--- ATTENDANCE (Students) ---')
  await goto('/dashboard/attendance/students')
  log('Attendance/Students', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  log('Attendance/Students', 'Class selector present', await isVisible('[role="combobox"]') ? 'PASS' : 'FAIL')
  log('Attendance/Students', 'Date input present', await isVisible('input[type="date"]') ? 'PASS' : 'FAIL')

  // Select first class to reveal attendance table
  try {
    const combo = page.locator('[role="combobox"]').first()
    await combo.click()
    await page.waitForTimeout(600)
    const firstOpt = page.locator('[role="option"]').first()
    if (await firstOpt.isVisible()) {
      await firstOpt.click()
      await page.waitForTimeout(3000) // wait for students to load from API
    }
  } catch {}
  log('Attendance/Students', 'Save Attendance button (after class select)', await page.getByRole('button', { name: /save attendance/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL', 'requires enrolled students')
  log('Attendance/Students', 'All Present button (after class select)', await page.getByRole('button', { name: /all present/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL', 'requires enrolled students')

  // ── 5. ATTENDANCE - STAFF ─────────────────────────────────────────────────
  console.log('\n--- ATTENDANCE (Staff) ---')
  await goto('/dashboard/attendance/staff')
  log('Attendance/Staff', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  log('Attendance/Staff', 'Date input present', await isVisible('input[type="date"]') ? 'PASS' : 'FAIL')
  log('Attendance/Staff', 'Save Staff Attendance button', await page.getByRole('button', { name: /save/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')

  // ── 6. EXAMS ──────────────────────────────────────────────────────────────
  console.log('\n--- EXAMS ---')
  await goto('/dashboard/exams')
  log('Exams', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('New Exam|Add Exam|Create Exam')
  log('Exams', 'New Exam button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Exams', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 7. FEES ───────────────────────────────────────────────────────────────
  console.log('\n--- FEES ---')
  await goto('/dashboard/fees')
  log('Fees', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  log('Fees', 'Record Payment button present', await page.getByRole('link', { name: /record payment/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')
  log('Fees', 'Fee Structures link present', await page.getByRole('link', { name: /fee structure/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')

  // Navigate to Record Payment page properly
  await page.getByRole('link', { name: /record payment/i }).first().click()
  await page.waitForURL('**/fees/record**', { timeout: 10000 })
  await page.waitForTimeout(2000)
  const recText = await mainText()
  log('Fees', 'Record Payment page loads', recText.includes('Payment') || recText.includes('Fee') ? 'PASS' : 'FAIL')
  log('Fees', 'Student selector present', await isVisible('select#student_id') ? 'PASS' : 'FAIL')
  log('Fees', 'Amount field present', await isVisible('input#amount_paid') ? 'PASS' : 'FAIL')
  log('Fees', 'Payment date field present', await isVisible('input#payment_date') ? 'PASS' : 'FAIL')
  log('Fees', 'Record Payment submit button', await page.getByRole('button', { name: /record payment/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')

  await goto('/dashboard/fees/structures')
  log('Fee Structures', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Add Structure')
  log('Fee Structures', 'Add Structure button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Fee Structures', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 8. NOTICES ────────────────────────────────────────────────────────────
  console.log('\n--- NOTICES ---')
  await goto('/dashboard/notices')
  log('Notices', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  const hasComposeLink = await page.getByRole('link', { name: /compose|new notice/i }).isVisible().catch(() => false)
  log('Notices', 'Compose link visible', hasComposeLink ? 'PASS' : 'FAIL')
  if (hasComposeLink) {
    await page.getByRole('link', { name: /compose|new notice/i }).click()
    await page.waitForURL('**/notices/compose**', { timeout: 10000 })
    await page.waitForTimeout(2500)
    log('Notices', 'Compose page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
    try { await page.waitForSelector('input', { timeout: 5000 }) } catch {}
    log('Notices', 'Title input present', await page.locator('input').first().isVisible().catch(() => false) ? 'PASS' : 'FAIL')
    log('Notices', 'Message textarea present', await page.locator('textarea').first().isVisible().catch(() => false) ? 'PASS' : 'FAIL')
    log('Notices', 'Publish button present', await page.getByRole('button', { name: /publish/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')
  }

  // ── 9. EVENTS ─────────────────────────────────────────────────────────────
  console.log('\n--- EVENTS ---')
  await goto('/dashboard/events')
  log('Events', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Add Event|New Event')
  log('Events', 'Add Event button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Events', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 10. STAFF ─────────────────────────────────────────────────────────────
  console.log('\n--- STAFF ---')
  await goto('/dashboard/staff')
  log('Staff', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Invite Staff')
  log('Staff', 'Invite Staff button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Staff', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }
  const staffViewLink = await page.locator('a', { hasText: /view profile/i }).first().isVisible().catch(() => false)
  if (staffViewLink) {
    await page.locator('a', { hasText: /view profile/i }).first().click()
    await page.waitForURL('**/staff/**', { timeout: 10000 })
    await page.waitForTimeout(1500)
    log('Staff', 'Staff profile page loads', (await mainText()).length > 10 ? 'PASS' : 'FAIL')
  }

  // ── 11. LEAVE ─────────────────────────────────────────────────────────────
  console.log('\n--- LEAVE ---')
  await goto('/dashboard/leave')
  log('Leave', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Apply Leave|Request Leave|New Leave')
  log('Leave', 'Apply Leave button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Leave', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 12. MESSAGES ──────────────────────────────────────────────────────────
  console.log('\n--- MESSAGES ---')
  await goto('/dashboard/messages')
  log('Messages', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Compose|New Message')
  log('Messages', 'Compose button', clicked ? 'PASS' : 'FAIL')
  if (clicked) {
    await page.waitForTimeout(1500)
    log('Messages', 'Compose form appears', await isVisible('form') ? 'PASS' : 'FAIL')
    log('Messages', 'Recipient selector present', await isVisible('select') ? 'PASS' : 'FAIL')
    log('Messages', 'Message body textarea present', await isVisible('textarea') ? 'PASS' : 'FAIL')
    log('Messages', 'Send button present', await page.getByRole('button', { name: /send/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')
  }

  // ── 13. TIMETABLE ─────────────────────────────────────────────────────────
  console.log('\n--- TIMETABLE ---')
  await goto('/dashboard/timetable')
  log('Timetable', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  log('Timetable', 'Class selector present', await isVisible('[role="combobox"]') ? 'PASS' : 'FAIL')
  clicked = await clickBtn('Add Slot')
  log('Timetable', 'Add Slot button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Timetable', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 14. ACTIVITIES ────────────────────────────────────────────────────────
  console.log('\n--- ACTIVITIES ---')
  await goto('/dashboard/activities')
  log('Activities', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  clicked = await clickBtn('New Activity|Add Activity')
  log('Activities', 'New Activity button', clicked ? 'PASS' : 'FAIL')
  if (clicked) { await page.waitForTimeout(1200); log('Activities', 'Dialog opens', await dialogVisible() ? 'PASS' : 'FAIL'); await closeDialog() }

  // ── 15. SETTINGS ──────────────────────────────────────────────────────────
  console.log('\n--- SETTINGS ---')
  await goto('/dashboard/settings')
  log('Settings', 'Page loads', (await mainText()).length > 0 ? 'PASS' : 'FAIL')
  log('Settings', 'Save/Update button', await page.getByRole('button', { name: /save|update/i }).isVisible().catch(() => false) ? 'PASS' : 'FAIL')

  // ── 16. FULL ROUTE 404 CHECK ──────────────────────────────────────────────
  console.log('\n--- ROUTE 404 CHECK ---')
  const routes = [
    '/dashboard',
    '/dashboard/students',
    '/dashboard/classes',
    '/dashboard/attendance/students',
    '/dashboard/attendance/staff',
    '/dashboard/exams',
    '/dashboard/fees',
    '/dashboard/fees/structures',
    '/dashboard/fees/record',
    '/dashboard/notices',
    '/dashboard/notices/compose',
    '/dashboard/events',
    '/dashboard/staff',
    '/dashboard/leave',
    '/dashboard/messages',
    '/dashboard/timetable',
    '/dashboard/activities',
    '/dashboard/settings',
  ]
  for (const route of routes) {
    await goto(route)
    const t = await mainText()
    const ok = t.length > 10 && !t.toLowerCase().includes('404') && !t.toLowerCase().includes('not found')
    log('Route', `${route}`, ok ? 'PASS' : 'FAIL', ok ? '' : `empty or 404 (${t.slice(0, 40)})`)
  }

  // ── SIGN OUT ──────────────────────────────────────────────────────────────
  console.log('\n--- SIGN OUT ---')
  await goto('/dashboard')
  clicked = await clickBtn('Sign out')
  log('Auth', 'Sign out button clickable', clicked ? 'PASS' : 'FAIL')
  if (clicked) {
    try {
      await page.waitForURL('**/login**', { timeout: 10000 })
      log('Auth', 'Redirects to login', page.url().includes('login') ? 'PASS' : 'FAIL')
    } catch {
      log('Auth', 'Redirects to login', page.url().includes('login') ? 'PASS' : 'FAIL', page.url())
    }
  }

  // ── FINAL SUMMARY ─────────────────────────────────────────────────────────
  const passed = results.filter(r => r.status === 'PASS').length
  const failed = results.filter(r => r.status === 'FAIL').length
  console.log('\n' + '='.repeat(60))
  console.log(`FINAL SUMMARY: ${passed} passed / ${failed} failed out of ${results.length}`)
  console.log('='.repeat(60))
  if (failed > 0) {
    console.log('\nFailed:')
    results.filter(r => r.status === 'FAIL').forEach(r =>
      console.log('  ✗', r.module, '-', r.action, r.note ? `| ${r.note}` : ''))
  }

  await page.waitForTimeout(8000)
  await browser.close()
})()
