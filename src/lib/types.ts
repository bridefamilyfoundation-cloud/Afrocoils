/**
 * The app's own data model, and the one request/response contract left
 * between it and `api/` — a community style submission. Both sides import
 * from here so a change to that shape fails typecheck rather than at runtime.
 *
 * Everything else in the app is computed on the device. There is no model
 * call behind any screen, so nothing here describes a prompt, a snapshot of
 * the user for a prompt, or a generated answer.
 */

/**
 * How long you have, as the three answers people actually give.
 *
 * A filter over the style library, not a field in a request: the Quick
 * Hairstyle screen shows what fits the time, drawn from content already
 * on the device.
 *
 * The labels are the ones a person recognises; the ranges behind them
 * are contiguous so nothing in the library can fall down a gap between
 * two bands. Anything over 45 minutes is not a quick hairstyle and is
 * reached through the Styles library instead.
 */
export const TIME_BANDS = [
  { label: '5–10 min', min: 0, max: 10 },
  { label: '15–20 min', min: 11, max: 20 },
  { label: '20–45 min', min: 21, max: 45 },
] as const

export type TimeBand = (typeof TIME_BANDS)[number]

export const OCCASIONS = ['Casual Day', 'Work/Professional', 'Formal Event', 'Gym/Active'] as const

export type Occasion = (typeof OCCASIONS)[number]

/* ------------------------------------------------------------------ *
 * Determinant factors
 *
 * The inputs that shape what the app shows you, split by how often each
 * one changes. The tiers are not cosmetic: identity is asked
 * once, state is re-asked as it goes stale, constraint is per-request,
 * and preference is a standing filter. Anything that blurs those
 * lifetimes ends up either nagging the user or acting on stale data.
 * ------------------------------------------------------------------ */

/** Identity tier — stable traits, asked once at onboarding. */

/**
 * The top-level fork.
 *
 * Locs are not a style worn on loose hair, they are a different thing to
 * own: they are washed, dried, retwisted and measured differently, and
 * most loose-hair advice is actively wrong for them (never detangle a
 * loc, never rake product through one). So this sits above every other
 * trait — the style library, the care guides, the calendar's default
 * schedule and the product filter all branch on it, and a loc wearer is
 * never shown a twist-out.
 */
export const HAIR_TYPES = ['Loose Natural', 'Locs'] as const
export type HairType = (typeof HAIR_TYPES)[number]

/** How the locs were started. Decides maintenance method and retwist cadence. */
export const LOC_METHODS = [
  'Comb coils',
  'Two-strand twists',
  'Interlocking',
  'Braidlocs',
  'Freeform',
  'Instant/crochet',
] as const
export type LocMethod = (typeof LOC_METHODS)[number]

/** Size family. Drives how many locs there are and how long maintenance takes. */
export const LOC_TYPES = ['Traditional', 'Microlocs', 'Sisterlocks', 'Freeform'] as const
export type LocType = (typeof LOC_TYPES)[number]

/**
 * The loc journey, in the names the community actually uses.
 *
 * Stage is the single biggest determinant of loc advice — a starter loc
 * unravels if you wash it wrong, a mature loc barely notices. It can be
 * estimated from the start date (see `deriveLocStage` in lib/locs.ts) but
 * stays user-settable, because hair type, method and retwist frequency
 * move these boundaries by months in either direction.
 */
export const LOC_STAGES = ['Starter', 'Budding', 'Teen', 'Mature', 'Rooted'] as const
export type LocStage = (typeof LOC_STAGES)[number]

/**
 * Coil pattern — the natural *shape* of a strand, and nothing else.
 *
 * AfroCoils is written for Type 4 hair, so only the three Type 4
 * patterns are offered; the letter is how tight the coil is, A being
 * the loosest. Types 1 to 3 were removed on the owner's instruction —
 * nothing in the app is written for them, and offering them implied
 * otherwise. `migrate` in storage.ts clears any older answer outside
 * this list. (The field keeps its stored name, `curlPattern`, so no
 * profile has to be rewritten.)
 *
 * This is not `HairTexture`, which is how wide a single fibre is, and
 * not `Density`, which is how many fibres there are. All three are
 * independent: fine 4C and coarse 4C want opposite products.
 */
export const CURL_PATTERNS = ['4A', '4B', '4C'] as const

/**
 * The family, in the words the profile pickers and the quiz use.
 *
 * Held here rather than written out per screen because three surfaces
 * describe it and a fourth wording would be a fourth thing to keep
 * true.
 */
export const CURL_FAMILIES = [
  {
    digit: '4',
    name: 'Coily',
    summary: 'Tight coils or zig-zag patterns, with significant shrinkage.',
  },
] as const

/**
 * Hair texture — strictly how thick or wide a single fibre is.
 *
 * Fine strands have a very small diameter and feel soft or thin, and
 * heavy products weigh them down. Medium strands are thicker than fine
 * without being heavy, and hold volume and flexibility. Coarse strands
 * have a large diameter, feel thick or wiry, and often need heavier
 * products to hold on to moisture.
 *
 * Was called `strandWidth` until the terminology was settled; see
 * `migrate` in storage.ts, which carries the old key forward.
 */
export const HAIR_TEXTURES = ['Fine', 'Medium', 'Coarse'] as const

export const POROSITY_LEVELS = ['Low', 'Medium', 'High'] as const
/** How *many* strands are on the head. Orthogonal to texture. */
export const DENSITIES = ['Low', 'Medium', 'High'] as const
export const SCALP_CONDITIONS = ['Balanced', 'Dry', 'Oily', 'Sensitive', 'Flaky'] as const

export type CurlPattern = (typeof CURL_PATTERNS)[number]
export type PorosityLevel = (typeof POROSITY_LEVELS)[number]
export type Density = (typeof DENSITIES)[number]
export type HairTexture = (typeof HAIR_TEXTURES)[number]
export type ScalpCondition = (typeof SCALP_CONDITIONS)[number]

/**
 * Scalp concerns, as many as apply. `scalpCondition` is the overall
 * picture the product shelf and Ask read; this is the detail under it,
 * because an itchy scalp that also flakes is two things to know, not
 * one category to squeeze into. Asked by Hair Discovery, edited on the
 * profile, ranks and filters nothing.
 */
export const SCALP_CONCERNS = ['Itching', 'Dryness', 'Oiliness', 'Flaking', 'Tenderness'] as const
export type ScalpConcern = (typeof SCALP_CONCERNS)[number]

