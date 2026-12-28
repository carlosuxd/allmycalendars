import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, JSX, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import type { Account } from '@shared/types'
import { accountName } from '../accounts'
import { accountDotColor, useDarkMode } from '../color'
import { OpenInProfileButton } from './JoinButton'

const MENU_WIDTH = 300

/** Google Calendar's "new event" page, signed in as the given account. */
function newEventUrl(email: string): string {
  return `https://calendar.google.com/calendar/r/eventedit?authuser=${encodeURIComponent(email)}`
}

interface Props {
  accounts: Account[]
  /** Small window: a round + icon instead of "+ New" */
  compact: boolean
}

/**
 * Creates a meeting in Google Calendar (the app itself is read-only), in the Chrome profile of
 * the account you pick. With one account it opens straight away.
 */
export function NewMeetingButton({ accounts, compact }: Props): JSX.Element {
  const dark = useDarkMode()
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<CSSProperties>({})
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const className = compact ? 'icon-btn new-btn' : 'new-btn'
  const content = (
    <>
      <PlusIcon size={compact ? 20 : 14} weight="bold" aria-hidden />
      {!compact && 'New'}
    </>
  )
  const label = { 'aria-label': 'New meeting', title: 'New meeting in Google Calendar' }

  const items = (): HTMLButtonElement[] => [...(menu.current?.querySelectorAll<HTMLButtonElement>('.new-option') ?? [])]

  const close = (refocus = true): void => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }

  useLayoutEffect(() => {
    if (!open || !trigger.current) return
    const b = trigger.current.getBoundingClientRect()
    const width = Math.min(MENU_WIDTH, window.innerWidth - 16)
    setPos({ top: b.bottom + 6, left: Math.max(8, Math.min(b.left, window.innerWidth - width - 8)), width })
    items()[0]?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      const t = e.target as Element
      // The profile picker an item may open is a child of the menu, so it counts as inside
      if (!menu.current?.contains(t) && !trigger.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const onKeyDown = (e: ReactKeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      close()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!(e.target as Element).classList.contains('new-option')) return
      e.preventDefault()
      const list = items()
      const i = list.indexOf(e.target as HTMLButtonElement)
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
    }
  }

  if (accounts.length === 1) {
    const email = accounts[0].email
    return (
      <OpenInProfileButton url={newEventUrl(email)} accountEmail={email} className={className} buttonProps={label}>
        {content}
      </OpenInProfileButton>
    )
  }

  return (
    <>
      <button
        ref={trigger}
        className={className}
        onClick={() => (open ? close(false) : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        {...label}
      >
        {content}
      </button>
      {open && (
        <div
          ref={menu}
          className="join-picker new-menu"
          style={{ position: 'fixed', ...pos }}
          role="menu"
          aria-label="New meeting in which account"
          onKeyDown={onKeyDown}
        >
          <div className="join-picker-title">New meeting in…</div>
          {accounts.map((a) => (
            <OpenInProfileButton
              key={a.email}
              url={newEventUrl(a.email)}
              accountEmail={a.email}
              className="profile-option new-option"
              buttonProps={{ role: 'menuitem' }}
              onOpened={() => close(false)}
            >
              <span className="new-dot" style={{ background: accountDotColor(a.color, dark) }} aria-hidden />
              <span className="profile-text">
                <span className="profile-name">{accountName(a, a.email)}</span>
                {a.label && <span className="profile-email">{a.email}</span>}
              </span>
            </OpenInProfileButton>
          ))}
        </div>
      )}
    </>
  )
}
