import { useMemo, useState } from 'react'
import type { PageProps } from '../App'
import { day, when, type BroadcastRow, type ContactRow } from '../api'
import {
  Button,
  Card,
  Field,
  Icon,
  ListState,
  PageHeader,
  Panel,
  Pill,
  Problem,
  Segmented,
  Stat,
  TabPanel,
  Tabs,
  checkbox,
  input,
} from '../ui'
import { useLoad } from './useLoad'

type Tab = 'write' | 'people' | 'sent'
type Show = 'subscribed' | 'unsubscribed' | 'all'
type Audience = 'all' | 'chosen'
interface Draft {
  audience: Audience
  subject: string
  text: string
}
const EMPTY: Draft = { audience: 'all', subject: '', text: '' }

/** What `broadcastMail()` in `_shared/mailing.ts` puts round every message. Keep the two in step. */
const FROM = 'AfroCoils <hello@afrocoils.app>'
const SIGN_OFF = 'AfroCoils — Celebrating Every Coil.'
const WHY = 'You are getting this because you are on the AfroCoils mailing list.'

/** Rows drawn at once on the People tab; the rest behind "Show more". */
const PAGE = 100

/** "5 Dec": the year is on the Sent tab, and a stat tile on a phone has no room for it. */
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`

/**
 * The mailing list, and one message to many people at once.
 *
 * Three jobs, one tab each: write a message (with a preview of the email
 * as it arrives), look after the people on the list, and look back at
 * what was sent. Choosing people on People and pressing "Write to them"
 * carries them to Write; a draft survives moving between tabs.
 *
 * Each person gets their own copy, from hello@afrocoils.app, with an
 * unsubscribe link at the foot; replies land in the hello inbox. Add
 * only people who asked to hear from AfroCoils. Someone who unsubscribes
 * stays on the list, greyed out, as the record never to write to them
 * again: adding them back here does not undo it.
 *
 * The whole list (up to the server's 5,000) is loaded once and searched
 * here, so the counts at the top and on the send button are always the
 * whole list's, whatever the search box holds.
 */
export default function Mailing({ api, recount }: PageProps) {
  const [tab, setTab] = useState<Tab>('write')
  const contacts = useLoad(() => api.get<ContactRow[]>('contacts'), 'contacts')
  const sent = useLoad(() => api.get<BroadcastRow[]>('broadcasts'), 'broadcasts')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [draft, setDraft] = useState<Draft>(EMPTY)

  const all = contacts.data ?? []
  const subscribed = useMemo(() => all.filter((c) => !c.unsubscribed_at), [all])
  // Only people who can still be written to count as chosen.
  const chosen = useMemo(() => subscribed.filter((c) => picked.has(c.email)).map((c) => c.email), [subscribed, picked])
  const last = sent.data?.[0]
  const loading = contacts.data === undefined

  const open = (next: Tab) => {
    setTab(next)
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changed = () => {
    contacts.reload()
    recount()
  }

  return (
    <>
      <PageHeader
        title="Mailing list"
        lede="One message to many people, sent from hello@afrocoils.app. Add only people who asked to hear from AfroCoils."
      />

      <div className="mb-xl grid grid-cols-2 gap-md lg:grid-cols-4">
        <Stat label="Subscribed" value={loading ? '…' : subscribed.length} hint="Can be written to" />
        <Stat
          label="Unsubscribed"
          value={loading ? '…' : all.length - subscribed.length}
          hint="Never written to again"
        />
        <Stat
          label="Members on the list"
          value={loading ? '…' : subscribed.filter((c) => c.member).length}
          hint="Also have an account"
        />
        <Stat
          label="Last message"
          value={sent.data === undefined ? '…' : last ? shortDay(last.sent_at) : '—'}
          hint={last ? last.subject : 'Nothing sent yet'}
        />
      </div>

      <Tabs
        label="Mailing list"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'write', label: 'Write a message' },
          { value: 'people', label: 'People', count: contacts.data ? all.length : undefined },
          { value: 'sent', label: 'Sent', count: sent.data?.length },
        ]}
      />

      <TabPanel id="write" current={tab}>
        <Write
          api={api}
          draft={draft}
          setDraft={setDraft}
          subscribed={subscribed.length}
          chosen={chosen}
          onChoose={() => open('people')}
          onSent={() => {
            setPicked(new Set())
            sent.reload()
          }}
        />
      </TabPanel>

      <TabPanel id="people" current={tab}>
        <People
          api={api}
          contacts={contacts}
          picked={picked}
          setPicked={setPicked}
          onWrite={() => {
            setDraft((d) => ({ ...d, audience: 'chosen' }))
            open('write')
          }}
          onChanged={changed}
        />
      </TabPanel>

      <TabPanel id="sent" current={tab}>
        <Sent
          sent={sent}
          onReuse={(b) => {
            if ((draft.subject.trim() || draft.text.trim()) && !confirm('Replace the message you are writing with this one?')) return
            setDraft((d) => ({ ...d, subject: b.subject, text: b.body }))
            open('write')
          }}
        />
      </TabPanel>
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Write
 * ------------------------------------------------------------------ */

function Write({
  api,
  draft,
  setDraft,
  subscribed,
  chosen,
  onChoose,
  onSent,
}: {
  api: PageProps['api']
  draft: Draft
  setDraft: (update: (d: Draft) => Draft) => void
  subscribed: number
  chosen: string[]
  onChoose: () => void
  onSent: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState('')

  // "Chosen" only holds while somebody is chosen.
  const who: Audience = draft.audience === 'chosen' && chosen.length > 0 ? 'chosen' : 'all'
  const reach = who === 'all' ? subscribed : chosen.length
  const words = draft.text.trim() ? draft.text.trim().split(/\s+/).length : 0
  const ready = reach > 0 && draft.subject.trim() !== '' && draft.text.trim() !== ''
  const dirty = draft.subject !== '' || draft.text !== ''

  async function send() {
    if (!confirm(`Send “${draft.subject.trim()}” to ${count(reach, 'person', 'people')}? This cannot be undone.`)) return
    setBusy(true)
    setError(null)
    setResult('')
    try {
      const r = await api.post<{ sent: number; failed: number; skipped: number }>('broadcast', {
        subject: draft.subject,
        text: draft.text,
        to: who === 'all' ? 'all' : chosen,
      })
      setResult(
        `Sent to ${count(r.sent, 'person', 'people')}.${r.failed ? ` ${r.failed} could not be sent — try them again later.` : ''}${
          r.skipped ? ` ${r.skipped} skipped (unsubscribed or not on the list).` : ''
        }`,
      )
      if (!r.failed) setDraft(() => EMPTY)
      onSent()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid items-start gap-lg lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="rounded-2xl bg-surface-container-lowest shadow-card">
        <section className="p-lg">
          <Problem error={error} />
          <h2 className="mb-sm text-sm font-bold text-on-surface">To</h2>
          <div role="radiogroup" aria-label="Who to send to" className="grid gap-sm sm:grid-cols-2">
            <AudienceOption
              on={who === 'all'}
              title="Everyone subscribed"
              detail={count(subscribed, 'person', 'people')}
              onPick={() => setDraft((d) => ({ ...d, audience: 'all' }))}
            />
            <AudienceOption
              on={who === 'chosen'}
              disabled={chosen.length === 0}
              title="People you chose"
              detail={chosen.length ? count(chosen.length, 'person', 'people') : 'Nobody chosen yet'}
              onPick={() => setDraft((d) => ({ ...d, audience: 'chosen' }))}
            />
          </div>
          <p className="mt-sm text-xs text-on-surface-variant">
            {who === 'chosen' && (
              <span className="break-all">
                {chosen.slice(0, 3).join(', ')}
                {chosen.length > 3 ? ` and ${chosen.length - 3} more` : ''}.{' '}
              </span>
            )}
            <button type="button" onClick={onChoose} className="font-semibold text-primary underline underline-offset-4">
              {chosen.length ? 'Change who is chosen' : 'Choose people on the People tab'}
            </button>
          </p>
        </section>

        <section className="grid gap-md border-t border-outline-variant/40 p-lg">
          <Field label="Subject">
            <input
              value={draft.subject}
              maxLength={200}
              onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
              placeholder="Black Friday: 20% off membership"
              className={input}
            />
          </Field>
          <label className="flex min-w-0 flex-col gap-xs text-sm font-semibold text-on-surface">
            <span className="flex items-baseline justify-between gap-md">
              Message
              <span className="text-xs font-normal text-on-surface-variant">{count(words, 'word')}</span>
            </span>
            <textarea
              value={draft.text}
              rows={12}
              maxLength={20_000}
              onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
              className={`${input} resize-y font-normal leading-relaxed`}
            />
            <span className="text-xs font-normal text-on-surface-variant">
              Plain text. Leave a blank line between paragraphs. The sign-off and unsubscribe link are added for you.
            </span>
          </label>
        </section>

        <footer className="flex flex-wrap items-center justify-end gap-sm rounded-b-2xl border-t border-outline-variant/40 bg-surface-container-low px-lg py-md">
          <span role="status" className="mr-auto text-sm text-on-surface-variant">
            {busy ? `Sending to ${count(reach, 'person', 'people')}… keep this tab open.` : result}
          </span>
          {dirty && !busy && (
            <Button
              kind="quiet"
              onClick={() => confirm('Clear the subject and message?') && setDraft((d) => ({ ...d, subject: '', text: '' }))}
            >
              Clear
            </Button>
          )}
          <Button disabled={busy || !ready} onClick={() => void send()}>
            <Icon name="send" className="h-4 w-4" />
            {busy ? 'Sending…' : `Send to ${count(reach, 'person', 'people')}`}
          </Button>
        </footer>
      </div>

      <aside className="lg:sticky lg:top-lg">
        <Preview subject={draft.subject} text={draft.text} />
      </aside>
    </div>
  )
}

function AudienceOption({
  on,
  disabled,
  title,
  detail,
  onPick,
}: {
  on: boolean
  disabled?: boolean
  title: string
  detail: string
  onPick: () => void
}) {
  return (
    <label
      className={`flex items-start gap-sm rounded-xl border px-md py-sm transition-colors ${
        on ? 'border-inverse-surface bg-surface-container-low' : 'border-outline-variant/60'
      } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-surface-container-low'}`}
    >
      <input
        type="radio"
        name="audience"
        checked={on}
        disabled={disabled}
        onChange={onPick}
        className="mt-0.5 h-4 w-4 border-outline text-tertiary focus:ring-secondary focus:ring-offset-0"
      />
      <span className="min-w-0">
        <span className="block text-sm font-bold text-on-surface">{title}</span>
        <span className="block text-xs text-on-surface-variant">{detail}</span>
      </span>
    </label>
  )
}