/** The family digit of a pattern — '4A' is a '4'. */
export function curlFamily(pattern: CurlPattern): string {
  return pattern[0]
}

/** The family a pattern belongs to, for copy that names it. */
export function curlFamilyOf(pattern: CurlPattern): (typeof CURL_FAMILIES)[number] | undefined {
  return CURL_FAMILIES.find((family) => family.digit === curlFamily(pattern))
}

/** How a pattern is written on screen. Each value is already a readable code. */
export function curlPatternLabel(pattern: CurlPattern): string {
  return pattern
}

export interface HairIdentity {
  /** Undefined means the user has not chosen yet; treat as loose for safety. */
  hairType?: HairType
  /**
   * The shape of a strand — 4A, 4B or 4C. When more than one pattern
   * grows on the head, this is the one that covers most of it, and it is
   * the only one anything reads.
   */
  curlPattern?: CurlPattern
  /**
   * Every pattern the user sees on their head, when it is more than one
   * (a 4A crown over a 4C nape is common). Display only; `curlPattern`
   * stays the single answer the rest of the app branches on.
   */
  curlPatterns?: CurlPattern[]
  porosity?: PorosityLevel
  /** How many strands there are. */
  density?: Density
  /** How wide one strand is. Independent of density and of coil pattern. */
  texture?: HairTexture
  scalpCondition?: ScalpCondition
  scalpConcerns?: ScalpConcern[]

  /* Loc tier — only meaningful when hairType is 'Locs'. Kept rather than
     cleared when someone switches back to loose, so a person who takes
     locs down and re-locs later does not lose their start date. */
  locType?: LocType
  locMethod?: LocMethod
  /** User's own answer. Overrides the estimate derived from locStartISO. */
  locStage?: LocStage
  /** ISO date the locs were installed. Drives the stage estimate and age. */
  locStartISO?: string
}

/**
 * Coil pattern still matters with locs — it decides how fast they bud and
 * how much they shrink — but nothing else loose-specific does. This is the
 * list the completeness meter and the profile screen ask for, per type.
 */
export function identityFieldsFor(hairType: HairType | undefined): (keyof HairIdentity)[] {
  const shared: (keyof HairIdentity)[] = [
    'curlPattern',
    'porosity',
    'density',
    'texture',
    'scalpCondition',
  ]
  return hairType === 'Locs'
    ? [...shared, 'locType', 'locMethod', 'locStartISO']
    : shared
}

/**
 * Whether one of those fields has been answered.
 *
 * One rule for the meter, the profile's "still to add" list and Hair
 * Discovery. The scalp step takes an overall condition *or* the things
 * noticed, so someone who ticked "Itching, Flaking" has answered it:
 * counting only `scalpCondition` left the meter stuck below 100% beside
 * a row that showed the answer.
 */
export function identityAnswered(identity: HairIdentity, field: keyof HairIdentity): boolean {
  if (identity[field] !== undefined) return true
  return field === 'scalpCondition' && (identity.scalpConcerns?.length ?? 0) > 0
}

/* ------------------------------------------------------------------ *
 * Bio tier — who is asking
 *
 * Separate from identity because none of it is a property of the hair.
 * Name and photo are display only; climate and hard water are read by
 * the product shelf and the guides, because humidity, dry heat and
 * limescale change what actually works often enough that advice given
 * without them is advice given blind. None of it leaves the device —
 * there is nowhere for it to go.
 * ------------------------------------------------------------------ */

/**
 * Climate bands, not countries.
 *
 * Four coarse buckets rather than a location lookup: what matters to
 * hair is ambient humidity and temperature, and a city name would need a
 * geocoder and a weather API to become useful. It is also the difference
 * between storing a climate band and storing where somebody lives.
 */
export const CLIMATES = [
  'Humid / tropical',
  'Dry / arid',
  'Cold / low humidity',
  'Temperate',
] as const
export type Climate = (typeof CLIMATES)[number]

export interface HairBio {
  /** Display name. Shown in the app bar and nowhere else. */
  name?: string
  /**
   * Filename of the avatar, resolved through lib/photos.ts. A filename
   * and not the bytes, for the same reason MyStyle.photos is: the
   * profile document is read whole on launch and rewritten on every
   * edit.
   */
  photo?: string
  climate?: Climate
  /**
   * Orthogonal to climate rather than one of its values — hard water is
   * a plumbing fact, and someone in a humid city can have it too. Kept
   * separate so a user is not made to choose between the two.
   */
  hardWater?: boolean
}

/** State tier — true this week, not next. */
export const BALANCE_STATES = ['Needs protein', 'Balanced', 'Needs moisture'] as const
export type BalanceState = (typeof BALANCE_STATES)[number]

/**
 * How the hair is doing right now, in Hair Discovery's four pictures.
 * State rather than identity: it is meant to change, and it is the one
 * answer worth re-asking as it goes stale.
 */
export const HAIR_CONDITIONS = ['Healthy', 'Dry', 'Damaged', 'Breakage-prone'] as const
export type HairCondition = (typeof HAIR_CONDITIONS)[number]

/**
 * What the user is fighting with, as many as apply. Tangling and split
 * ends are loose-hair problems — a loc is never detangled and has no
 * ends to trim in that sense — so `hairConcernsFor` leaves them out for
 * locs, the same hard fork as everywhere else.
 */
export const HAIR_CONCERNS = [
  'Breakage',
  'Dryness',
  'Tangling',
  'Shedding',
  'Split ends',
  'Length retention',
] as const
export type HairConcern = (typeof HAIR_CONCERNS)[number]

const LOOSE_ONLY_CONCERNS: readonly HairConcern[] = ['Tangling', 'Split ends']

/**
 * Ends that need protecting: breakage, damage, split ends or length that
 * will not stay. Read by `rankStyles` (protective and low-manipulation
 * styles move up) and `rankProducts` (deep treatments move up). Ranks
 * only, never excludes.
 */
export function fragileEnds(condition?: HairCondition, concerns?: readonly HairConcern[]): boolean {
  return (
    condition === 'Damaged' ||
    condition === 'Breakage-prone' ||
    (concerns ?? []).some((c) => c === 'Breakage' || c === 'Split ends' || c === 'Length retention')
  )
}

