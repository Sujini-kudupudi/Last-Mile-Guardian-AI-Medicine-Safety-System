// Browser smoke test using the locally installed Chrome. Usage: node scripts/browser-check.mjs http://localhost:3100
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const base = process.argv[2] || 'http://localhost:3000'
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const shots = path.resolve('screenshots')
fs.mkdirSync(shots, { recursive: true })

let passed = 0
let failed = 0
const consoleErrors = []
const pageErrors = []
const badResponses = []

function check(name, condition, extra = '') {
  if (condition) {
    passed++
    console.log(`PASS  ${name}`)
  } else {
    failed++
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

const browser = await chromium.launch({ executablePath: chromePath, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('response', (response) => {
  if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`)
})

const email = `ui_${Date.now()}@example.com`
const password = 'Guardian#2026'

try {
  // 1. Landing
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.screenshot({ path: path.join(shots, '01-landing-desktop.png'), fullPage: false })
  check('landing hero renders', await page.getByRole('heading', { level: 1 }).first().innerText().then((text) => /right medicine/i.test(text)))
  check('landing has dashboard preview', await page.getByText('Illustrative product preview').first().isVisible())

  // 2. Signup through the UI
  await page.getByRole('link', { name: /get started/i }).first().click()
  await page.waitForURL('**/signup')
  await page.locator('#name').fill('Lakshmi Devi')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: /create account/i }).click()
  await page.waitForURL('**/dashboard', { timeout: 20000 })
  await page.getByRole('heading', { name: /Good (morning|afternoon|evening), Lakshmi/i }).waitFor({ timeout: 15000 })
  check('signup lands on dashboard', true)
  await page.screenshot({ path: path.join(shots, '02-dashboard-empty.png') })

  // 3. Add medicines through the dialog
  await page.getByRole('link', { name: 'Medicines', exact: true }).first().click()
  await page.waitForURL('**/dashboard/medicines')
  await page.getByRole('button', { name: /add your first medicine/i }).click()
  await page.locator('#med-name').fill('Metformin')
  await page.locator('#med-dosage').fill('500 mg')
  await page.getByRole('button', { name: /^Night/ }).click()
  await page.locator('#med-instructions').fill('Take with a full glass of water')
  await page.getByRole('button', { name: /^Add medicine$/ }).click()
  await page.getByRole('heading', { name: 'Metformin' }).waitFor({ timeout: 10000 })
  check('add medicine via dialog', true)

  await page.getByRole('button', { name: /add medicine/i }).first().click()
  await page.locator('#med-name').fill('Warfarin')
  await page.locator('#med-dosage').fill('5 mg')
  await page.getByRole('button', { name: /^Add medicine$/ }).click()
  await page.getByRole('heading', { name: 'Warfarin' }).waitFor({ timeout: 10000 })
  check('second medicine appears in list', await page.getByRole('heading', { name: 'Metformin' }).isVisible())
  await page.screenshot({ path: path.join(shots, '03-medicines.png') })

  // Edit medicine
  await page.getByRole('article').filter({ hasText: 'Metformin' }).getByRole('button', { name: /edit/i }).click()
  await page.locator('#med-dosage').fill('500 mg (film-coated)')
  await page.getByRole('button', { name: /save changes/i }).click()
  await page.getByText('500 mg (film-coated)').first().waitFor({ timeout: 10000 })
  check('edit medicine persists', true)

  // 4. Dashboard and mark a dose
  await page.getByRole('link', { name: 'Overview', exact: true }).first().click()
  await page.waitForURL('**/dashboard')
  await page.getByRole('heading', { name: /Today's medicine schedule/i }).waitFor({ timeout: 15000 })
  await page.getByRole('button', { name: 'Mark as taken' }).first().click()
  await page.getByText(/marked as taken/i).first().waitFor({ timeout: 10000 })
  await page.getByRole('button', { name: /undo/i }).first().waitFor({ timeout: 10000 })
  check('mark dose as taken from dashboard', true)
  await page.screenshot({ path: path.join(shots, '04-dashboard-filled.png'), fullPage: true })

  // 5. Safety checker
  await page.getByRole('link', { name: 'Safety checker', exact: true }).first().click()
  await page.waitForURL('**/dashboard/safety')
  const safetyInput = page.locator('#safety-input')
  await safetyInput.fill('Warfarin')
  await safetyInput.press('Enter')
  await safetyInput.fill('Ibuprofen')
  await page.getByRole('button', { name: /^Add$/ }).click()
  await safetyInput.fill('Vitamin C')
  await safetyInput.press('Enter')
  await page.getByRole('button', { name: /check for interactions/i }).click()
  await page.getByRole('heading', { name: /serious interaction/i }).waitFor({ timeout: 15000 })
  check('safety checker shows verified risk', await page.getByText('Higher risk of stomach and other bleeding').first().isVisible())
  check('safety checker shows unverified pairs', await page.getByRole('heading', { name: /could not verify/i }).first().isVisible())
  await page.screenshot({ path: path.join(shots, '05-safety.png'), fullPage: true })

  // 6. Chat assistant
  await page.getByRole('link', { name: 'AI assistant', exact: true }).first().click()
  await page.waitForURL('**/dashboard/assistant')
  const chatInput = page.locator('#chat-input')
  await chatInput.waitFor({ timeout: 15000 })
  await chatInput.fill('What is my medicine schedule today?')
  await chatInput.press('Enter')
  await page.getByText(/Today's schedule|Today's medicine schedule|No doses are scheduled for today/i).last().waitFor({ timeout: 20000 })
  await page.waitForTimeout(500)
  let assistantText = await page.locator('.prose-chat').allInnerTexts()
  check('assistant replies to schedule question', assistantText.some((text) => /Metformin|Warfarin/.test(text)))

  await chatInput.fill('Can I take warfarin with vitamin c?')
  await chatInput.press('Enter')
  await page.waitForFunction(() => {
    const nodes = Array.from(document.querySelectorAll('.prose-chat'))
    return nodes.some((node) => /No verified interaction was found|could not verify/i.test(node.textContent || ''))
  }, { timeout: 20000 })
  assistantText = await page.locator('.prose-chat').allInnerTexts()
  check('assistant marks unknown pair as unverified', assistantText.some((text) => /could not verify/i.test(text) && /vitamin c/i.test(text)))
  check('assistant shows sources', await page.getByText(/Sources \(\d+\)/).first().isVisible())
  await page.getByRole('button', { name: /clear chat/i }).click()
  await page.waitForTimeout(800)
  check('clear chat works in UI', await page.getByRole('heading', { name: /How can I help/i }).isVisible())
  await page.screenshot({ path: path.join(shots, '06-assistant.png') })

  // 7. Prescription review (typed text path, then save)
  await page.getByRole('link', { name: 'Prescription', exact: true }).first().click()
  await page.waitForURL('**/dashboard/prescriptions')
  await page.locator('input[type="file"]').first().setInputFiles('public/icon-light-32x32.png')
  await page.getByText('icon-light-32x32.png').first().waitFor({ timeout: 10000 })
  await page.locator('img[alt^="Preview of"]').first().waitFor({ state: 'visible', timeout: 8000 })
  check('file preview appears after selecting a prescription image', await page.locator('img[alt^="Preview of"]').first().isVisible())
  await page.locator('#rx-text').fill('Tab. Amlodipine 5 mg 1-0-0 after food\nTab. Atorvastatin 10 mg 0-0-1 after food')
  await page.getByRole('button', { name: /find medicine details/i }).click()
  await page.getByRole('heading', { name: /review and edit each medicine/i }).waitFor({ timeout: 15000 })
  check('prescription review extracts medicines', (await page.locator('input[id^="rx-name-"]').first().inputValue()) === 'Amlodipine')
  const saveBefore = page.getByRole('button', { name: /confirm and save/i })
  check('save is disabled before confirmation', await saveBefore.isDisabled())
  await page.locator('#rx-confirm').click()
  await saveBefore.click()
  await page.getByText(/added to your plan after your review/i).first().waitFor({ timeout: 15000 })
  await page.getByText(/Amlodipine 5 mg, Atorvastatin 10 mg/i).first().waitFor({ timeout: 15000 })
  check('confirmed prescription appears in history', true)
  await page.screenshot({ path: path.join(shots, '07-prescriptions.png'), fullPage: true })

  // 8. Adherence
  await page.getByRole('link', { name: 'Adherence', exact: true }).first().click()
  await page.waitForURL('**/dashboard/adherence')
  await page.getByRole('heading', { name: 'Adherence tracker' }).waitFor({ timeout: 15000 })
  await page.getByRole('heading', { name: /Last 7 days/i }).waitFor({ timeout: 10000 })
  check('adherence 7-day view renders', await page.getByText('Completion rate').first().isVisible())
  await page.getByRole('button', { name: /last 30 days/i }).click()
  await page.waitForTimeout(1200)
  check('adherence 30-day view renders 30 day tiles', (await page.locator('button.aspect-square').count()) === 30, `tiles ${await page.locator('button.aspect-square').count()}`)
  await page.screenshot({ path: path.join(shots, '08-adherence-month.png'), fullPage: true })

  // 9. Caregiver
  await page.getByRole('link', { name: 'Caregiver', exact: true }).first().click()
  await page.waitForURL('**/dashboard/caregiver')
  await page.getByRole('heading', { name: 'Caregiver mode' }).waitFor({ timeout: 15000 })
  await page.locator('#cg-name').fill('Asha Devi')
  await page.locator('#cg-relation').fill('Daughter')
  await page.locator('#cg-phone').fill('+91 98765 43210')
  await page.getByRole('button', { name: /save caregiver/i }).click()
  await page.getByText(/caregiver settings saved/i).first().waitFor({ timeout: 10000 })
  await page.getByRole('button', { name: /save changes/i }).waitFor({ timeout: 10000 })
  await page.waitForFunction(() => document.body.innerText.includes('Asha Devi') && !document.body.innerText.includes('Caregiver status\nNot added'), { timeout: 10000 })
  check('caregiver saves through UI', await page.getByText('Asha Devi').first().isVisible())
  check('caregiver honesty notice is visible', await page.getByText(/no automatic messages are sent in this version/i).isVisible())
  await page.screenshot({ path: path.join(shots, '09-caregiver.png'), fullPage: true })

  // 10. Settings
  await page.getByRole('link', { name: 'Settings', exact: true }).first().click()
  await page.waitForURL('**/dashboard/settings')
  await page.getByRole('heading', { name: 'Accessibility' }).waitFor({ timeout: 15000 })
  await page.locator('input[name="font-size"][value="large"]').check()
  await page.locator('#set-contrast').click()
  await page.getByRole('button', { name: /save preferences/i }).click()
  await page.getByText(/preferences saved/i).first().waitFor({ timeout: 10000 })
  await page.waitForTimeout(800)
  check('accessibility preferences apply to shell', await page.locator('div.text-size-large.high-contrast').count() > 0)
  await page.screenshot({ path: path.join(shots, '10-settings.png'), fullPage: true })

  // 11. Mobile layout
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base + '/dashboard', { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: /Today's medicine schedule/i }).waitFor({ timeout: 15000 })
  await page.screenshot({ path: path.join(shots, '11-mobile-dashboard.png'), fullPage: false })
  check('mobile dashboard has no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
  await page.getByRole('button', { name: /open navigation menu/i }).click()
  check('mobile navigation drawer opens', await page.getByRole('dialog', { name: /navigation menu/i }).isVisible())
  await page.getByRole('dialog', { name: /navigation menu/i }).getByRole('link', { name: 'AI assistant' }).click()
  await page.waitForURL('**/dashboard/assistant')
  await page.locator('#chat-input').waitFor({ state: 'visible', timeout: 15000 })
  check('mobile navigation link works', true)
  check('mobile assistant has no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
  await page.screenshot({ path: path.join(shots, '12-mobile-assistant.png') })
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.screenshot({ path: path.join(shots, '13-mobile-landing.png'), fullPage: false })
  check('mobile landing renders without horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
} catch (error) {
  failed++
  console.log('FAIL  browser flow crashed —', error instanceof Error ? error.message.split('\n')[0] : error)
  await page.screenshot({ path: path.join(shots, 'error.png') }).catch(() => undefined)
}

await browser.close()
console.log(`\n${passed} passed, ${failed} failed`)
console.log(`Console errors: ${consoleErrors.length}`)
for (const error of consoleErrors.slice(0, 8)) console.log('  console:', error.slice(0, 300))
console.log(`Page errors: ${pageErrors.length}`)
for (const error of pageErrors.slice(0, 8)) console.log('  pageerror:', error.slice(0, 300))
console.log(`HTTP >=400 responses: ${badResponses.length}`)
for (const item of badResponses.slice(0, 8)) console.log('  response:', item)
process.exit(failed > 0 || pageErrors.length > 0 ? 1 : 0)
