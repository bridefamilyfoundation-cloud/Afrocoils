/**
 * Google Analytics for the app, through Firebase Analytics (added
 * 2026-11-30, on the owner's decision; the privacy policy is being
 * rewritten to say so).
 *
 * Native only. The plugin is registered here by name rather than imported
 * from `@capacitor-firebase/analytics`, because the package's own entry
 * carries a web fallback that pulls in the Firebase JS SDK — in a browser
 * (`npm run dev`) these calls are simply no-ops.
 *
 * What goes: Firebase's automatic events (first_open — which is how
 * installs are counted — session_start, app_update, and so on) and one
 * screen_view per route, named by the route's path. What never goes:
 * anything from the hair profile, the member's email or token, a user id,
 * or the Android advertising id (collection is switched off in
 * AndroidManifest.xml and the AD_ID permission is removed). Adding a
 * user property or an event parameter drawn from the profile is a change
 * to the privacy policy first.
 *
 * Off when `analyticsSharing` is off (the switch on About), and off in
 * an APK built without android/app/google-services.json, where every
 * call rejects and is swallowed here.
 */
import { Capacitor, registerPlugin } from '@capacitor/core'
import type { FirebaseAnalyticsPlugin } from '@capacitor-firebase/analytics'

const FirebaseAnalytics = registerPlugin<FirebaseAnalyticsPlugin>('FirebaseAnalytics')

const native = Capacitor.isNativePlatform()
let enabled: boolean | undefined

/** Never lets analytics break a screen: every failure is dropped. */
function quietly(run: () => Promise<unknown>) {
  if (!native) return
  run().catch(() => {})
}

/** Follows the About switch. Called on launch and whenever it changes. */
export function setAnalyticsEnabled(on: boolean) {
  if (enabled === on) return
  enabled = on
  quietly(() => FirebaseAnalytics.setEnabled({ enabled: on }))
  // Switching it off also clears the app-instance id Firebase keeps on
  // the phone, so switching back on does not join the old history up.
  if (!on) quietly(() => FirebaseAnalytics.resetAnalyticsData())
}

/**
 * One screen_view per route. The path only — `/styles/:id` names a
 * library style, which is content, never anything the person typed.
 * Query strings are left off: `/ask?q=` carries a question.
 */
export function trackScreen(pathname: string) {
  if (!enabled) return
  quietly(() => FirebaseAnalytics.setCurrentScreen({ screenName: pathname, screenClassOverride: 'AppLayout' }))
}