/** Dry hair, by the overall answer or the concern. Moves moisture products up. */
export function feelsDry(condition?: HairCondition, concerns?: readonly HairConcern[]): boolean {
  return condition === 'Dry' || (concerns ?? []).includes('Dryness')
}

/**
 * The Hair Discovery answers that rank styles and products beyond the
 * core traits each screen already passes. One function so every list —
 * Styles, the recommendations, Quick Hairstyle, a style's page, the
 * product shelf and Ask — reads the same answers.
 */
export function discoveryRanking(identity: HairIdentity, state: HairState) {
  return {
    curlPatterns: identity.curlPatterns,
    texture: identity.texture,
    scalpConcerns: identity.scalpConcerns,
    condition: state.condition,
    concerns: state.concerns,
  }
}

export function hairConcernsFor(hairType: HairType | undefined): readonly HairConcern[] {
  return hairType === 'Locs'
    ? HAIR_CONCERNS.filter((c) => !LOOSE_ONLY_CONCERNS.includes(c))
    : HAIR_CONCERNS
}

export interface HairState {
  /** Hair Discovery's last answer. See `HAIR_CONDITIONS`. */
  condition?: HairCondition
  concerns?: HairConcern[]
  balance?: BalanceState
  /** ISO date of the last wash day. Drives "how dirty is this hair" inference. */
  lastWashISO?: string
  protectiveStyle?: { name: string; installedISO: string }
}

/**
 * Preference tier — standing constraints.
 *
 * The `hard` ones exclude rather than rank: a style tagged `avoid:
 * heatlessOnly` is dropped from the library for someone who set it, not
 * shown greyed out and not merely sorted downwards. A user who has said
 * "heatless only" must never be handed a blow-dry, and a lower position
 * in a list is not a guarantee. See `styleExclusion` in
 * content/styles.ts, which is the one place that decision is made.
 */
export interface CarePreferences {
  heatlessOnly: boolean
  siliconeFree: boolean
  proteinSensitive: boolean
  protectiveBias: boolean
  lowManipulation: boolean
}

export const PREFERENCE_LABELS: Record<keyof CarePreferences, string> = {
  heatlessOnly: 'Heatless methods only',
  siliconeFree: 'Silicone-free products',
  proteinSensitive: 'Protein-sensitive',
  protectiveBias: 'Prefer protective styles',
  lowManipulation: 'Low manipulation',
}

/**
 * Which preferences exclude and which only rank. Named lists rather
 * than "the first three", so the profile can draw them as two groups
 * ("Strict rules" / "Preferences") and Docs and Ask can say which is which
 * without counting. `styleExclusion` in content/styles.ts is what makes
 * the first list true.
 */
export const ENFORCED_PREFERENCES = ['heatlessOnly', 'siliconeFree', 'proteinSensitive'] as const satisfies readonly (keyof CarePreferences)[]
export const RANKED_PREFERENCES = ['protectiveBias', 'lowManipulation'] as const satisfies readonly (keyof CarePreferences)[]

export interface ShelfProduct {
  id: string
  name: string
  /** Free text: "Moisture base", "Seals the leave-in". */
  role: string
  inUse: boolean
}

/**
 * Outcome tier — observed results.
 *
 * Lengths are stored canonically in inches and converted at the edges;
 * `lengthUnit` is a display preference only. Storing in the displayed
 * unit would mean rewriting every historical row when the user switches,
 * and repeated switches would accumulate rounding drift.
 */
export const LENGTH_UNITS = ['in', 'cm'] as const
export type LengthUnit = (typeof LENGTH_UNITS)[number]

export const SECTIONS = ['nape', 'crown', 'sides', 'front'] as const
export type Section = (typeof SECTIONS)[number]

export interface LengthCheck {
  id: string
  dateISO: string
  /** Always inches, regardless of `lengthUnit`. */
  overall: number
  sections?: Partial<Record<Section, number>>
  /**
   * Cut off since the previous check, always inches. Added back before
   * the trend is fitted, so a trim is never read as breakage. Optional,
   * so older checks need no migration — absent means none was logged.
   */
  trimmedInches?: number
  note?: string
}

/**
 * Coarse length bands, derived rather than asked.
 *
 * Length is the first thing the style library's source material sorts
 * on, and for a real reason: a bun made out of your own hair needs
 * enough of it, and the entries that assume otherwise say so outright
 * ("if you have short hair, use an afro bun for the tip"). So it is
 * worth ranking on — but not worth another picker on the profile
 * screen, because the Growth tab is already recording length in inches.
 * The band comes from the most recent length check; see
 * `deriveLengthBand` in lib/growth.ts.
 *
 * The boundaries are the app's own milestone landmarks (neck at 8",
 * armpit at 16") rather than new numbers, and they are stretched
 * inches. Where any given head falls is arguable — shrinkage alone
 * moves it by half — which is exactly why length ranks a style down
 * rather than excluding it the way hair type does.
 */
export const LENGTH_BANDS = ['Short', 'Medium', 'Long'] as const
export type LengthBand = (typeof LENGTH_BANDS)[number]

/* ------------------------------------------------------------------ *
 * The user's own styles
 *
 * Distinct from the STYLES library in content/styles.ts: that is
 * editorial technique, this is "what I actually wore, and what it looked
 * like". Photos are stored as filenames only — the profile document is
 * read whole on every launch and written on every edit, so inlining
 * base64 images would grow it without bound and eventually exceed what
 * SharedPreferences will hold. The bytes live on disk via
 * lib/photos.ts; this holds the pointers.
 * ------------------------------------------------------------------ */

/**
 * Shared style vocabulary.
 *
 * Lives here rather than in content/styles.ts because `MyStyle` is part
 * of the persisted profile and the library re-exports it, so both sides
 * of the app categorise a style the same way.
 */
export const STYLE_CATEGORIES = [
  'Protective',
  'Wash Day',
  'Quick',
  'Stretched',
  'Defined',
  'Maintenance',
] as const
export type StyleCategory = (typeof STYLE_CATEGORIES)[number]

/**
 * Lives here rather than inline on `Style` because a community
 * submission has to offer the same three choices, and two copies of this
 * list would drift the moment either side gained a fourth.
 */
export const STYLE_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const
export type StyleDifficulty = (typeof STYLE_DIFFICULTIES)[number]

