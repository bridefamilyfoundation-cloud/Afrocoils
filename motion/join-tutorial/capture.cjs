/**
 * Captures the real screens for the join tutorial: the landing site and
 * the app's join flow (email → code → plans), plus where each thing the
 * video taps sits on screen.
 *
 * Needs two servers:
 *   npx vite --port 5199                                        (the app)
 *   npm run site:build && npx vite preview --config vite.site.config.ts --port 5174
 *                                    (the landing site, built: its dev server drops the artwork)
 * and playwright-core resolvable (NODE_PATH), with a Chromium at CHROMIUM.
 *
 * Nothing leaves the machine: every request that is not one of the two
 * dev servers is aborted, and the membership server's answers (auth/*,
 * billing/*) are demo data fulfilled here. The plan prices are the ones
 * set in Paystack — keep PRICES in step with them.
 */
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')

const APP = 'http://localhost:5199'
const SITE = 'http://localhost:5174'
const OUT = path.join(__dirname, 'captures')
const EMAIL = 'ama@example.com'
const CODE = '482913'
/** Kobo. Monthly ₦5,000, 6 Months ₦30,000, Annual ₦60,000 (as site/pricing.json). */
const PRICES = { monthly: 500000, biannual: 3000000, annual: 6000000 }

const now = Date.now()
const iso = (days) => new Date(now + days * 864e5).toISOString()

/** Phone viewport; the site loses the browser's address bar from it. */
const W = 412
const H = 915
const BAR = 56

function profile(membership) {
  return {
    version: 12,
    bio: { name: '', climate: undefined, hardWater: false },
    identity: {},
    state: {},
    preferences: {},
    shelf: [],
    lengthUnit: 'in',
    lengthChecks: [],
    savedStyles: [],
    savedProducts: [],
    myStyles: [],
    careEvents: [],
    schedules: [],
    submissions: [],
    updates: { check: false },
    askSharing: false,
    analyticsSharing: false,
    tourSeenISO: iso(-1),
    ...(membership ? { membership } : {}),
    createdISO: iso(-1),
    updatedISO: iso(0),
  }
}

const signedIn = {
  email: EMAIL,
  token: 'demo',
  refresh: 'demo',
  tokenExpISO: iso(1),
  sessionExpISO: iso(180),
  status: 'none',
  paidUntilISO: null,
  trialEndsISO: null,
  trialAvailable: true,
  plans: Object.entries(PRICES).map(([id, amount]) => ({ id, amount, currency: 'NGN' })),
  promo: null,
}

const member = {
  email: EMAIL,
  token: 'demo',
  status: 'active',
  paidUntilISO: iso(365),
  plan: 'annual',
  periodStartISO: iso(0),
  trialEndsISO: null,
  renews: true,
  card: true,
  checkedISO: iso(0),
}

const NO_MOTION = `*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}`

async function context(browser, { height, membership } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: W, height: height ?? H },
    deviceScaleFactor: 3,
    reducedMotion: 'reduce',
  })
  await ctx.route('**/*', async (route) => {
    const url = route.request().url()
    const api = /\/(auth|billing)\/([a-z-]+)/.exec(url)
    if (api) {
      const [, , action] = api
      if (action === 'request-code' || action === 'logout') return route.fulfill({ status: 204 })
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(signedIn) })
    }
    if (url.startsWith(APP) || url.startsWith(SITE)) return route.continue()
    return route.abort()
  })
  if (membership !== undefined) {
    await ctx.addInitScript((value) => {
      localStorage.setItem('CapacitorStorage.hair-profile:v1', value)
    }, JSON.stringify(profile(membership)))
  }
  return ctx
}

async function settle(page, ms = 500) {
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: NO_MOTION }).catch(() => {})
  await page.waitForTimeout(ms)
}

const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) })

