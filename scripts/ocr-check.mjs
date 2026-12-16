// Targeted OCR check: needs network access (Tesseract downloads eng traineddata on first use).
import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs'

const base = process.argv[2] || 'http://localhost:3000'
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const shots = path.resolve('screenshots')
fs.mkdirSync(shots, { recursive: true })
const sample = path.join(shots, 'ocr-sample.png')

const browser = await chromium.launch({ executablePath: chromePath, headless: true })
const context = await browser.newContext({ viewport: { width: 1300, height: 900 } })
const page = await context.newPage()
const consoleErrors = []
page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })

let ok = false
try {
  // Make a clear sample prescription image.
  await page.setViewportSize({ width: 1000, height: 360 })
  await page.setContent(`
    <body style="margin:0;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#000;padding:36px 46px">
      <div style="font-size:30px;font-weight:700;margin-bottom:18px">PRESCRIPTION</div>
      <div style="font-size:34px;line-height:1.5">Tab. Metformin 500 mg 1-0-1 after food</div>
      <div style="font-size:34px;line-height:1.5">Tab. Amlodipine 5 mg 1-0-0 after food</div>
    </body>`)
  await page.screenshot({ path: sample })
  await page.setViewportSize({ width: 1300, height: 900 })

  // Create an account through the API on this browser context, then open the prescription page.
  const email = `ocr_${Date.now()}@example.com`
  const signup = await context.request.post(base + '/api/auth/signup', {
    data: { name: 'OCR Tester', email, password: 'Guardian#2026', timezone: 'Asia/Kolkata' },
  })
  if (!signup.ok()) throw new Error(`signup failed: ${signup.status()} ${await signup.text()}`)
  await page.goto(base + '/dashboard/prescriptions', { waitUntil: 'networkidle' })
  await page.locator('input[type="file"]').first().setInputFiles(sample)
  await page.getByRole('button', { name: /read text from image/i }).click()
  await page.waitForFunction(() => {
    const el = document.querySelector('#rx-text')
    return el && el.value && el.value.trim().length > 5
  }, { timeout: 150000 })
  const text = await page.locator('#rx-text').inputValue()
  console.log('Extracted OCR text:', JSON.stringify(text))
  const foundMetformin = /metformin/i.test(text)
  const foundAmlodipine = /amlodipine/i.test(text)

  await page.getByRole('button', { name: /find medicine details/i }).click()
  await page.getByRole('heading', { name: /review and edit each medicine/i }).waitFor({ timeout: 20000 })
  const names = await page.locator('input[id^="rx-name-"]').evaluateAll((inputs) => inputs.map((input) => input.value))
  const timings = await page.locator('button[aria-pressed="true"]').allInnerTexts()
  console.log('Parsed names:', JSON.stringify(names))
  console.log('Selected timings:', JSON.stringify(timings))
  ok = foundMetformin && foundAmlodipine && names.some((name) => /metformin/i.test(name)) && names.some((name) => /amlodipine/i.test(name))
  console.log(ok ? 'PASS  OCR extracted text and review parsed two medicines' : 'FAIL  OCR output did not contain both expected medicine names')
  await page.screenshot({ path: path.join(shots, '14-ocr-review.png'), fullPage: true })
} catch (error) {
  console.log('FAIL  OCR check error:', error instanceof Error ? error.message.split('\n')[0] : error)
  await page.screenshot({ path: path.join(shots, 'ocr-error.png') }).catch(() => undefined)
}
console.log('Console errors:', consoleErrors.length)
for (const error of consoleErrors.slice(0, 5)) console.log('  console:', error.slice(0, 300))
await browser.close()
process.exit(ok ? 0 : 1)
