/**
 * Google Analytics (GA4) for the landing site, added 2026-11-30 on the
 * owner's decision. Loaded as a module from both pages (index.html and
 * download/index.html) so it needs no inline script and no CSP hash; the
 * Google origins it talks to are listed in vercel.json's CSP.
 *
 * The measurement ID comes from VITE_SITE_GA_ID at build time (a Vercel
 * environment variable on the landing project, or the root .env locally).
 * Unset, nothing loads — a local build or preview reports nothing.
 *
 * Beyond GA's page views, one event: `apk_download`, sent when an APK
 * link is tapped. That is the download count; Firebase's first_open in
 * the app is the install count.
 */
const id = import.meta.env.VITE_SITE_GA_ID

type Gtag = (...args: unknown[]) => void
declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: Gtag
  }
}

if (id && /^G-[A-Z0-9]+$/.test(id)) {
  window.dataLayer = window.dataLayer || []
  // gtag.js reads the arguments object itself, so this must stay a
  // function using `arguments`, not a rest parameter.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.append(script)

  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href$=".apk"]') as HTMLAnchorElement | null
    if (!link) return
    window.gtag('event', 'apk_download', {
      file_name: link.pathname.split('/').pop(),
      link_url: link.href,
      transport_type: 'beacon',
    })
  })
}

export {}
