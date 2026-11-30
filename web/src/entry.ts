// Phone-first entry, kept free of browser globals so it can be unit-tested.
// The site has four pages: Overview (#/), Demo (#/demo), Try it (#/try, the phone app with the backend) and Start (#/start).
// A phone that opens the bare site address (no #/route) first gets Start: go to the Overview, or to Try it.
// Any explicit route (#/ landing, #/demo, #/try ...) is respected, so shared links and "About Innate" still work.
export const START_ROUTE = '#/start'
// Try it ("Dùng thử": sign up, rhythm set-up, live-scored transfers). It was #/collect until 30/11:
// old links, QR codes and home-screen icons still open it, and the address bar is rewritten to the new name.
export const TRY_ROUTE = '#/try'
const OLD_TRY_ROUTE = '#/collect'

/** the hash to replace the current one with, or null to leave it alone */
export function entryRedirect(hash: string, phone: boolean): string | null {
  if (hash === OLD_TRY_ROUTE || hash.startsWith(OLD_TRY_ROUTE + '?')) return TRY_ROUTE + hash.slice(OLD_TRY_ROUTE.length)
  return phone && (hash === '' || hash === '#') ? START_ROUTE : null
}
