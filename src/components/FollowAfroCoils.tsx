import { FOLLOW, PLATFORM_LABEL, followLinks, handleOf } from '../content/founder'
import SocialIcon from './SocialIcon'

/**
 * Follow the AfroCoils Journey, on Contact Us: the business accounts
 * with their own writeup, read from `FOLLOW` in `content/founder.ts`
 * (the landing site writes the same block). The founder's personal
 * accounts are not here: they sit with her story on About.
 *
 * Each button names the account it opens, in the phone's browser; the
 * app sends nothing with it. Nothing is drawn when no link is valid.
 */
export default function FollowAfroCoils() {
  const links = followLinks()
  if (links.length === 0) return null

  return (
    <section
      aria-labelledby="follow-heading"
      className="mb-2xl rounded-[2rem] bg-surface-container-lowest p-lg text-center shadow-card sm:p-xl"
    >
      <h2 id="follow-heading" className="mb-sm font-headline-md text-headline-md text-primary">
        {FOLLOW.heading}
      </h2>
      <p className="font-body-md text-body-md text-on-surface-variant">{FOLLOW.body}</p>
      <p className="mt-md font-body-md text-body-md font-bold text-on-surface">{FOLLOW.invite}</p>

      <ul className="mt-lg flex flex-wrap justify-center gap-sm">
        {links.map((link) => (
          <li key={link.platform}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`AfroCoils on ${PLATFORM_LABEL[link.platform]}, ${handleOf(link)}`}
              className="flex min-h-12 items-center gap-sm rounded-full bg-inverse-surface py-2 pl-md pr-lg text-left text-inverse-on-surface shadow-card transition-all active:scale-95"
            >
              <SocialIcon platform={link.platform} className="h-5 w-5 shrink-0" />
              <span>
                <span className="block font-label-md text-caption font-bold uppercase tracking-widest text-inverse-on-surface/80">
                  {PLATFORM_LABEL[link.platform]}
                </span>
                <span className="block font-label-md text-body-md font-bold">{handleOf(link)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-lg font-headline-md text-body-lg font-bold text-primary">{FOLLOW.tagline}</p>
    </section>
  )
}
