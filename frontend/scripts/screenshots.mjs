import { chromium } from 'playwright'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(__dirname, '..', 'screenshots')
const BASE = 'http://localhost:5173'
const API = 'http://localhost:8000'

const shot = async (page, name) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false })
  console.log('saved', name)
}

const browser = await chromium.launch()

async function clearPatients() {
  const res = await fetch(`${API}/api/patients?limit=100`)
  const data = await res.json()
  for (const p of data.data?.patients || []) {
    await fetch(`${API}/api/patients/${p.id}`, { method: 'DELETE' })
  }
}

async function seedPatients() {
  await clearPatients()
  const patients = [
    { name: 'Rahul Verma', age: 34, gender: 'Male', ward: 'ICU', department: 'Cardiology', doctor: 'Dr. Rohan Mehta', admission_date: '2026-12-10', status: 'Admitted' },
    { name: 'Priya Sharma', age: 28, gender: 'Female', ward: 'General Ward', department: 'General Medicine', doctor: 'Dr. Meera Kapoor', admission_date: '2026-12-12', status: 'Admitted' },
    { name: 'Arjun Mehta', age: 45, gender: 'Male', ward: 'Private Ward', department: 'Orthopedics', doctor: 'Dr. Arjun Gupta', admission_date: '2026-12-05', status: 'Discharged' },
    { name: 'Sneha Iyer', age: 8, gender: 'Female', ward: 'Pediatric Ward', department: 'Pediatrics', doctor: 'Dr. Riya Khanna', admission_date: '2026-12-14', status: 'Admitted' },
    { name: 'Vikram Singh', age: 52, gender: 'Male', ward: 'Emergency Ward', department: 'Neurology', doctor: 'Dr. Vikram Singh', admission_date: '2026-12-08', status: 'Admitted' },
    { name: 'Ananya Reddy', age: 31, gender: 'Female', ward: 'General Ward', department: 'Cardiology', doctor: 'Dr. Ananya Verma', admission_date: '2026-12-13', status: 'Admitted' },
    { name: 'Karan Patel', age: 60, gender: 'Male', ward: 'ICU', department: 'General Medicine', doctor: 'Dr. Aarav Sharma', admission_date: '2026-12-01', status: 'Discharged' },
  ]
  for (const p of patients) {
    await fetch(`${API}/api/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    })
  }
}

await seedPatients()

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
await page.goto(BASE, { waitUntil: 'networkidle' })
await page.waitForSelector('.patient-table tbody tr', { timeout: 15000 })
await shot(page, '01-desktop-dashboard')

await page.click('button:has-text("Add Patient")')
await page.waitForSelector('#patient-name')
await page.fill('#patient-name', 'Demo Patient')
await page.fill('#patient-age', '29')
await page.selectOption('#patient-gender', 'Female')
await page.selectOption('#patient-ward', 'General Ward')
await page.selectOption('#patient-department', 'Cardiology')
await page.selectOption('#patient-doctor', 'Dr. Ananya Verma')
await page.fill('#patient-admission-date', '2026-12-15')
await shot(page, '02-add-patient-form')
await page.click('button[type="submit"]')
await page.waitForTimeout(1200)

await page.click('.icon-btn[aria-label^="Edit"]')
await page.waitForSelector('#patient-name')
await page.fill('#patient-name', 'Demo Patient Edited')
await shot(page, '03-edit-patient-form')
await page.click('button:has-text("Cancel")')

await page.fill('.search-input', 'zzz')
await page.waitForTimeout(800)
await shot(page, '04-search-empty-state')
await page.fill('.search-input', '')
await page.waitForTimeout(800)

await page.selectOption('#filter-ward', 'ICU')
await page.selectOption('#filter-status', 'Admitted')
await page.waitForTimeout(800)
await shot(page, '05-search-and-filters')
await page.click('button:has-text("Clear Filters")')
await page.waitForTimeout(800)

await page.click('.icon-btn[aria-label^="Delete"]')
await page.waitForSelector('.confirm-modal')
await shot(page, '06-delete-confirmation')
await page.click('.confirm-modal button:has-text("Cancel")')

await page.click('.icon-btn-success')
await page.waitForSelector('.confirm-modal')
await shot(page, '07-discharge-confirmation')
await page.click('.confirm-modal button:has-text("Cancel")')

await page.click('button.nav-item:has-text("Discharged Patients")')
await page.waitForSelector('.patient-table tbody tr', { timeout: 15000 })
await shot(page, '08-discharged-patients')

await page.click('button.nav-item:has-text("Overview")')
await page.waitForSelector('.patient-table tbody tr', { timeout: 15000 })

const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 } })
const tpage = await tablet.newPage()
await tpage.goto(BASE, { waitUntil: 'networkidle' })
await tpage.waitForSelector('.patient-card', { timeout: 15000 })
await shot(tpage, '09-tablet-dashboard')
await tablet.close()

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } })
const mpage = await mobile.newPage()
await mpage.goto(BASE, { waitUntil: 'networkidle' })
await mpage.waitForSelector('.patient-card', { timeout: 15000 })
await shot(mpage, '10-mobile-dashboard')
await mpage.click('.navbar-menu-btn')
await mpage.waitForTimeout(400)
await shot(mpage, '11-mobile-sidebar')
await mobile.close()

await page.goto(`${API}/docs`, { waitUntil: 'networkidle' })
await shot(page, '12-swagger-docs')

await browser.close()
console.log('done')
