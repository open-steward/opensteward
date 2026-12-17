/**
 * The pill counts. Each pill counts the platforms its click would show: the
 * other row's choice and the search apply, the pill's own row's choice does
 * not (a row's numbers are its alternatives). So picking Accounting recounts
 * the status pills within Accounting, picking Verified recounts the vertical
 * pills within Verified, and typing in the search box recounts both. A pill
 * that would show nothing reads 0 and stays clickable.
 *
 * Runs the real client script through `renderPage` in
 * tests/helpers/render-grid.ts.
 */
import { describe, expect, it } from 'vitest'
import { renderPage } from './helpers/render-grid.js'
import type { PlatformEntry } from '../src/index.js'

const platforms: PlatformEntry[] = [
  { vertical: 'accounting', slug: 'xero', name: 'Xero', verification: 'verified' },
  { vertical: 'accounting', slug: 'fortnox', name: 'Fortnox', verification: 'unit-tested' },
  { vertical: 'accounting', slug: 'visma', name: 'Visma', unsupported: { reason: 'No public API' } },
  { vertical: 'crm', slug: 'nutshell', name: 'Nutshell', verification: 'verified' },
  { vertical: 'crm', slug: 'pipedrive', name: 'Pipedrive', unsupported: { reason: 'Partner-only' } },
  { vertical: 'payments', slug: 'stripe', name: 'Stripe', verification: 'unit-tested' },
]
const VERTICAL_TOTALS = ['All · 6', 'Accounting · 3', 'CRM · 2', 'Payments · 1']
const STATUS_TOTALS = ['All · 6', 'Verified · 2', 'Unsupported · 2']

describe('pill counts', () => {
  it('count every platform on both rows before any choice', async () => {
    const page = await renderPage(platforms)
    expect(page.verticalLabels()).toEqual(VERTICAL_TOTALS)
    expect(page.statusLabels()).toEqual(STATUS_TOTALS)
  })

  it('recount the status row within the picked vertical, and leave the vertical row as it was', async () => {
    const page = await renderPage(platforms)
    page.click('accounting')
    expect(page.statusLabels()).toEqual(['All · 3', 'Verified · 1', 'Unsupported · 1'])
    expect(page.verticalLabels()).toEqual(VERTICAL_TOTALS)
  })

  it('recount the vertical row within the picked status, zero included, and leave the status row as it was', async () => {
    const page = await renderPage(platforms)
    page.clickStatus('verified')
    expect(page.verticalLabels()).toEqual(['All · 2', 'Accounting · 1', 'CRM · 1', 'Payments · 0'])
    expect(page.statusLabels()).toEqual(STATUS_TOTALS)
  })

  it('count each row within the other when both are picked, matching the cards shown', async () => {
    const page = await renderPage(platforms)
    page.click('crm')
    page.clickStatus('unsupported')
    expect(page.verticalLabels()).toEqual(['All · 2', 'Accounting · 1', 'CRM · 1', 'Payments · 0'])
    expect(page.statusLabels()).toEqual(['All · 2', 'Verified · 1', 'Unsupported · 1'])
    expect(page.shown()).toEqual(['Pipedrive'])
  })

  it('recount both rows within the search, and go back when it is cleared', async () => {
    const page = await renderPage(platforms)
    page.search('crm')
    expect(page.verticalLabels()).toEqual(['All · 2', 'Accounting · 0', 'CRM · 2', 'Payments · 0'])
    expect(page.statusLabels()).toEqual(['All · 2', 'Verified · 1', 'Unsupported · 1'])
    page.search('')
    expect(page.verticalLabels()).toEqual(VERTICAL_TOTALS)
    expect(page.statusLabels()).toEqual(STATUS_TOTALS)
  })

  it('go back to the totals when both choices are cleared', async () => {
    const page = await renderPage(platforms)
    page.click('crm')
    page.clickStatus('verified')
    page.click('crm')
    page.clickStatus('verified')
    expect(page.verticalLabels()).toEqual(VERTICAL_TOTALS)
    expect(page.statusLabels()).toEqual(STATUS_TOTALS)
  })

  it('keep a zero pill clickable: it shows no cards', async () => {
    const page = await renderPage(platforms)
    page.clickStatus('verified')
    page.click('payments')
    expect(page.pressed()).toBe('payments')
    expect(page.shown()).toEqual([])
  })

  it('count within a status a #status= link opened on', async () => {
    const page = await renderPage(platforms, {}, { hash: '#status=verified' })
    expect(page.verticalLabels()).toEqual(['All · 2', 'Accounting · 1', 'CRM · 1', 'Payments · 0'])
    expect(page.statusLabels()).toEqual(STATUS_TOTALS)
  })

  it('count within a vertical a #vertical= link opened on', async () => {
    const page = await renderPage(platforms, {}, { hash: '#vertical=crm' })
    expect(page.statusLabels()).toEqual(['All · 2', 'Verified · 1', 'Unsupported · 1'])
    expect(page.verticalLabels()).toEqual(VERTICAL_TOTALS)
  })
})
