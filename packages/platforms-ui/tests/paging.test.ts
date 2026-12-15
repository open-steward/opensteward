/**
 * Paging: with `pageSize`, the grid shows that many cards and a "Show more"
 * button adds the next page. Every card is a logo request when logos are on,
 * and the full catalogue is over 1,500 cards, so rendering them all at once
 * makes the page slow on phones. Search, the vertical pills, the status pills
 * and the deep link still cover every platform; any of them starts again from
 * the first page. Without `pageSize` the grid shows every match, as before.
 *
 * Runs the real client script through `renderPage` in
 * tests/helpers/render-grid.ts.
 */
import { describe, expect, it } from 'vitest'
import { renderPage } from './helpers/render-grid.js'
import { renderPlatformsParts, type PlatformEntry } from '../src/index.js'

const platforms: PlatformEntry[] = [
  { vertical: 'accounting', slug: 'xero', name: 'Xero', verification: 'verified' },
  { vertical: 'accounting', slug: 'fortnox', name: 'Fortnox' },
  { vertical: 'accounting', slug: 'visma', name: 'Visma' },
  { vertical: 'crm', slug: 'nutshell', name: 'Nutshell', verification: 'verified' },
  { vertical: 'crm', slug: 'pipedrive', name: 'Pipedrive' },
]

describe('paging', () => {
  it('shows every match, with no button, when no page size is set', async () => {
    const page = await renderPage(platforms)
    expect(page.shown()).toEqual(['Xero', 'Fortnox', 'Visma', 'Nutshell', 'Pipedrive'])
    expect(page.count()).toBe('Showing 5 of 5 platforms')
    expect(page.more().hidden).toBe(true)
  })

  it('shows the first page and a button for the next one', async () => {
    const page = await renderPage(platforms, { pageSize: 2 })
    expect(page.shown()).toEqual(['Xero', 'Fortnox'])
    expect(page.count()).toBe('Showing 2 of 5 platforms')
    expect(page.more()).toEqual({ hidden: false, text: 'Show 2 more' })
  })

  it('adds a page per click, and hides the button once everything is shown', async () => {
    const page = await renderPage(platforms, { pageSize: 2 })
    page.clickMore()
    expect(page.shown()).toEqual(['Xero', 'Fortnox', 'Visma', 'Nutshell'])
    expect(page.more()).toEqual({ hidden: false, text: 'Show 1 more' })
    page.clickMore()
    expect(page.shown()).toEqual(['Xero', 'Fortnox', 'Visma', 'Nutshell', 'Pipedrive'])
    expect(page.count()).toBe('Showing 5 of 5 platforms')
    expect(page.more().hidden).toBe(true)
  })

  it('counts against the whole catalogue when every match fits on one page', async () => {
    const page = await renderPage(platforms, { pageSize: 2 })
    page.click('crm')
    expect(page.shown()).toEqual(['Nutshell', 'Pipedrive'])
    expect(page.count()).toBe('Showing 2 of 5 platforms')
    expect(page.more().hidden).toBe(true)
  })

  it('searches every platform, not only the page on screen', async () => {
    const page = await renderPage(platforms, { pageSize: 2 })
    page.search('pipe')
    expect(page.shown()).toEqual(['Pipedrive'])
  })

  it('starts again from the first page when a filter changes', async () => {
    const page = await renderPage(platforms, { pageSize: 2 })
    page.clickMore()
    page.click('accounting')
    expect(page.shown()).toEqual(['Xero', 'Fortnox'])
    expect(page.more()).toEqual({ hidden: false, text: 'Show 1 more' })
    page.clickMore()
    page.clickStatus('verified')
    expect(page.shown()).toEqual(['Xero'])
    page.clickStatus('verified')
    page.search('')
    expect(page.shown()).toEqual(['Xero', 'Fortnox'])
  })

  it('starts again from the first page when the deep link changes', async () => {
    const page = await renderPage(platforms, { pageSize: 2 }, { hash: '' })
    page.clickMore()
    page.setHash('#vertical=accounting')
    expect(page.shown()).toEqual(['Xero', 'Fortnox'])
  })

  it('puts a hidden secondary button after the grid, styled without inline styles', () => {
    const { body, styles } = renderPlatformsParts()
    const button = '<button type="button" class="btn btn--secondary providers-more" id="more" hidden>Show more</button>'
    expect(body).toContain(button)
    expect(body.indexOf(button)).toBeGreaterThan(body.indexOf('id="grid"'))
    expect(styles).toMatch(/\.providers-more\[hidden\]\s*\{\s*display:\s*none;\s*\}/)
  })

  it('ignores a page size that is not a positive whole number', async () => {
    for (const pageSize of [0, -3, 1.5, Number.NaN]) {
      const page = await renderPage(platforms, { pageSize })
      expect(page.shown()).toHaveLength(5)
    }
  })
})
