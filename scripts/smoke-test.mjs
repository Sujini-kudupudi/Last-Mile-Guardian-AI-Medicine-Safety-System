// End-to-end API smoke test. Run against a running server: node scripts/smoke-test.mjs http://localhost:3100
const base = process.argv[2] || 'http://localhost:3000'
let cookie = ''
let passed = 0
let failed = 0

function check(name, condition, extra = '') {
  if (condition) {
    passed++
    console.log(`PASS  ${name}`)
  } else {
    failed++
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

async function call(path, { method = 'GET', body, auth = true } = {}) {
  const response = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth && cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const setCookie = response.headers.get('set-cookie')
  if (setCookie) cookie = setCookie.split(';')[0]
  const text = await response.text()
  let data = {}
  try { data = JSON.parse(text) } catch { data = text }
  return { status: response.status, data, headers: response.headers }
}

const email = `smoke_${Date.now()}@example.com`
const password = 'Guardian#2026'
const today = new Date().toISOString().slice(0, 10)
const past = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10)

// Public pages
let r = await call('/', { auth: false })
check('landing page loads', r.status === 200 && String(r.data).includes('The right medicine'))
r = await call('/login', { auth: false })
check('login page loads', r.status === 200 && String(r.data).includes('Welcome back'))
r = await call('/signup', { auth: false })
check('signup page loads', r.status === 200 && String(r.data).includes('Create your account'))
r = await call('/dashboard', { auth: false })
check('dashboard redirects when signed out', r.status >= 300 && r.status < 400 && (r.headers.get('location') || '').includes('/login'), `status ${r.status} location ${r.headers.get('location')}`)
r = await call('/api/dashboard', { auth: false })
check('dashboard API rejects anonymous request', r.status === 401)

// Auth
r = await call('/api/auth/signup', { method: 'POST', body: { name: 'Smoke Tester', email, password, timezone: 'UTC' }, auth: false })
check('signup creates account', r.status === 201 && r.data.user?.email === email, JSON.stringify(r.data))
r = await call('/api/auth/me')
check('session cookie works', r.status === 200 && r.data.user?.name === 'Smoke Tester')
r = await call('/api/auth/signup', { method: 'POST', body: { name: 'Again', email, password, timezone: 'UTC' } })
check('duplicate signup is rejected', r.status === 409)
r = await call('/api/auth/signup', { method: 'POST', body: { name: 'X', email: 'bad', password: 'short' } })
check('signup validation returns 422', r.status === 422)

// Medicines
r = await call('/api/medicines', { method: 'POST', body: { name: 'Metformin', dosage: '500 mg', frequency: 'daily', timings: ['morning', 'night'], food: 'after', instructions: 'Take with water', startDate: today } })
check('create daily medicine', r.status === 201 && r.data.medicine?.name === 'Metformin', JSON.stringify(r.data))
const metformin = r.data.medicine
r = await call('/api/medicines', { method: 'POST', body: { name: 'Warfarin', dosage: '5 mg', frequency: 'daily', timings: ['morning'], food: 'after', startDate: today } })
check('create second medicine', r.status === 201)
const warfarin = r.data.medicine
r = await call('/api/medicines', { method: 'POST', body: { name: 'Ibuprofen', dosage: '400 mg', frequency: 'as_needed', timings: [], food: 'after', startDate: today } })
check('create as-needed medicine', r.status === 201)
const ibuprofen = r.data.medicine
r = await call('/api/medicines', { method: 'POST', body: { name: 'Old Medicine', dosage: '10 mg', frequency: 'daily', timings: ['morning'], food: 'before', startDate: past } })
check('create medicine that started 3 days ago', r.status === 201)
const oldMedicine = r.data.medicine
r = await call('/api/medicines', { method: 'POST', body: { name: 'Bad', frequency: 'daily', timings: [], food: 'after', startDate: today } })
check('medicine without timing is rejected', r.status === 422)
r = await call('/api/medicines', { method: 'POST', body: { name: 'Bad', frequency: 'daily', timings: ['morning'], food: 'after', startDate: today, endDate: past } })
check('end date before start is rejected', r.status === 422)

r = await call('/api/medicines')
check('list medicines returns 4', r.status === 200 && r.data.medicines?.length === 4, `got ${r.data.medicines?.length}`)
r = await call(`/api/medicines/${ibuprofen.id}`, { method: 'PATCH', body: { dosage: '200 mg', instructions: 'Only for pain' } })
check('update medicine', r.status === 200 && r.data.medicine?.dosage === '200 mg' && r.data.medicine?.frequency === 'as_needed', JSON.stringify(r.data))
r = await call(`/api/medicines/${ibuprofen.id}`, { method: 'PATCH', body: { frequency: 'daily' } })
check('patch validation catches missing timings', r.status === 422)
r = await call(`/api/medicines/${ibuprofen.id}`, { method: 'PATCH', body: { dosage: '200 mg', frequency: 'as_needed', timings: [] } })
check('revert ibuprofen to as-needed', r.status === 200)

// Dashboard + doses
r = await call('/api/dashboard')
check('dashboard loads with real data', r.status === 200 && r.data.activeMedicines === 4 && r.data.todayDoses?.length >= 4, JSON.stringify({ status: r.status, active: r.data.activeMedicines, doses: r.data.todayDoses?.length }))
const firstDose = r.data.todayDoses.find((dose) => dose.medicineId === metformin.id)
check('today doses include Metformin', Boolean(firstDose))
r = await call('/api/doses', { method: 'POST', body: { medicineId: metformin.id, date: today, slot: 'morning' } })
check('mark dose as taken', r.status === 200)
r = await call('/api/dashboard')
check('dashboard reflects taken dose', r.data.counts?.taken >= 1, JSON.stringify(r.data.counts))
const takenAfter = r.data.counts.taken
r = await call(`/api/doses?medicineId=${metformin.id}&date=${today}&slot=morning`, { method: 'DELETE' })
check('undo taken dose', r.status === 200)
r = await call('/api/dashboard')
check('dashboard reflects undo', r.data.counts?.taken === takenAfter - 1, JSON.stringify(r.data.counts))
r = await call('/api/doses', { method: 'POST', body: { medicineId: metformin.id, date: today, slot: 'morning' } })
check('re-mark dose as taken', r.status === 200)
r = await call('/api/doses', { method: 'POST', body: { medicineId: metformin.id, date: today, slot: 'afternoon' } })
check('reject unscheduled slot', r.status === 400)
r = await call(`/api/doses?date=${today}`)
check('day doses endpoint works', r.status === 200 && r.data.doses?.length >= 4 && r.data.doses.some((dose) => dose.medicineName === 'Metformin' && dose.status === 'taken'), JSON.stringify({ status: r.status, len: r.data.doses?.length }))
r = await call('/api/adherence?days=7')
check('adherence returns real score', r.status === 200 && typeof r.data.score === 'number' && r.data.taken === 1 && r.data.days?.length === 7, JSON.stringify({ score: r.data.score, taken: r.data.taken }))
check('past missed doses are counted', r.data.missed >= 3, `missed ${r.data.missed}`)
r = await call('/api/adherence?days=30')
check('30-day adherence returns 30 days', r.status === 200 && r.data.days?.length === 30)

// Caregiver
r = await call('/api/caregiver', { method: 'PUT', body: { name: 'Asha Rao', relation: 'Daughter', phone: '+91 90000 00000', email: 'asha@example.com', alertsEnabled: true } })
check('save caregiver', r.status === 200 && r.data.profile?.name === 'Asha Rao')
r = await call('/api/caregiver', { method: 'PUT', body: { name: 'Asha Rao', relation: 'Daughter', phone: '', email: '', alertsEnabled: true } })
check('caregiver requires a contact method', r.status === 422)
r = await call('/api/caregiver')
check('missed-dose alerts are recorded', r.status === 200 && r.data.alerts?.length >= 1 && r.data.profile?.alerts_enabled === 1, JSON.stringify({ alerts: r.data.alerts?.length }))
check('caregiver overview has 30-day adherence', r.data.adherence?.days?.length === 30)
const firstAlert = r.data.alerts?.[0]
r = await call('/api/caregiver', { method: 'PATCH', body: { alertId: firstAlert.id } })
check('mark alert as reviewed', r.status === 200)
r = await call('/api/dashboard')
check('dashboard exposes caregiver state', r.data.caregiver?.configured === true && r.data.caregiver?.alertsEnabled === true)

// Safety
r = await call('/api/safety', { method: 'POST', body: { medicines: ['Warfarin', 'Ibuprofen', 'Vitamin C'] } })
const safety = r.data.result
check('safety check finds verified risk', r.status === 200 && safety?.findings?.length >= 1 && safety.findings[0].severity === 'major', JSON.stringify(safety?.findings?.map((f) => f.message)))
check('safety check marks unverified pair', safety?.unverifiedPairs?.length === 2, JSON.stringify(safety?.unverifiedPairs))
check('safety result names a source', safety?.findings?.[0]?.source?.includes('FDA'))
r = await call('/api/safety', { method: 'POST', body: { medicines: ['Paracetamol', 'Dolo 650'] } })
check('duplicate ingredient is detected', r.data.result?.findings?.some((f) => f.message.includes('duplicate')))
r = await call('/api/safety', { method: 'POST', body: { medicines: ['Vitamin C'] } })
check('safety check requires two items', r.status === 422)
r = await call('/api/safety')
check('safety history is saved', r.status === 200 && r.data.history?.length >= 2)

// Assistant (local mode without OpenAI key)
r = await call('/api/assistant')
check('assistant history endpoint works', r.status === 200 && Array.isArray(r.data.messages) && r.data.aiConfigured === false, JSON.stringify({ status: r.status, ai: r.data.aiConfigured }))
r = await call('/api/assistant', { method: 'POST', body: { message: 'What is my medicine schedule today?' } })
check('assistant answers schedule question', r.status === 200 && /Metformin|Warfarin|Old Medicine/i.test(r.data.assistantMessage?.content || '') && r.data.mode === 'local', (r.data.assistantMessage?.content || JSON.stringify(r.data)).slice(0, 220))
r = await call('/api/assistant', { method: 'POST', body: { message: 'Can I take ibuprofen with warfarin?' } })
let reply = r.data.assistantMessage?.content || ''
check('assistant answers interaction question with warning', r.status === 200 && reply.includes('MAJOR') && reply.includes('bleeding') && reply.includes('Source:') && reply.includes('ibuprofen'), reply.slice(0, 260))
r = await call('/api/assistant', { method: 'POST', body: { message: 'How is my adherence this week?' } })
reply = r.data.assistantMessage?.content || ''
check('assistant answers adherence question', r.status === 200 && reply.includes('%') && reply.includes('7-day'), reply.slice(0, 200))
r = await call('/api/assistant', { method: 'POST', body: { message: 'I missed a dose. What should I do?' } })
reply = r.data.assistantMessage?.content || ''
check('assistant answers missed-dose question', r.status === 200 && /missed|not marked/i.test(reply) && reply.includes('pharmacist'), reply.slice(0, 200))
r = await call('/api/assistant', { method: 'POST', body: { message: 'Do my medicines interact with each other?' } })
reply = r.data.assistantMessage?.content || ''
check('assistant checks all saved medicines', r.status === 200 && /checked/i.test(reply) && /warfarin/i.test(reply), reply.slice(0, 220))
r = await call('/api/assistant', { method: 'POST', body: { message: 'Can I take warfarin with vitamin c?' } })
reply = r.data.assistantMessage?.content || ''
check('assistant says when it cannot verify', r.status === 200 && /could not verify|No verified interaction/i.test(reply) && reply.includes('NOT prove'), reply.slice(0, 240))
r = await call('/api/assistant', { method: 'POST', body: { message: 'My father has chest pain and cannot breathe' } })
reply = r.data.assistantMessage?.content || ''
check('assistant gives emergency guidance first', r.status === 200 && /emergency/i.test(reply) && /112/.test(reply))
r = await call('/api/assistant', { method: 'POST', body: { message: 'Tell me about the universe' } })
reply = r.data.assistantMessage?.content || ''
check('assistant does not guess without a general AI key', r.status === 200 && /will not guess|could not be reached/i.test(reply), reply.slice(0, 200))
r = await call('/api/assistant')
check('chat history persists', r.status === 200 && r.data.messages?.length >= 16, `messages ${r.data.messages?.length}`)
r = await call('/api/assistant', { method: 'DELETE' })
check('clear chat history', r.status === 200)
r = await call('/api/assistant')
check('chat history is empty after clear', r.data.messages?.length === 0)

// Prescription parse + save
r = await call('/api/prescriptions/parse', { method: 'POST', body: { text: 'Patient: Smoke Tester\nTab. Metformin 500 mg 1-0-1 after food\nTab. Amlodipine 5 mg 1-0-0 after food' } })
const parsed = r.data
check('prescription parser extracts two medicines', r.status === 200 && parsed.medicines?.length === 2, JSON.stringify(parsed.medicines))
check('parser sets timings and food', parsed.medicines?.[0]?.name === 'Metformin' && parsed.medicines?.[0]?.timings?.includes('night') && parsed.medicines?.[0]?.food === 'after', JSON.stringify(parsed.medicines?.[0]))
check('parser keeps confidence below verification level', parsed.confidence > 0 && parsed.confidence <= 82)
r = await call('/api/prescriptions', { method: 'POST', body: { fileName: 'smoke-rx.png', fileType: 'image/png', extractedText: 'Metformin 500 mg 1-0-1 after food', confidence: 70, medicines: [{ name: 'Amlodipine', dosage: '5 mg', frequency: 'daily', timings: ['morning'], food: 'after', instructions: 'After breakfast' }] } })
check('confirm prescription saves medicine', r.status === 201 && r.data.medicines?.[0]?.name === 'Amlodipine', JSON.stringify(r.data))
r = await call('/api/prescriptions')
check('prescription history is listed', r.status === 200 && r.data.prescriptions?.length === 1 && r.data.prescriptions[0].medicines?.length === 1)
r = await call('/api/prescriptions', { method: 'POST', body: { fileName: 'bad.png', extractedText: 'x', medicines: [] } })
check('prescription save rejects empty medicines', r.status === 422)

// Settings + profile + password
r = await call('/api/settings', { method: 'PATCH', body: { language: 'te', fontSize: 'large', highContrast: true, voiceRate: 0.75, notifyCaregiver: false } })
check('settings update', r.status === 200 && r.data.user?.language === 'te' && r.data.user?.font_size === 'large' && r.data.user?.high_contrast === 1 && r.data.user?.notify_caregiver === 0, JSON.stringify(r.data.user))
r = await call('/api/profile', { method: 'PATCH', body: { name: 'Smoke Tester Updated', phone: '+91 99999 99999' } })
check('profile update', r.status === 200 && r.data.user?.name === 'Smoke Tester Updated' && r.data.user?.phone === '+91 99999 99999')
r = await call('/api/auth/password', { method: 'POST', body: { currentPassword: 'wrong', newPassword: 'NewGuardian#2026' } })
check('wrong current password is rejected', r.status === 400)
r = await call('/api/auth/password', { method: 'POST', body: { currentPassword: password, newPassword: 'NewGuardian#2026' } })
check('password change succeeds', r.status === 200)
r = await call('/api/auth/logout', { method: 'POST' })
check('logout succeeds', r.status === 200)
r = await call('/api/dashboard')
check('session is cleared after logout', r.status === 401)
r = await call('/api/auth/login', { method: 'POST', body: { email, password }, auth: false })
check('old password no longer works', r.status === 401)
r = await call('/api/auth/login', { method: 'POST', body: { email, password: 'NewGuardian#2026' }, auth: false })
check('login with new password works', r.status === 200)

// Protected pages render with a session
for (const path of ['/dashboard', '/dashboard/medicines', '/dashboard/prescriptions', '/dashboard/safety', '/dashboard/assistant', '/dashboard/adherence', '/dashboard/caregiver', '/dashboard/settings']) {
  r = await call(path)
  check(`page ${path} renders`, r.status === 200 && String(r.data).includes('Last Mile Guardian'), `status ${r.status}`)
}

// Delete medicine (cascade checks)
r = await call(`/api/medicines/${oldMedicine.id}`, { method: 'DELETE' })
check('delete medicine', r.status === 200)
r = await call(`/api/medicines/${oldMedicine.id}`)
check('deleted medicine is gone', r.status === 404)
r = await call('/api/medicines')
check('other medicines remain after delete', r.status === 200 && r.data.medicines?.length === 4, `count ${r.data.medicines?.length}`)

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed > 0 ? 1 : 0)