export interface MyStyle {
  id: string
  name: string
  category?: StyleCategory
  /** How long it took this user, which is the number that matters to them. */
  minutes?: number
  notes?: string
  /** Filenames under the app photo directory. Never data URIs — see above. */
  photos: string[]
  /** Every date worn, oldest first. Feeds the calendar and "worn N times". */
  wornISO: string[]
  favourite: boolean
  createdISO: string
}

/** A user photo is capped so one style cannot dominate on-device storage. */
export const MAX_PHOTOS_PER_STYLE = 6

/* ------------------------------------------------------------------ *
 * Community submissions
 *
 * The whole style library is contributed content, so the app needs a
 * way in. This is that: a name, a description, photographs and a credit
 * line — short on purpose, because a long form is a form nobody finishes.
 * The reviewer who reads it writes up whatever the library entry still
 * needs. Older submissions may also carry steps, kit and occasions; the
 * fields stay so those still read and still send.
 *
 * Deliberately a *separate* record from `MyStyle` rather than a flag on
 * it. `MyStyle` is a private diary of what someone wore, phrased for an
 * audience of one ("Sunday twists"); a submission is public, edited, and
 * has to stand on its own for a stranger following it in a mirror. It
 * also has to be able to outlive the diary entry it was seeded from, and
 * to carry things the diary has no business holding — how the
 * contributor wants to be credited, and their confirmation that the
 * photographs are theirs to give.
 *
 * Photos are filenames, for the same reason `MyStyle.photos` are: the
 * profile document is read whole on launch and rewritten on every edit.
 * ------------------------------------------------------------------ */

/**
 * Where a submission has got to.
 *
 * `Queued` is the honest end of the road today — there is no community
 * service to send to, so a submission waits on the device and the screen
 * says exactly that. `Sent` exists so that wiring one up later is a
 * status transition rather than a schema change.
 */
export const SUBMISSION_STATUSES = ['Queued', 'Sent'] as const
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number]

export interface StyleSubmission {
  id: string
  name: string
  /** No longer asked. Kept for submissions queued before the form was cut down. */
  category?: StyleCategory
  /**
   * Which hair this is for. Asked rather than inferred from the
   * submitter's own profile: people submit styles they have done on
   * other people, and getting this wrong is the one error in the library
   * that damages hair rather than merely wasting an afternoon.
   */
  hairType: HairType
  minutes?: number
  difficulty?: StyleDifficulty
  /** The contributor's description of the style. Required on new submissions. */
  note?: string
  occasions: Occasion[]
  needs: string[]
  steps: string[]
  /** Filenames under the app photo directory. Never data URIs. */
  photos: string[]
  /** How the contributor wants to be named. Blank means anonymous. */
  credit?: string
  /**
   * The contributor confirming the photographs are theirs to give.
   *
   * A required checkbox rather than fine print, and stored with the
   * submission rather than checked and forgotten, because the library
   * has already been burnt once by images that turned out to be somebody
   * else's: see src/assets/images/README.md.
   */
  rightsConfirmed: boolean
  status: SubmissionStatus
  createdISO: string
}

/** Four photos, matching the four angles a library entry can show. */
export const MAX_PHOTOS_PER_SUBMISSION = 4

/* ------------------------------------------------------------------ *
 * Care calendar
 *
 * Two halves that must not be conflated: `CareEvent` is what happened
 * (immutable history, drives streaks and the growth correlation), and
 * `CareSchedule` is what should happen (a cadence, from which the next
 * due date is derived). Storing a "next due" date instead of a cadence
 * would go stale the moment the user did the thing early or late.
 * ------------------------------------------------------------------ */

export const CARE_EVENT_TYPES = [
  'Wash day',
  'Deep condition',
  'Protein treatment',
  'Clarify',
  'Scalp treatment',
  'Retwist',
  'Trim',
  'Style installed',
  'Style taken down',
  'Length check',
  'Other',
] as const
export type CareEventType = (typeof CARE_EVENT_TYPES)[number]

/** Event types that only make sense for one hair type. */
export const LOC_ONLY_EVENTS: CareEventType[] = ['Retwist']
export const LOOSE_ONLY_EVENTS: CareEventType[] = ['Protein treatment']

export interface CareEvent {
  id: string
  type: CareEventType
  /**
   * Calendar day as `YYYY-MM-DD`, not a timestamp.
   *
   * These are day-grain records. A timestamp would render on the wrong
   * square for anyone whose local midnight is on the far side of UTC,
   * and "did I wash on the 3rd" is the only question this answers.
   */
  date: string
  note?: string
  createdISO: string
}

export interface CareSchedule {
  type: CareEventType
  /** Cadence in days. The next due date is derived from the last event. */
  everyDays: number
  enabled: boolean
  /** Whether to fire a device notification when it comes due. */
  reminder: boolean
  /** Local `HH:mm` to fire at. Morning by default — routines are planned, not sprung. */
  reminderTime: string
}

/**
 * Starting cadences, per hair type.
 *
 * Deliberately conservative and fully user-editable: wash frequency is
 * the single most argued-about number in natural hair care, and the app
 * has no business being confident about it. These are a starting point
 * that the user overrides, not a prescription.
 */
export function defaultSchedules(hairType: HairType | undefined): CareSchedule[] {
  const base = (type: CareEventType, everyDays: number, enabled = true): CareSchedule => ({
    type,
    everyDays,
    enabled,
    reminder: false,
    reminderTime: '09:00',
  })

  if (hairType === 'Locs') {
    return [
      base('Wash day', 10),
      base('Retwist', 42),
      base('Deep condition', 30),
      base('Clarify', 90, false),
      base('Scalp treatment', 14, false),
      base('Length check', 90),
    ]
  }

  return [
    base('Wash day', 7),
    base('Deep condition', 14),
    base('Protein treatment', 42, false),
    base('Clarify', 60, false),
    base('Scalp treatment', 14, false),
    base('Trim', 120, false),
    base('Length check', 90),
  ]
}

/* ------------------------------------------------------------------ *
 * App updates
 *
 * The app is sideloaded from the landing site, so nothing tells an
 * installed copy that a newer one exists. `latest.json` names the newest
 * APK and the newest pushed bundle; it is written from site/release.json
 * and published to the public `releases` bucket in Supabase Storage
 * (scripts/lib/release-manifest.mjs), and the app reads it on open — see
 * src/lib/updates.ts. Declared here because both sides import it.
 * ------------------------------------------------------------------ */

