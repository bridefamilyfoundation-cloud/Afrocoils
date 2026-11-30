import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { version } from '../../package.json'
import { slot } from '../assets/imagery'
import FounderCard from '../components/FounderCard'
import Icon from '../components/Icon'
import ScreenHeader from '../components/ScreenHeader'
import { ABOUT_INTRO } from '../content/about'
import { FOUNDER, founderReady } from '../content/founder'
import PrototypeImage from '../components/PrototypeImage'
import { useOpenParam, useScrollToOpened } from '../lib/deep-link'
import { useHairProfile } from '../lib/profile-store'
import {
  checkForUpdates,
  formatBytes,
  installedVersion,
  installPushedUpdate,
  RUNNING_BUNDLE,
  updatesConfigured,
  useUpdateStatus,
  type InstalledVersion,
} from '../lib/updates'
import { isNative } from '../native/shell'

/**
 * About, plus the community tips that used to have their own screen.
 *
 * The tips were never a feed — they are four pieces of received wisdom
 * with no author and no way to add a fifth, which makes them editorial
 * content about the app's point of view rather than a section of it.
 * They sit here, under the page that explains what the app believes.
 *
 * The page opens with the owner's copy, word for word (`ABOUT_INTRO` in
 * content/about.ts, which the landing site reads too): Type 4 hair
 * first, locs supported as one journey within it rather than the focus.
 * Meet the Founder follows it, straight after "Who makes AfroCoils"
 * (`FounderCard`, `?open=founder`), with a chip under the page heading
 * that jumps to it, since it sits four sections down. The rest say what the app does with
 * data and content, which the privacy policy and FAQ repeat.
 */

/* Read from package.json, which is also where the Android versionName
   comes from — a literal here said 0.1.0 for the whole of 0.2.0. */
const VERSION = version

/** What follows the introduction and the founder: what the app does with data and content. */
const ABOUT: { heading: string; body: string | string[] }[] = [
  {
    heading: 'Your hair data stays on your device',
    body: 'Your hair profile, your length checks, your calendar and your photos are stored on this phone and nowhere else, and none of it is tied to your membership. Your membership is your email: we hold it, whether it is paid up and the record of your payments, and Paystack holds your card. A bank transfer receipt you send is kept privately for checking and deleted 90 days after the decision. While you are signed in the app checks now and then that the membership is still paid, sending your sign-in token and nothing else. It also asks our update server whether a newer version is out, which carries nothing about you — see Updates below.',
  },
  {
    heading: 'Nothing you read is generated',
    body: 'Every guide, every style and every step in this app was written by a person, and all of it ships inside the app. The style pictures are the one exception: they are illustrations made with an image generator before release, one sitter shown front, back and side so that only the hair changes. There is no chatbot and no AI feature: what you are shown is content the app already has, filtered and ranked against the profile you filled in. Ask, the button at the bottom right, works the same way: it finds the answer people have written for your question and shows it word for word, with the lines written for your kind of hair, on your phone. It works with the phone in aeroplane mode, which is usually where a hair emergency happens.',
  },
  {
    heading: 'It is not a stylist, and not a doctor',
    body: 'Everything here is general guidance about hair. It cannot see your hair, and it does not know your medical history. Sudden shedding, bald patches, persistent scalp pain or anything that is getting worse is a question for a dermatologist or a trichologist, not an app.',
  },
]

const TIPS = [
  {
    title: 'Detangle on wash day, with conditioner in',
    body: 'Mid-week dry detangling is where most breakage happens. Moving it to wash day removes the problem rather than managing it.',
    tag: 'Breakage',
  },
  {
    title: 'Satin, every night, no exceptions',
    body: 'Cotton wicks moisture straight out of the hair. A bonnet or a satin pillowcase is the cheapest retention win available.',
    tag: 'Retention',
  },
  {
    title: 'Water is the moisturiser',
    body: 'Oils and butters seal; they do not hydrate. If hair feels dry, start with water, not more product.',
    tag: 'Moisture',
  },
  {
    title: 'Protein and moisture are a balance, not a ladder',
    body: 'Limp, mushy and over-elastic when wet usually means it needs protein. Rough, straw-like and brittle usually means it needs moisture. Both get called "dry", which is why they are confused.',
    tag: 'Balance',
  },
]

