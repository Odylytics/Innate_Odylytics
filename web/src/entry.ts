// Phone-first entry, kept free of browser globals so it can be unit-tested.
// A phone that opens the bare site address (no #/route) first gets a chooser (#/start): read about Innate, or join the data collection.
// Any explicit route (#/ landing, #/demo, #/collect, #/ops ...) is respected, so shared links and "About Innate" still work.
export const START_ROUTE = '#/start'

/** the hash to replace the current one with, or null to leave it alone */
export function entryRedirect(hash: string, phone: boolean): string | null {
  return phone && (hash === '' || hash === '#') ? START_ROUTE : null
}