/** `latest.json`, as the landing site publishes it. */
export interface UpdateManifest {
  version: string
  /** Android's versionCode. The comparison is on this, never on `version`. */
  versionCode: number
  minSdk: number
  /** "7.0", "12L" — the Android release `minSdk` corresponds to. */
  minAndroid: string
  bytes: number
  sha256: string
  /** `YYYY-MM-DD`, local to the machine that built it. */
  released: string
  /** The APK. Relative URLs resolve against the manifest's own URL. */
  url: string
  /** The download section of the site, for the checksum and the steps. */
  page: string
  /** What changed, one line each. Optional: a release may say nothing. */
  notes: string[]
  /**
   * The newest pushed update to the app's screens and content — its web
   * bundle — swapped in without reinstalling. Absent until the first one
   * is published with `npm run ota:publish`.
   */
  bundle?: BundleRelease
  /**
   * The kill switch. Absent, or both numbers 0: nothing is retired. Set
   * with `npm run release:floor`, any time, without a release.
   */
  floor?: ReleaseFloor
}

/**
 * The oldest copy still allowed to run.
 *
 * A copy running a pushed update below `bundle`, or an APK below
 * `versionCode`, stops at one screen that offers the update and nothing
 * else (`RetiredGate`). It reaches a phone two ways, so neither the
 * update-check switch on About nor a signed-out phone is a way round it:
 * in `latest.json` (the update check), and in every membership answer
 * (`MembershipResponse.floor`, which the server reads from the same
 * latest.json). Either way the phone only *receives* two numbers and
 * compares them with its own; it sends nothing it did not send before.
 *
 * Only copies that carry this code obey it — update 11 and the APK built
 * with it, onward. Nothing can retire an older copy from outside.
 */
export interface ReleaseFloor {
  bundle: number
  versionCode: number
}

/** A floor from JSON, or undefined if it is not one. Bad numbers read as 0, which retires nothing. */
export function parseFloor(value: unknown): ReleaseFloor | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const f = value as Record<string, unknown>
  const whole = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0)
  return { bundle: whole(f.bundle), versionCode: whole(f.versionCode) }
}

/**
 * One pushed update: a zip of `dist/`, the same HTML, JS and CSS the APK
 * carries, built from newer source.
 *
 * It changes only what the WebView loads. The APK's versionCode, package
 * id, signature, permissions and plugins stay exactly as installed, which
 * is why a change to any of those still needs a new APK — and why
 * `minVersionCode` exists: a bundle is built against the native plugins
 * of the APK published when it was made, and is never offered to an
 * older one.
 */
export interface BundleRelease {
  /** Increases by one per push. The running bundle's own code is `__BUNDLE_CODE__`. */
  code: number
  /** The oldest APK versionCode this bundle runs on. */
  minVersionCode: number
  bytes: number
  /** Of the zip. Verified by the updater before the bundle is unpacked. */
  sha256: string
  /** `YYYY-MM-DD`, local to the machine that published it. */
  released: string
  /** The zip. Relative URLs resolve against the manifest's own URL. */
  url: string
  notes: string[]
}

/** The user's side of update checks. Lives on the profile so it survives restarts. */
export interface UpdateSettings {
  /** Check on open and on return. On by default; switched off on About. */
  check: boolean
  /** A version the user said "Not now" to, so it does not ask again. */
  dismissedVersionCode?: number
  /** The same, for a pushed update (`BundleRelease.code`). */
  dismissedBundleCode?: number
  /**
   * The last `ReleaseFloor` this phone was told, kept so a retired copy
   * stays retired with no signal. Absent: none. Replaced by whatever the
   * next answer says, so lowering the floor releases the phone again.
   */
  floor?: ReleaseFloor
}

/* ------------------------------------------------------------------ *
 * Membership
 *
 * Every feature is for paying members (decided 2026-11-05). A member is
 * an email address: it is confirmed with a six-digit code sent from
 * no-reply@afrocoils.app, tried free for three days, paid for as a
 * Paystack subscription on one of three plans (monthly, six months, a
 * year), and recorded in the `members` table (migration 0005). The `auth`
 * function issues a signed token for a confirmed address and answers
 * how long that address is paid up to; the `billing` function starts a
 * checkout and receives Paystack's webhook. Both import these types, so
 * a shape change fails typecheck on whichever side forgot.
 *
 * The phone keeps the answer — `Membership` on the profile — so the app
 * works with no signal for as long as the membership is paid, and asks
 * again when it has signal (`lib/membership.ts`).
 * ------------------------------------------------------------------ */

/**
 * Paystack's subscription states, plus `none` for an address that has
 * never subscribed. `non-renewing` still has access until `paidUntil`;
 * `attention` is a failed renewal Paystack is retrying.
 */
export const MEMBER_STATUSES = ['active', 'non-renewing', 'attention', 'cancelled', 'none'] as const
export type MemberStatus = (typeof MEMBER_STATUSES)[number]

/**
 * Days of access past `paidUntil`. Paystack charges on the renewal date
 * and can take a day or two to retry a failed card; nobody should be
 * locked out of their own routine by that. Server and phone use the same
 * number.
 */
export const MEMBERSHIP_GRACE_DAYS = 3

/**
 * How close to the end of a paid period a card plan can be bought.
 *
 * A card plan runs from the day it is paid (`recordCharge`), so one
 * bought while paid time is still running adds nothing for those days:
 * with six months left on a transfer plan, a monthly card charge bought
 * nothing at all. Checkout is refused, on both sides, until the paid
 * period is within this many days of ending. Nobody is locked out by
 * waiting, because the grace days keep the app open past the end, and
 * a bank transfer, which adds on, can be sent at any time.
 */
export const CARD_EARLY_DAYS = 1

/** Whether a card plan bought at `now` would overlap paid time that is still running. */
export function cardTooEarly(paidUntilISO: string | null | undefined, now: Date = new Date()): boolean {
  if (!paidUntilISO) return false
  const until = Date.parse(paidUntilISO)
  return Number.isFinite(until) && until - now.getTime() > CARD_EARLY_DAYS * 86_400_000
}

/** Whether a paid-until date still opens the app at `now`. The paid half of the rule, on both sides. */
export function membershipOpen(paidUntilISO: string | null | undefined, now: Date = new Date()): boolean {
  if (!paidUntilISO) return false
  const until = Date.parse(paidUntilISO)
  if (!Number.isFinite(until)) return false
  return now.getTime() < until + MEMBERSHIP_GRACE_DAYS * 86_400_000
}