export default function AboutScreen() {
  const opened = useOpenParam()
  useScrollToOpened(opened === 'tips' ? 'about-tips' : opened === 'founder' ? 'about-founder' : null)
  return (
    <>
      <ScreenHeader title="About" subtitle="What AfroCoils is, and what it does with your data." />

      {/* The founder's card is four sections down, so the top of the
          page says it is there and takes you to it. */}
      {founderReady() && (
        <button
          type="button"
          onClick={() =>
            document.getElementById('about-founder')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          className="mb-xl flex w-full items-center gap-md rounded-full bg-inverse-surface py-1.5 pl-1.5 pr-lg text-left text-inverse-on-surface shadow-card transition-all active:scale-[0.98]"
        >
          <PrototypeImage
            slot={slot(FOUNDER.photo, '')}
            seed="founder"
            icon="face_3"
            rounded="rounded-full"
            className="h-11 w-11 shrink-0 object-cover object-top"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-label-md text-label-md font-bold">Meet the Founder</span>
            <span className="block truncate font-body-md text-caption text-inverse-on-surface/80">
              {FOUNDER.name}
            </span>
          </span>
          <Icon name="expand_more" className="shrink-0 text-[22px]" />
        </button>
      )}

      {/* What AfroCoils is, who it is for, its mission and who makes it. */}
      <section className="mb-2xl space-y-lg">
        {ABOUT_INTRO.map((item) => (
          <article key={item.id}>
            <h2 className="mb-xs font-headline-md text-body-lg text-on-surface">{item.heading}</h2>
            {item.body.map((paragraph) => (
              <p
                key={paragraph}
                className="mb-sm font-body-md text-body-md text-on-surface-variant last:mb-0"
              >
                {paragraph}
              </p>
            ))}
          </article>
        ))}
      </section>

      {/* Straight after "Who makes AfroCoils". Draws nothing until her
          biography has been supplied (content/founder.ts). */}
      <FounderCard />

      <section className="mb-2xl space-y-lg">
        {ABOUT.map((item) => (
          <article key={item.heading}>
            <h2 className="mb-xs font-headline-md text-body-lg text-on-surface">
              {item.heading}
            </h2>
            {(Array.isArray(item.body) ? item.body : [item.body]).map((paragraph) => (
              <p
                key={paragraph}
                className="mb-sm font-body-md text-body-md text-on-surface-variant last:mb-0"
              >
                {paragraph}
              </p>
            ))}
          </article>
        ))}
        <p className="font-headline-md text-body-lg font-bold text-primary">
          Your hair. Your journey. Your AfroCoils.
        </p>
      </section>

      {/* `?open=tips` lands here: it is where Ask's "see what the
          community says" points, and the top of this page is about the
          app, not the tips. */}
      <section id="about-tips" className="mb-2xl scroll-mt-28">
        <h2 className="mb-md font-headline-md text-body-lg font-bold text-on-surface">
          Things worth knowing
        </h2>
        <div className="space-y-md">
          {TIPS.map((tip) => (
            <article
              key={tip.title}
              className="rounded-2xl shadow-card bg-surface-container-lowest p-lg"
            >
              <span className="mb-sm inline-block rounded-full bg-surface-container-high px-3 py-1 font-caption text-caption text-on-surface-variant">
                {tip.tag}
              </span>
              <h3 className="mb-xs font-headline-md text-body-lg text-on-surface">{tip.title}</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">{tip.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* A reading feed still needs a backend, accounts and a moderation
          policy, so that half stays held rather than mocked up. The
          *writing* half exists — contributions are what the style library
          is made of — so this points at it rather than at nothing. */}
      <section className="mb-2xl rounded-2xl border border-dashed border-outline-variant bg-surface-container/50 p-xl text-center">
        <Icon name="face_3" className="mb-sm text-3xl text-outline" />
        <h2 className="mb-sm font-headline-md text-headline-md text-on-surface">
          The community, so far
        </h2>
        <p className="mx-auto mb-lg max-w-sm font-body-md text-body-md text-on-surface-variant">
          Every style in the library was contributed by someone who wears it, and you can add
          yours. A feed to read — member posts, expert sessions — needs a server, accounts and
          a moderation policy first, so rather than mock one up with invented people, that
          space is held.
        </p>
        <div className="flex flex-wrap justify-center gap-sm">
          <Link
            to="/styles/submit"
            className="inline-block rounded-full bg-primary px-xl py-3 font-label-md text-label-md text-on-primary transition-all active:scale-95"
          >
            Share a style
          </Link>
          <Link
            to="/styles"
            className="inline-block rounded-full border border-outline-variant px-xl py-3 font-label-md text-label-md text-on-surface transition-all active:scale-95"
          >
            Browse the library
          </Link>
        </div>
      </section>

      <UpdatesSection />

      <AskSharingSection />
      <AnalyticsSection />

      <section className="mb-2xl flex flex-col items-center gap-sm text-center">
        <p className="font-caption text-caption text-on-surface-variant">
          AfroCoils, version {VERSION}
        </p>
        <p className="font-caption text-caption text-on-surface-variant">
          AfroCoils is a product of Crown Space Limited.
        </p>
        <nav className="flex flex-wrap justify-center gap-lg">
          <Link to="/legal/privacy" className="font-body-md text-body-md text-primary underline">
            Privacy Policy
          </Link>
          <Link to="/legal/terms" className="font-body-md text-body-md text-primary underline">
            Terms of Service
          </Link>
          <Link to="/legal/contact" className="font-body-md text-body-md text-primary underline">
            Contact Us
          </Link>
        </nav>
      </section>
    </>
  )
}

/**
 * Updates: what is installed, whether a newer build is posted, and the
 * switch for checking at all.
 *
 * This is where the update check is disclosed and where it is turned
 * off, so it says what the check sends (nothing about you) in the same
 * place as the switch. The prompt that pops up on launch is the same
 * check; this is its permanent home, so a "Not now" never hides an
 * update for good.
 */
function UpdatesSection() {
  const { profile, update } = useHairProfile()
  const status = useUpdateStatus()
  const [installed, setInstalled] = useState<InstalledVersion>()
  const checking = profile.updates.check

  useEffect(() => {
    if (isNative) void installedVersion().then(setInstalled)
  }, [])

  const line = (() => {
    switch (status.kind) {
      case 'checking':
        return 'Checking…'
      case 'current':
        return 'You have the latest version.'
      case 'unsupported':
        return `Version ${status.version} needs Android ${status.minAndroid} or newer, so this phone stays on this one.`
      case 'failed':
        return 'Could not reach the update server. It will try again next time you open the app.'
      default:
        return undefined
    }
  })()

  return (
    <section className="mb-2xl rounded-2xl shadow-card bg-surface-container-lowest p-lg">
      <div className="mb-sm flex items-center gap-sm">
        <Icon name="system_update" className="text-primary" />
        <h2 className="font-headline-md text-body-lg text-on-surface">Updates</h2>
      </div>
      <p className="mb-md font-body-md text-body-md text-on-surface-variant">
        Installed: version {installed?.version ?? VERSION}
        {installed ? ` (build ${installed.build})` : ''}
        {RUNNING_BUNDLE > 0 ? `, update ${RUNNING_BUNDLE}` : ''}.
      </p>

      {!updatesConfigured ? (
        <p className="font-body-md text-caption text-on-surface-variant">
          {isNative
            ? 'This build was made without an update address, so it cannot check for new versions. Check the AfroCoils website instead.'
            : 'Updates are for the Android app. This is the web version, which is always the latest.'}
        </p>
      ) : (
        <>
          {status.kind === 'pushed' || status.kind === 'installing' || status.kind === 'install-failed' ? (
            <div className="mb-md rounded-xl bg-primary-container p-md text-on-primary-container" aria-live="polite">
              <p className="mb-sm font-label-md text-label-md">
                {status.kind === 'installing'
                  ? `Downloading update ${status.push.code}… ${Math.round(status.percent)}%`
                  : status.kind === 'install-failed'
                    ? `Update ${status.push.code} did not download or did not check out. Nothing was changed.`
                    : `Update ${status.push.code} is ready · ${formatBytes(status.push.bytes)}. It installs in place, no reinstall.`}
              </p>
              <button
                type="button"
                disabled={status.kind === 'installing'}
                onClick={() => void installPushedUpdate(status.push)}
                className="inline-flex items-center gap-xs rounded-full bg-surface-container-lowest px-lg py-2 font-label-md text-label-md text-primary transition-all active:scale-95 disabled:opacity-60"
              >
                <Icon name="system_update" className="text-[18px]" />
                {status.kind === 'installing' ? 'Updating…' : status.kind === 'install-failed' ? 'Try again' : 'Update now'}
              </button>
            </div>
          ) : status.kind === 'available' ? (
            <div className="mb-md rounded-xl bg-primary-container p-md text-on-primary-container">
              <p className="mb-sm font-label-md text-label-md">
                Version {status.update.version} is available · {formatBytes(status.update.bytes)}
              </p>
              <a
                href={status.update.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-xs rounded-full bg-surface-container-lowest px-lg py-2 font-label-md text-label-md text-primary transition-all active:scale-95"
              >
                <Icon name="download" className="text-[18px]" />
                Download update
              </a>
            </div>
          ) : (
            line && (
              <p className="mb-md font-body-md text-caption text-on-surface-variant" aria-live="polite">
                {line}
              </p>
            )
          )}

          <div className="mb-md flex flex-wrap gap-sm">
            <button
              type="button"
              disabled={status.kind === 'checking'}
              onClick={() => void checkForUpdates({ force: true })}
              className="flex items-center gap-xs rounded-full bg-primary px-lg py-2 font-label-md text-label-md text-on-primary transition-all active:scale-95 disabled:opacity-60"
            >
              <Icon name="history" className="text-[16px]" />
              Check now
            </button>
            <button
              type="button"
              aria-pressed={checking}
              onClick={() => update({ updates: { ...profile.updates, check: !checking } })}
              className={`flex items-center gap-xs rounded-full px-lg py-2 font-label-md text-label-md transition-colors active:scale-95 ${
                checking
                  ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              <Icon
                name={checking ? 'check_circle' : 'radio_button_unchecked'}
                filled={checking}
                className="text-[16px]"
              />
              Check when the app opens
            </button>
          </div>

          <p className="font-caption text-caption text-on-surface-variant">
            The check asks our update server which version is newest. It sends nothing from
            your profile and no identifier — the server sees what any server sees, your
            connection&rsquo;s IP address. Nothing downloads unless you tap Download.
          </p>
        </>
      )}
    </section>
  )
}

/**
 * The switch for Google Analytics (lib/analytics.ts), and what it sends.
 * On by default. Keep the wording in step with the privacy policy.
 */
function AnalyticsSection() {
  const { profile, update } = useHairProfile()
  const on = profile.analyticsSharing
  return (
    <section className="mb-2xl rounded-2xl shadow-card bg-surface-container-lowest p-lg">
      <div className="mb-sm flex items-center gap-sm">
        <Icon name="insights" className="text-primary" />
        <h2 className="font-headline-md text-body-lg text-on-surface">Usage statistics</h2>
      </div>
      <p className="mb-md font-body-md text-body-md text-on-surface-variant">
        The app uses Google Analytics to count installs and see which screens people open, so
        we know what to improve. Nothing from your hair profile, your name or your email is
        sent, and the advertising ID is not collected.
      </p>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => update({ analyticsSharing: !on })}
        className={`flex items-center gap-xs rounded-full px-lg py-2 font-label-md text-label-md transition-colors active:scale-95 ${
          on ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-surface-container-high text-on-surface-variant'
        }`}
      >
        <Icon name={on ? 'check_circle' : 'radio_button_unchecked'} filled={on} className="text-[16px]" />
        Share usage statistics
      </button>
    </section>
  )
}

/**
 * The switch for sharing Ask questions, and exactly what it shares.
 *
 * On by default. The same words the privacy policy uses, because this
 * is where someone decides, and the policy is where they check.
 */
function AskSharingSection() {
  const { profile, update } = useHairProfile()
  const sharing = profile.askSharing
  return (
    <section className="mb-2xl rounded-2xl shadow-card bg-surface-container-lowest p-lg">
      <div className="mb-sm flex items-center gap-sm">
        <Icon name="forum" className="text-primary" />
        <h2 className="font-headline-md text-body-lg text-on-surface">Ask questions</h2>
      </div>
      <p className="mb-md font-body-md text-body-md text-on-surface-variant">
        Questions you type into Ask are sent to the AfroCoils team so we can see what people
        ask and write the answers that are missing. Only the words you typed go, with what Ask
        answered and the app&rsquo;s update number — nothing from your profile, no name, not
        your email or membership, and no device identifier. Ask answers on your phone either
        way.
      </p>
      <button
        type="button"
        aria-pressed={sharing}
        onClick={() => update({ askSharing: !sharing })}
        className={`mb-md flex items-center gap-xs rounded-full px-lg py-2 font-label-md text-label-md transition-colors active:scale-95 ${
          sharing ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-surface-container-high text-on-surface-variant'
        }`}
      >
        <Icon name={sharing ? 'check_circle' : 'radio_button_unchecked'} filled={sharing} className="text-[16px]" />
        Share my questions anonymously
      </button>
      <p className="font-caption text-caption text-on-surface-variant">
        Questions are kept for up to twelve months, read only by the team, and never sold or
        used for advertising. Our server sees your connection&rsquo;s IP address, as any website
        does, and does not store it with your question.
      </p>
    </section>
  )
}