/** The email as `broadcastMail()` lays it out: cream page, white card, sign-off, then the unsubscribe line. */
function Preview({ subject, text }: { subject: string; text: string }) {
  const paragraphs = text.trim() ? text.split(/\n{2,}/) : []
  return (
    <section aria-label="Preview" className="overflow-hidden rounded-2xl bg-surface-container-lowest shadow-card">
      <header className="px-lg py-md">
        <p className="mb-sm text-xs font-semibold text-on-surface-variant">Preview — what each person receives</p>
        <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-y-xs text-sm">
          <dt className="text-on-surface-variant">From</dt>
          <dd className="break-all font-semibold text-on-surface">{FROM}</dd>
          <dt className="text-on-surface-variant">To</dt>
          <dd className="text-on-surface">Each person, on their own copy</dd>
          <dt className="text-on-surface-variant">Subject</dt>
          <dd className="break-words font-semibold text-on-surface">
            {subject.trim() || <span className="font-normal italic text-on-surface-variant">No subject yet</span>}
          </dd>
        </dl>
      </header>
      <div className="bg-surface-container p-md lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto">
        <div className="rounded-2xl bg-surface-container-lowest p-lg text-primary">
          <p className="mb-md break-words text-lg font-bold text-tertiary">
            {subject.trim() || <span className="text-on-surface-variant/60">Subject</span>}
          </p>
          {paragraphs.length ? (
            paragraphs.map((p, i) => (
              <p key={i} className="mb-md whitespace-pre-line break-words text-sm leading-relaxed">
                {p}
              </p>
            ))
          ) : (
            <p className="mb-md text-sm italic text-on-surface-variant">Your message appears here as you type.</p>
          )}
          <p className="mt-lg text-xs text-on-surface-variant">{SIGN_OFF}</p>
        </div>
        <p className="mt-sm px-xs text-xs leading-relaxed text-on-surface-variant">
          {WHY} <span className="text-primary underline">Unsubscribe</span>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ *
 * People
 * ------------------------------------------------------------------ */

function People({
  api,
  contacts,
  picked,
  setPicked,
  onWrite,
  onChanged,
}: {
  api: PageProps['api']
  contacts: ReturnType<typeof useLoad<ContactRow[]>>
  picked: Set<string>
  setPicked: (update: (current: Set<string>) => Set<string>) => void
  onWrite: () => void
  onChanged: () => void
}) {
  const [show, setShow] = useState<Show>('subscribed')
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const all = contacts.data ?? []
  const off = all.filter((c) => c.unsubscribed_at).length
  const term = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      all.filter(
        (c) =>
          (show === 'all' || (show === 'subscribed') === !c.unsubscribed_at) &&
          (!term || c.email.includes(term) || (c.name ?? '').toLowerCase().includes(term)),
      ),
    [all, show, term],
  )
  const tickable = rows.filter((c) => !c.unsubscribed_at)
  const allTicked = tickable.length > 0 && tickable.every((c) => picked.has(c.email))
  const pickedCount = all.filter((c) => !c.unsubscribed_at && picked.has(c.email)).length

  const toggle = (email: string) =>
    setPicked((current) => {
      const next = new Set(current)
      if (next.has(email)) next.delete(email)
      else next.add(email)
      return next
    })
  const toggleAll = () =>
    setPicked((current) => {
      const next = new Set(current)
      for (const c of tickable) {
        if (allTicked) next.delete(c.email)
        else next.add(c.email)
      }
      return next
    })

  async function removePicked() {
    const emails = [...picked]
    if (!confirm(`Take ${count(emails.length, 'address', 'addresses')} off the list?`)) return
    try {
      await api.post('contacts', { action: 'remove', emails })
      setPicked(() => new Set())
      onChanged()
    } catch (e) {
      contacts.setError(e instanceof Error ? e.message : 'Failed')
    }
  }

  return (
    <>
      <div className="mb-md flex flex-wrap items-center gap-sm">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">Search by email or name</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setLimit(PAGE))}
            placeholder="Search by email or name"
            className={`${input} w-full !pl-9`}
          />
        </label>
        <Segmented
          label="Show"
          value={show}
          onChange={(v) => (setShow(v), setLimit(PAGE))}
          options={[
            { value: 'subscribed', label: `Subscribed (${all.length - off})` },
            { value: 'unsubscribed', label: `Unsubscribed (${off})` },
            { value: 'all', label: 'All' },
          ]}
        />
        {!adding && (
          <Button onClick={() => setAdding(true)}>
            <Icon name="plus" className="h-4 w-4" />
            Add people
          </Button>
        )}
      </div>

      {adding && <AddPeople api={api} onAdded={onChanged} onClose={() => setAdding(false)} />}

      {pickedCount > 0 && (
        <div className="sticky top-sm z-10 mb-md flex flex-wrap items-center gap-sm rounded-2xl bg-inverse-surface px-lg py-sm text-inverse-on-surface shadow-card">
          <span className="text-sm font-bold">{count(pickedCount, 'person', 'people')} chosen</span>
          <button
            type="button"
            onClick={() => setPicked(() => new Set())}
            className="text-sm font-semibold underline underline-offset-4 opacity-80 hover:opacity-100"
          >
            Clear
          </button>
          <span className="ml-auto flex flex-wrap gap-sm">
            <Button kind="danger" size="sm" onClick={() => void removePicked()}>
              Remove from list
            </Button>
            <Button size="sm" onClick={onWrite}>
              <Icon name="send" className="h-3.5 w-3.5" />
              Write to them
            </Button>
          </span>
        </div>
      )}

      <Problem error={contacts.error} />
      <ListState
        data={contacts.data && rows}
        error={contacts.error}
        empty={
          term
            ? `Nobody matches “${query.trim()}”.`
            : show === 'unsubscribed'
              ? 'Nobody has unsubscribed.'
              : 'Nobody on the list yet. Use “Add people” above.'
        }
      />
      {rows.length > 0 && (
        <Panel>
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-md bg-surface-container-low px-lg py-sm text-xs font-semibold text-on-surface-variant md:grid-cols-[auto_minmax(0,1fr)_7rem_7rem]">
            <input
              type="checkbox"
              className={checkbox}
              checked={allTicked}
              disabled={tickable.length === 0}
              onChange={toggleAll}
              aria-label={allTicked ? 'Untick everyone shown' : `Tick all ${tickable.length} shown`}
            />
            <span>
              {count(rows.length, 'person', 'people')}
              {term || show !== 'all' ? ' shown' : ''}
            </span>
            <span>Status</span>
            <span className="hidden md:block">Since</span>
          </div>
          <ul className="divide-y divide-outline-variant/40">
            {rows.slice(0, limit).map((c) => {
              const gone = !!c.unsubscribed_at
              const since = day(gone ? c.unsubscribed_at : c.added_at)
              return (
                <li key={c.email}>
                  <label
                    className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-md px-lg py-sm md:grid-cols-[auto_minmax(0,1fr)_7rem_7rem] ${
                      gone ? 'opacity-60' : 'cursor-pointer hover:bg-surface-container-low'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className={checkbox}
                      checked={picked.has(c.email)}
                      disabled={gone}
                      onChange={() => toggle(c.email)}
                    />
                    <span className="min-w-0">
                      <span className="block break-all text-sm font-semibold text-on-surface">{c.email}</span>
                      <span className="block text-xs text-on-surface-variant">
                        {[c.name, c.source === 'member' ? 'from members' : null].filter(Boolean).join(' · ')}
                        <span className="md:hidden">
                          {c.name || c.source === 'member' ? ' · ' : ''}
                          {gone ? 'left' : 'added'} {since}
                        </span>
                      </span>
                    </span>
                    <span>
                      {gone ? <Pill tone="bad">Unsubscribed</Pill> : c.member ? <Pill tone="good">Member</Pill> : <Pill>Subscribed</Pill>}
                    </span>
                    <span className="hidden text-xs text-on-surface-variant md:block">{since}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          {rows.length > limit && (
            <div className="px-lg py-sm text-center">
              <Button kind="quiet" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
                Show {Math.min(PAGE, rows.length - limit)} more of {rows.length - limit}
              </Button>
            </div>
          )}
        </Panel>
      )}
    </>
  )
}

function AddPeople({ api, onAdded, onClose }: { api: PageProps['api']; onAdded: () => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState('')

  async function run(body: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    setResult('')
    try {
      const r = await api.post<{ added: number; already: number; invalid: string[] }>('contacts', body)
      setResult(
        [
          `${r.added} added`,
          r.already ? `${r.already} already on the list` : '',
          r.invalid.length ? `not addresses, skipped: ${r.invalid.slice(0, 5).join(', ')}${r.invalid.length > 5 ? '…' : ''}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      )
      if (body.action === 'add') (setText(''), setName(''))
      onAdded()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  const found = text.split(/[\s,;]+/).filter((t) => t.includes('@')).length
  const single = found === 1

  return (
    <Card className="mb-lg">
      <div className="mb-md flex items-start justify-between gap-md">
        <div>
          <h2 className="text-lg font-bold text-primary">Add people</h2>
          <p className="mt-xs text-sm text-on-surface-variant">
            Type one address, or paste many — one per line, or separated by commas. Only people who asked to hear from
            AfroCoils.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-high"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      <Problem error={error} />
      <div className="grid gap-md md:grid-cols-[minmax(0,1fr)_14rem]">
        <Field label="Email addresses" hint={found > 1 ? `${found} addresses found` : undefined}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            autoFocus
            placeholder={'ada@example.com\nchioma@example.com, funmi@example.com'}
            className={`${input} resize-y font-normal`}
          />
        </Field>
        <Field label="Name (optional)" hint={single ? 'For your own reference.' : 'Only when adding one address.'}>
          <input value={name} maxLength={80} disabled={!single} onChange={(e) => setName(e.target.value)} className={input} />
        </Field>
      </div>
      <div className="mt-md flex flex-wrap items-center justify-end gap-sm border-t border-outline-variant/40 pt-md">
        <span role="status" className="mr-auto text-sm text-on-surface-variant">
          {result}
        </span>
        <Button
          kind="quiet"
          disabled={busy}
          onClick={() => {
            if (confirm('Add every member’s email to the list? Anyone who unsubscribed stays unsubscribed.')) {
              void run({ action: 'import-members' })
            }
          }}
        >
          Add all members
        </Button>
        <Button disabled={busy || found === 0} onClick={() => void run({ action: 'add', text, name: single ? name : '' })}>
          <Icon name="plus" className="h-4 w-4" />
          {busy ? 'Adding…' : found > 1 ? `Add ${found}` : 'Add'}
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ *
 * Sent
 * ------------------------------------------------------------------ */

function Sent({ sent, onReuse }: { sent: ReturnType<typeof useLoad<BroadcastRow[]>>; onReuse: (b: BroadcastRow) => void }) {
  return (
    <>
      <Problem error={sent.error} />
      <ListState data={sent.data} error={sent.error} empty="Nothing sent yet. Messages appear here once they go out." />
      {sent.data && sent.data.length > 0 && (
        <Panel>
          {sent.data.map((b) => (
            <details key={b.id} className="group">
              <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-md px-lg py-md transition-colors hover:bg-surface-container-low">
                <Icon name="chevron" className="h-4 w-4 text-on-surface-variant transition-transform group-open:rotate-90" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-on-surface">{b.subject}</span>
                  <span className="block truncate text-xs text-on-surface-variant">
                    {when(b.sent_at)} · by {b.sent_by}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-0.5">
                  <span className="text-sm font-bold text-primary">{count(b.recipients, 'person', 'people')}</span>
                  {b.failed > 0 && <Pill tone="bad">{b.failed} failed</Pill>}
                </span>
              </summary>
              <div className="border-t border-outline-variant/40 bg-surface-container-low px-lg py-md md:pl-[3.25rem]">
                <div className="max-w-prose">
                  {b.body.split(/\n{2,}/).map((p, i) => (
                    <p key={i} className="mb-sm whitespace-pre-line break-words text-sm leading-relaxed text-on-surface">
                      {p}
                    </p>
                  ))}
                </div>
                <div className="mt-md">
                  <Button kind="quiet" size="sm" onClick={() => onReuse(b)}>
                    <Icon name="reuse" className="h-3.5 w-3.5" />
                    Use as a new draft
                  </Button>
                </div>
              </div>
            </details>
          ))}
        </Panel>
      )}
    </>
  )
}