/**
 * The free trial: three days, once per person, no card. Started from
 * the join screen (`billing/trial`), never on its own by signing in, so
 * confirming an email does not spend it. Unlike a paid period it has no
 * grace days: the trial ends when it says it ends.
 */
export const TRIAL_DAYS = 3

/** Whether a trial end still opens the app at `now`. */
export function trialOpen(trialEndsISO: string | null | undefined, now: Date = new Date()): boolean {
  if (!trialEndsISO) return false
  const until = Date.parse(trialEndsISO)
  return Number.isFinite(until) && now.getTime() < until
}

/** The whole access rule, on both sides: paid up (with grace), or inside the trial. */
export function accessOpen(
  m: { paidUntilISO: string | null | undefined; trialEndsISO?: string | null },
  now: Date = new Date(),
): boolean {
  return membershipOpen(m.paidUntilISO, now) || trialOpen(m.trialEndsISO, now)
}

/**
 * The three plans. Each is its own Paystack plan, named by a secret
 * (`PAYSTACK_PLAN_MONTHLY`, `…_BIANNUAL`, `…_ANNUAL`), and each renews
 * at its own interval until cancelled. What they cost is the Paystack
 * plan's amount, never a number here: changing a price is a dashboard
 * edit, not a release. A plan whose secret is unset is simply not
 * offered.
 */
export const PLAN_IDS = ['monthly', 'biannual', 'annual'] as const
export type PlanId = (typeof PLAN_IDS)[number]

export const PLANS: Record<PlanId, { label: string; months: number; duration: string }> = {
  monthly: { label: 'Monthly', months: 1, duration: '1 month' },
  biannual: { label: '6 Months', months: 6, duration: '6 months' },
  annual: { label: 'Annual', months: 12, duration: '12 months' },
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === 'string' && (PLAN_IDS as readonly string[]).includes(value)
}

/** "₦7,500" from kobo. Shared so the phone and the reminder emails write a price the same way. */
export function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100)
}

/** One plan as the join screen offers it. `amount` is in kobo. */
export interface PlanOffer {
  id: PlanId
  amount: number
  currency: string
  /** Bank transfer: the price before a promotion, when one lowered `amount`. */
  fullAmount?: number
  /**
   * Card: the promotional first payment, when a promotion covers this
   * plan. `amount` stays the price it renews at, so a phone that predates
   * this field shows the full price and is charged less, never more.
   */
  firstAmount?: number
}

/**
 * A promotion: a percentage off, set on the admin site
 * (`transfer_settings`, migrations 0011 and 0012) and running between
 * two times. It always takes the percentage off bank-transfer prices.
 * With `card`, card checkout takes it off the *first* payment too: that
 * payment is a one-off charge, and the subscription that follows renews
 * at the plan's full price (`_shared/membership.ts`).
 */
export interface Promo {
  name: string
  percentOff: number
  /** The plans it applies to. */
  plans: PlanId[]
  endsISO: string
  /** Whether card checkout takes it off the first payment. Absent: transfer only (older servers). */
  card?: boolean
  /** Whether bank transfer is on to take it. Absent: yes (older servers, which only had that). */
  transfer?: boolean
}

export const PROMO_MAX_PERCENT = 90

/**
 * A price with `percentOff` taken off, rounded to a whole naira (people
 * type a transfer amount by hand) and never below one. The server
 * decides what is owed with this; the phone only shows it.
 */
export function promoPrice(amount: number, percentOff: number): number {
  return Math.max(100, Math.round((amount * (100 - percentOff)) / 10_000) * 100)
}

/** The longest style name and credit the submissions route keeps; the form holds to the same. */
export const SUBMISSION_NAME_MAX = 80
export const SUBMISSION_CREDIT_MAX = 60

/** What the phone remembers about its member. Absent: signed out. */
export interface Membership {
  email: string
  /** Fifteen-minute access token from the `auth` function. Proves the address was confirmed; carries no payment state. */
  token: string
  /**
   * Swapped for a new pair by `auth/refresh`, and replaced each time.
   * Absent on a profile from before server sessions: the token is then a
   * legacy one, exchanged for a session the next time the phone is online.
   */
  refresh?: string
  /** When `token` runs out. */
  tokenExpISO?: string
  status: MemberStatus
  /** The end of the paid period, from the server. Null: never paid. */
  paidUntilISO: string | null
  /** The plan last paid for. Null: never paid, or access given by hand. */
  plan: PlanId | null
  /** When the current paid period began (the last charge). */
  periodStartISO: string | null
  /** When the free trial ends or ended. Null: never started. */
  trialEndsISO: string | null
  /** Whether a Paystack subscription will charge again by itself. */
  renews: boolean
  /**
   * Whether there is a Paystack card subscription to manage. Absent on
   * answers from before the field existed; a plan paid by bank transfer
   * has none, and "Manage or cancel" has nothing to open for it.
   */
  card?: boolean
  /** When the server last answered. */
  checkedISO: string
}

export type CodePurpose = 'member' | 'admin'

/** POST auth/request-code. Always answers 204, member or not, so it says nothing about who is one. */
export interface RequestCodeRequest {
  email: string
  purpose: CodePurpose
}

/** POST auth/verify. */
export interface VerifyCodeRequest {
  email: string
  code: string
  purpose: CodePurpose
}

/**
 * A server session's tokens (`supabase/functions/_shared/token.ts`):
 * a fifteen-minute access token, and the refresh token that replaces it,
 * itself replaced on every use. Signing out (`auth/logout`) ends the
 * session on the server.
 */
export interface SessionTokens {
  token: string
  refresh: string
  tokenExpISO: string
  /** When the session itself ends: 180 idle days for a member, twelve hours for an admin. */
  sessionExpISO: string
}

/** POST auth/refresh: a refresh token, or (members, until early 2027) a token from before sessions. */
export interface RefreshRequest {
  refresh?: string
  legacy?: string
  purpose: CodePurpose
}

/** POST auth/logout. The refresh token names the session to end. */
export interface LogoutRequest {
  refresh: string
}

/** A plan as Paystack holds it. `amount` is in the currency's minor unit (kobo). */
export interface PlanPrice {
  amount: number
  currency: string
  interval: string
}

