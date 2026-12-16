/**
 * `#status=<key>` — the deep link that opens the catalog on one status pill,
 * as `#vertical=<slug>` does for a vertical (vertical-deep-link.test.ts). The
 * website's "which adapters are verified" links use `#status=verified`, so a
 * reader lands on the search with only those cards under it.
 *
 * The same opt-in rule: until a `#status=` hash has been seen, status clicks
 * never write the address bar (status-filters.test.ts).
 */
import { describe, expect, it } from 'vitest'
import { renderPage } from './helpers/render-grid.js'
import { type PlatformEntry } from '../src/index.js'

const platforms: PlatformEntry[] = [
  { vertical: 'accounting', slug: 'xero', name: 'Xero', verification: 'verified' },
  { vertical: 'accounting', slug: 'visma', name: 'Visma', unsupported: { reason: 'No public API' } },
  { vertical: 'crm', slug: 'nutshell', name: 'Nutshell', verification: 'verified' },
  { vertical: 'crm', slug: 'pipedrive', name: 'Pipedrive' },
]
const ALL = ['Xero', 'Visma', 'Nutshell', 'Pipedrive']

describe('status deep link', () => {
  it('selects and filters to the status named in the hash', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    expect(page.pressedStatus()).toBe('verified')
    expect(page.pressed()).toBe('all')
    expect(page.shown()).toEqual(['Xero', 'Nutshell'])
  })

  it('opens on Unsupported too', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=unsupported' })
    expect(page.pressedStatus()).toBe('unsupported')
    expect(page.shown()).toEqual(['Visma'])
  })

  it.each(['#status=nope', '#status=', '#status=%E0%A4%A', '#status=toString', '#x&status=verified', '#verification'])(
    'keeps All for an unknown or unrelated hash (%s)',
    async (hash) => {
      const page = await renderPage(platforms, {}, { hash })
      expect(page.pressedStatus()).toBe('all')
      expect(page.shown()).toEqual(ALL)
    },
  )

  it('follows a hash change to another status, and back to All when the hash is cleared', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    page.setHash('#status=unsupported')
    expect(page.pressedStatus()).toBe('unsupported')
    expect(page.shown()).toEqual(['Visma'])
    page.setHash('')
    expect(page.pressedStatus()).toBe('all')
    expect(page.shown()).toEqual(ALL)
  })

  it('ignores a hash change to an in-page anchor', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    page.setHash('#verification')
    expect(page.pressedStatus()).toBe('verified')
  })

  it('keeps a deep-linked URL in step with the status pills it clicks', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    page.clickStatus('unsupported')
    expect(page.hash()).toBe('#status=unsupported')
    page.clickStatus('all')
    expect(page.hash()).toBe('')
    page.clickStatus('verified')
    expect(page.hash()).toBe('#status=verified')
  })

  it('leaves its URL alone when a vertical pill is picked, and ANDs the two', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    page.click('crm')
    expect(page.hash()).toBe('#status=verified')
    expect(page.shown()).toEqual(['Nutshell'])
  })

  it('opts in when a #status= hash arrives later, keeping the vertical picked by hand', async () => {
    const page = await renderPage(platforms, {}, { hash: '' })
    page.click('accounting')
    page.setHash('#status=verified')
    expect(page.pressedStatus()).toBe('verified')
    expect(page.pressed()).toBe('accounting')
    expect(page.shown()).toEqual(['Xero'])
    page.clickStatus('unsupported')
    expect(page.hash()).toBe('#status=unsupported')
  })
})
