import type { Consent } from '@/lib/browser-analytics'

// PDPA consent for browser analytics (ADR-0005 D-5). Shown only when analytics
// is configured; nothing is loaded or sent until "Allow analytics". Both
// choices have the same size and the same style (accepting is not nudged), and
// the choice can be changed later from "Analytics choices". Text comes from
// messages/{en,th}.json (analyticsConsent) through the provider. No imports
// besides React types, so the test can render it without the app.
export type PanelState = 'hidden' | 'banner' | 'choices'

export type ConsentText = {
  region: string
  title: string
  body: string
  decline: string
  accept: string
  choices: string
  /** Link text and locale-prefixed href of the privacy page. */
  privacy: string
  privacyHref: string
}

export function panelState(enabled: boolean, consent: Consent, reopened: boolean): PanelState {
  if (!enabled) return 'hidden'
  return consent === 'unknown' || reopened ? 'banner' : 'choices'
}

// The panels are split across two slots in the layout. "top" sits at the start
// of <body> and holds only the first-visit banner, so it is parsed and painted
// with the first frame (it is position: fixed, so DOM order does not move it on
// screen) and keyboard users reach the choice right after the skip link.
// "bottom" holds the "Analytics choices" control and a banner reopened from it.
export type PanelSlot = 'top' | 'bottom'

export function panelFor(slot: PanelSlot, enabled: boolean, consent: Consent, reopened: boolean): PanelState {
  const state = panelState(enabled, consent, reopened)
  const firstVisit = state === 'banner' && consent === 'unknown'
  if (slot === 'top') return firstVisit ? 'banner' : 'hidden'
  return firstVisit ? 'hidden' : state
}

// Monochrome, sharp corners, hairline border (DESIGN.md). One class string for
// both buttons so neither choice looks preferred.
const CHOICE_BUTTON =
  'inline-flex min-h-[44px] w-full items-center justify-center border border-foreground bg-background px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-w-[8rem] sm:px-4 sm:text-sm'

// WCAG 2.4.11: the fixed banner must not hide the focused control. While it is
// shown, its height (plus the bottom gap) is reserved as scroll padding, so
// focusing a control behind it scrolls the control above the banner, and the
// same space is added below the page so the last row can scroll clear too.
const BANNER_GAP_PX = 32

export function reserveScrollSpace(el: HTMLElement | null) {
  if (!el || typeof ResizeObserver === 'undefined') return
  const root = document.documentElement
  const apply = () => {
    // Hidden by the pre-paint consent marker: reserve nothing.
    const space = el.offsetHeight ? `${el.offsetHeight + BANNER_GAP_PX}px` : ''
    root.style.scrollPaddingBottom = space
    document.body.style.paddingBottom = space
    // Fixed corner buttons (back to top, section menus) sit this much higher
    // so the bar never covers them (WCAG 2.4.11, design floor).
    if (el.offsetHeight) root.style.setProperty('--consent-bar-h', `${el.offsetHeight}px`)
    else root.style.removeProperty('--consent-bar-h')
  }
  apply()
  const observer = new ResizeObserver(apply)
  observer.observe(el)
  return () => {
    observer.disconnect()
    root.style.scrollPaddingBottom = ''
    document.body.style.paddingBottom = ''
    root.style.removeProperty('--consent-bar-h')
  }
}

export function ConsentBanner({
  text,
  reopened = false,
  onAccept,
  onDecline,
}: {
  text: ConsentText
  reopened?: boolean
  onAccept: () => void
  onDecline: () => void
}) {
  return (
    <div
      ref={reserveScrollSpace}
      // "initial" is the banner in the static HTML; the <head> script marks
      // <html data-consent> for visitors who already chose and globals.css
      // hides it before first paint. A banner the visitor reopened stays.
      data-consent-banner={reopened ? 'reopened' : 'initial'}
      role="region"
      aria-label={text.region}
      // A compact bar pinned to the bottom edge with a hairline border
      // (2026-12-11 UX review: the floating card covered "View My Work" and
      // "Get In Touch" on laptops and phones). Phones: full width, the line of
      // text above the two choices. Tablets: full width, one row. From lg up
      // it sits in the bottom-right corner and stays narrower than the space
      // beside the centred hero buttons, so it never covers them. The
      // region's aria-label ("Analytics consent") names it for screen readers.
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] text-[12px] sm:text-[13px] lg:left-auto lg:w-[min(34rem,calc(50vw-11rem))] lg:border-l"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-3 py-2 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-1.5 lg:flex-col lg:items-stretch lg:gap-2 lg:px-4 lg:py-2 xl:flex-row xl:items-center">
        <p className="leading-snug [&:lang(th)]:leading-[1.7] text-foreground sm:flex-1">
          {text.body}{' '}
          <a href={text.privacyHref} className="whitespace-nowrap underline underline-offset-4 hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {text.privacy}
          </a>
        </p>
        {/* Two 1fr columns: both buttons take the width of the longer label. */}
        <div className="grid shrink-0 grid-cols-2 gap-2">
          <button type="button" className={CHOICE_BUTTON} onClick={onDecline}>
            {text.decline}
          </button>
          <button type="button" className={CHOICE_BUTTON} onClick={onAccept}>
            {text.accept}
          </button>
        </div>
      </div>
    </div>
  )
}

export function ConsentChoicesLink({ label, onOpen }: { label: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="mx-auto mb-6 flex min-h-[44px] items-center px-3 font-mono text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
    </button>
  )
}