/**
 * auth/verify, auth/status and billing/trial for a member. `auth/verify`
 * carries a new session's tokens; the others echo the access token they
 * were sent and leave `refresh` out.
 */
export interface MembershipResponse extends Partial<Omit<SessionTokens, 'token'>> {
  email: string
  token: string
  status: MemberStatus
  paidUntilISO: string | null
  plan?: PlanId | null
  periodStartISO?: string | null
  trialEndsISO?: string | null
  /** A Paystack subscription that will charge again by itself. */
  renews?: boolean
  /** Whether a Paystack card subscription exists, renewing or not: what "Manage or cancel" opens. */
  card?: boolean
  /** Whether this address can still start its free trial. */
  trialAvailable?: boolean
  /**
   * The monthly plan's price, for phones on bundles from before the
   * three plans (update 10 and earlier). Newer phones read `plans`.
   */
  price?: PlanPrice | null
  /** Present when a plan can be chosen: the plans on offer, cheapest period first. */
  plans?: PlanOffer[] | null
  /** A promotion running on bank-transfer prices, when a plan can be chosen. */
  promo?: Promo | null
  /** The kill switch, as latest.json has it. Absent when the server could not read it: keep the last one. */
  floor?: ReleaseFloor
}

/** POST billing/checkout. Absent `plan` is monthly, which is what older phones send. */
export interface CheckoutRequest {
  plan?: PlanId
}

/** auth/verify for an admin, and auth/refresh for either. */
export interface AdminSessionResponse extends SessionTokens {
  email: string
}

/**
 * The link that brings a member back into the app after paying:
 * `afrocoils://joined`. The Android manifest declares it, the billing
 * function's `return` route sends the browser to it, and the app treats
 * being opened by it as the moment to check the membership. It carries
 * nothing.
 */
export const RETURN_SCHEME = 'afrocoils'
export const RETURN_HOST = 'joined'
export const APP_PACKAGE = 'com.afrocoils.app'

/** POST billing/checkout and billing/manage (Bearer token): a Paystack page to open in the browser. */
export interface BillingLinkResponse {
  url: string
}

/* ------------------------------------------------------------------ *
 * Paying by bank transfer (added 2026-11-20)
 *
 * The member pays into the company account from their own bank, then
 * sends a screenshot of the receipt (`billing/transfer`). A person
 * checks it against the bank statement on the admin site; approving
 * opens the plan and emails the member, rejecting emails the reason.
 * The receipt is checked and rebuilt by `scanJpeg` and kept in a
 * private bucket, never in the database, and deleted 90 days after the
 * decision. The bank account and the prices are set on the admin site.
 * ------------------------------------------------------------------ */

export const TRANSFER_STATUSES = ['Pending', 'Approved', 'Rejected'] as const
export type TransferStatus = (typeof TRANSFER_STATUSES)[number]

/** The receipt's byte ceiling, the same as a style photograph's. */
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024
/** How far back a transfer can have been made. Older than this is a support email, not a form. */
export const TRANSFER_MAX_AGE_DAYS = 30
/** Receipt images are deleted this many days after the decision. */
export const RECEIPT_KEEP_DAYS = 90