async function box(locator) {
  const b = await locator.boundingBox()
  if (!b) throw new Error(`no box for ${locator}`)
  return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.png')) fs.rmSync(path.join(OUT, f))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const marks = { viewport: { w: W, h: H, bar: BAR } }

  /* ---- The landing site, under a drawn address bar ---- */
  {
    const ctx = await context(browser, { height: H - BAR })
    const page = await ctx.newPage()
    await page.goto(`${SITE}/`)
    await page.locator('h1').first().waitFor()
    await settle(page, 1200)
    await shot(page, 'site-hero')
    marks.heroDownload = await box(page.getByRole('link', { name: /Download for Android/ }).first())

    const download = page.locator('#download a[download]').first()
    // The card's heading clear of the sticky nav, the button mid-screen.
    await download.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 300))
    await page.waitForTimeout(800)
    await shot(page, 'site-download')
    marks.siteDownload = await box(download)
    await ctx.close()
  }

  /* ---- The app, locked: the front page and the join flow ---- */
  {
    const ctx = await context(browser, { membership: null })
    const page = await ctx.newPage()
    await page.goto(`${APP}/#/`)
    const explore = page.getByRole('link', { name: /Explore more features/ }).first()
    await explore.waitFor()
    await settle(page, 900)
    await shot(page, 'app-front')
    marks.explore = await box(explore)

    await explore.click()
    const emailInput = page.locator('#join-email')
    await emailInput.waitFor()
    await settle(page)
    await emailInput.focus()
    await page.waitForTimeout(200)
    await shot(page, 'join-email')
    marks.emailInput = await box(emailInput)
    const send = page.getByRole('button', { name: /Send my code/ })
    for (let i = 1; i <= EMAIL.length; i++) {
      await emailInput.fill(EMAIL.slice(0, i))
      await emailInput.screenshot({ path: path.join(OUT, `email-${String(i).padStart(2, '0')}.png`) })
    }
    await shot(page, 'join-email-filled')
    marks.send = await box(send)

    await send.click()
    const codeInput = page.locator('#join-code')
    await codeInput.waitFor()
    await page.getByRole('status').waitFor()
    await settle(page)
    await shot(page, 'join-code')
    marks.codeInput = await box(codeInput)
    for (let i = 1; i <= CODE.length; i++) {
      await codeInput.fill(CODE.slice(0, i))
      await codeInput.screenshot({ path: path.join(OUT, `code-${i}.png`) })
    }
    const confirm = page.getByRole('button', { name: /^Confirm/ })
    await shot(page, 'join-code-filled')
    marks.confirm = await box(confirm)

    await confirm.click()
    const trial = page.getByRole('button', { name: /Start my free trial/ })
    await trial.waitFor()
    await page.getByRole('radio', { name: /Annual/ }).waitFor()
    await settle(page)
    await shot(page, 'join-pay')
    marks.trial = await box(trial)

    const plans = page.getByRole('radiogroup', { name: 'Plans' })
    await plans.evaluate((el) => {
      const r = el.getBoundingClientRect()
      scrollTo(0, scrollY + r.top - 150)
    })
    await page.waitForTimeout(400)
    await shot(page, 'join-plans')
    const annual = page.getByRole('radio', { name: /Annual/ })
    marks.annual = await box(annual)
    await annual.click()
    await page.waitForTimeout(300)
    await shot(page, 'join-plans-annual')
    marks.subscribe = await box(page.getByRole('button', { name: /^Subscribe/ }))
    await ctx.close()
  }

  /* ---- Back from paying: the app, open ---- */
  {
    const ctx = await context(browser, { membership: member })
    const page = await ctx.newPage()
    await page.goto(`${APP}/#/`)
    await page.getByRole('link', { name: /Get Started/i }).first().waitFor()
    await settle(page, 900)
    await shot(page, 'app-member')
    await ctx.close()
  }

  fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 2))
  await browser.close()
  console.log('captured', Object.keys(marks).join(', '))
})()