/** The name on the account paid from: letters (any script), spaces and . ' - only. */
export const SENDER_NAME_PATTERN = /^[\p{L}][\p{L} .'-]{1,79}$/u
/** The bank's reference or session id, as the receipt prints it. */
export const BANK_REFERENCE_PATTERN = /^[A-Za-z0-9 /_-]{1,60}$/

/** Collapse runs of whitespace and trim: what both sides validate. */
export function tidyText(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

/** `YYYY-MM-DD` that is a real calendar day. */
export function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/**
 * Whether `paidOn` is a day a transfer could have been made: not after
 * `today` (allowing a day for time zones) and not more than
 * `TRANSFER_MAX_AGE_DAYS` before it.
 */
export function plausiblePaidOn(paidOn: string, today: Date = new Date()): boolean {
  if (!isDayKey(paidOn)) return false
  const at = Date.parse(`${paidOn}T00:00:00Z`)
  const now = today.getTime()
  return at <= now + 86_400_000 && at >= now - (TRANSFER_MAX_AGE_DAYS + 1) * 86_400_000
}

/** The account to pay into. */
export interface BankAccount {
  bankName: string
  accountName: string
  accountNumber: string
}

/** One transfer as its member sees it. */
export interface TransferSummary {
  id: string
  plan: PlanId
  amount: number
  currency: string
  status: TransferStatus
  submittedISO: string
  reviewedISO: string | null
  /** Why it was rejected, written by the reviewer. Only on a rejection. */
  note: string | null
}

/** POST billing/transfer-info (Bearer token). */
export interface TransferInfoResponse {
  /** Null: paying by transfer is switched off, or no account is set. */
  account: BankAccount | null
  /** The plans that can be paid by transfer, at their transfer price (a promotion already taken off). */
  plans: PlanOffer[]
  /** The promotion running, if any. */
  promo?: Promo | null
  /** This member's most recent transfer, if any. */
  latest: TransferSummary | null
}

/** POST billing/transfer (Bearer token). Every field is checked again on the server. */
export interface TransferRequest {
  /** The phone's id for this submission, so a retry is not a second one. */
  clientId: string
  plan: PlanId
  /** The name on the account the money came from. */
  senderName: string
  /** `YYYY-MM-DD`, the day the transfer was made. */
  paidOn: string
  /** The bank's reference or session id, if the receipt shows one. */
  bankReference?: string
  /** The receipt screenshot, JPEG, base64. */
  receiptBase64: string
}

/** The persisted document. Versioned so migrations stay mechanical. */
export const PROFILE_VERSION = 12

export interface HairProfile {
  version: number
  /** Name, photo and climate. None of it leaves the device. */
  bio: HairBio
  identity: HairIdentity
  state: HairState
  preferences: CarePreferences
  shelf: ShelfProduct[]
  lengthUnit: LengthUnit
  lengthChecks: LengthCheck[]
  savedStyles: string[]
  /** Product ids from content/products.ts the user has saved. */
  savedProducts: string[]
  /** The user's own styles, with their own photos. */
  myStyles: MyStyle[]
  /** What actually happened, newest first. */
  careEvents: CareEvent[]
  /** What should happen, and how often. */
  schedules: CareSchedule[]
  /** Styles the user has offered to the community library. */
  submissions: StyleSubmission[]
  /**
   * Photographs taken for a style that has not been submitted yet. Only
   * the filenames, so that files left by a form nobody finished can be
   * found and deleted (`SubmitStyleScreen`).
   */
  draftPhotos?: string[]
  /** Raw porosity questionnaire result, kept so the test can show its working. */
  porosityTest?: { score: number; max: number; takenISO: string }
  /** Whether to check for a newer APK, and which one was declined. */
  updates: UpdateSettings
  /**
   * Whether questions typed into Ask are sent, anonymously, to the
   * review queue the team writes new answers from. On by default and
   * switched off on About. See `shareQuestion` in lib/api.ts for exactly
   * what goes.
   */
  askSharing: boolean
  /**
   * Whether the app reports usage to Google Analytics (Firebase): screens
   * opened and Firebase's automatic events, never anything from this
   * profile. On by default and switched off on About. See lib/analytics.ts.
   */
  analyticsSharing: boolean
  /**
   * When the welcome tour was finished or declined. Absent means it has
   * never been offered, which is the only state that offers it on launch;
   * replaying it from the menu or the documentation page leaves this alone.
   */
  tourSeenISO?: string
  /**
   * The signed-in member: email, token and how long they are paid up.
   * Absent is signed out, which shows the front page and the join
   * screen and nothing else. The email is the one thing on the profile
   * that leaves the phone — to `auth` and `billing`, never to Ask.
   */
  membership?: Membership
  createdISO: string
  updatedISO: string
}

/* ------------------------------------------------------------------ *
 * Community submissions
 *
 * The wire contract for offering a style to the library. Lives here
 * rather than in api/ because both sides import it, so a change to the
 * shape fails typecheck on whichever side forgot.
 *
 * The device's `StyleSubmission` and this are deliberately not the same
 * type. A submission on the device carries `photos` as *filenames*,
 * because the profile document is read whole on launch and base64 inside
 * it would eventually exceed what SharedPreferences holds. On the wire
 * the bytes have to travel, so they are inlined here and nowhere else.
 * `status` and `id` do not cross at all: the device's copy is its own
 * bookkeeping, and the server issues its own id.
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * Ask questions
 *
 * The wire contract for the one thing Ask sends: the question as typed,
 * and what Ask did with it. Nothing from the profile, no device id, no
 * account — the server cannot tell two questions from the same phone
 * apart, and it is not meant to. Imported by supabase/functions/questions.
 * ------------------------------------------------------------------ */

/** What Ask did with a question, which is what makes it worth studying. */
export const ASK_OUTCOMES = [
  /** A written answer from the answer bank. */
  'answer',
  /** A passage quoted from a guide, check, FAQ or how-to topic. */
  'quote',
  'styles',
  'products',
  /** A Locs World topic that is not written yet. */
  'pending',
  /** About hair, but nothing in the app answers it — the backlog. */
  'none',
  /** Not about hair at all. */
  'off-topic',
  /** Small talk: hello, thanks. */
  'chat',
] as const
export type AskOutcome = (typeof ASK_OUTCOMES)[number]

/** The same cap as the input boxes. */
export const MAX_ASK_QUESTION_CHARS = 160

export interface AskQuestionRequest {
  question: string
  outcome: AskOutcome
  /** The record Ask answered with (`answer:always-dry`, `guide:wash-day`), if any. */
  matched?: string
  /** The pushed update the app was running, so a study can tell old misses from new. */
  bundle?: number
}

export interface SubmissionRequest {
  name: string
  category?: StyleCategory
  /**
   * Which hair this is for.
   *
   * Validated server-side against `HAIR_TYPES` like everything else, and
   * worth saying why it matters more than the rest: an entry that claims
   * to be loc-safe when it is not is the one error in this library that
   * damages hair rather than wasting an afternoon.
   */
  hairType: HairType
  minutes?: number
  difficulty?: StyleDifficulty
  note?: string
  occasions: Occasion[]
  needs: string[]
  steps: string[]
  /**
   * The photographs, base64 JPEG, no `data:` prefix.
   *
   * Capped per photo at `MAX_SUBMISSION_PHOTO_BYTES` and in count at
   * `MAX_PHOTOS_PER_SUBMISSION`, both enforced on the server rather than
   * trusted from the client.
   */
  photosBase64: string[]
  credit?: string
  /**
   * The contributor's claim that the photographs are theirs to give.
   *
   * Required to be `true` — the route rejects anything else rather than
   * storing an unclaimed submission for a human to chase later. See
   * src/assets/images/README.md for what happened the last time the
   * library took images on trust.
   */
  rightsConfirmed: boolean
  /** The device's own id, echoed back so it can match the reply to a row. */
  clientId: string
}

/** POST submissions/withdraw: take back a style that was sent and has not been reviewed yet. */
export interface WithdrawSubmissionRequest {
  /** The id the phone gave the submission when it sent it. Nothing else is sent. */
  clientId: string
}

export interface WithdrawSubmissionResponse {
  /**
   * True: the submission and its photographs are gone from the server
   * (or were never there). False: a person has already reviewed it, so
   * it is not the phone's to delete any more.
   */
  withdrawn: boolean
}

export interface SubmissionResponse {
  /** The server's id for the stored submission. */
  id: string
  /** Echoed from the request so the device can find the row it belongs to. */
  clientId: string
  /**
   * Always `Pending` today.
   *
   * Nothing reaches the library without a human looking at it first. The
   * library is contributed content carrying a rights claim, and the one
   * thing a moderation queue must never do is auto-publish the thing it
   * exists to check.
   */
  review: ReviewState
}

/**
 * Where a submission has got to on the server.
 *
 * Distinct from `SubmissionStatus`, which is the *device's* view and
 * stays two-valued: a phone knows only whether it managed to send. This
 * is the reviewer's vocabulary and lives server-side.
 */
export const REVIEW_STATES = ['Pending', 'Approved', 'Rejected'] as const
export type ReviewState = (typeof REVIEW_STATES)[number]

/**
 * Decoded ceiling on one submitted photograph, in bytes.
 *
 * `capturePhoto()`
 * caps the long edge at 1400px and quality at 80, so anything larger did
 * not come through the app. Four of these is the real request ceiling,
 * which is why the count is capped too.
 */
export const MAX_SUBMISSION_PHOTO_BYTES = 4 * 1024 * 1024
