import { type Page, expect, test } from '@playwright/test'
import { canvas } from '../helpers/selectors'
import { TIMEOUT_CANVAS } from '../helpers/timeouts'

const DIFFS_PROJECT = 'model-diffs'
const PROJECT_WITHOUT_DIFFS = 'e2e'
const DIFF_TITLE = 'RFC 1: New API'
const MODEL_STATE_SELECTOR = 'input[aria-label="Model state"]'

function viewUrl(project: string, viewId: string): string {
  return `/project/${encodeURIComponent(project)}/view/${encodeURIComponent(viewId)}/`
}

function node(page: Page, title: string) {
  return page.locator('.react-flow__node').filter({ hasText: title })
}

test.describe('Static build: model diffs', () => {
  test('compare view shows the diff in changes and to-be modes', async ({ page }) => {
    await page.goto(viewUrl(DIFFS_PROJECT, 'index'))
    await expect(canvas(page)).toBeVisible({ timeout: TIMEOUT_CANVAS })
    await expect(node(page, 'New API')).toHaveCount(0)

    await page.locator(MODEL_STATE_SELECTOR).click()
    await page.getByRole('option', { name: DIFF_TITLE }).click()

    await expect(page.getByText('This view is changed by the diff')).toBeVisible()
    await expect(node(page, 'New API')).toHaveClass(/likec4-diff-added/)
    await expect(node(page, 'Legacy API')).toHaveClass(/likec4-diff-removed/)

    await page.getByText('To-be', { exact: true }).click()
    await expect(node(page, 'New API')).toBeVisible()
    await expect(node(page, 'Legacy API')).toHaveCount(0)
  })

  test('projects without diffs show no model state selector', async ({ page }) => {
    await page.goto(viewUrl(PROJECT_WITHOUT_DIFFS, 'index'))
    await expect(canvas(page)).toBeVisible({ timeout: TIMEOUT_CANVAS })
    await expect(page.locator(MODEL_STATE_SELECTOR)).toHaveCount(0)
  })

  test('web component renders the view with the diff applied', async ({ page }) => {
    // GIVEN
    await page.route('**/webcomponent-diff.html', route =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<likec4-view view-id="index" diff="rfc1" diff-mode="to-be"></likec4-view>
               <script src="/model-diffs-views.js"></script>`,
      }))

    // WHEN
    await page.goto('/webcomponent-diff.html')

    // THEN
    await expect(node(page, 'New API')).toBeVisible({ timeout: TIMEOUT_CANVAS })
    await expect(node(page, 'Legacy API')).toHaveCount(0)

    // WHEN
    await node(page, 'New API').click()
    await page.locator('dialog[open]').getByText('As-is', { exact: true }).click()

    // THEN
    await expect(page.locator('dialog[open] .react-flow__node').filter({ hasText: 'Legacy API' })).toBeVisible()
  })

  test('web component overlay keeps rfc1 after picking As-is on a view that exists only in rfc1', async ({ page }) => {
    // GIVEN
    await page.route('**/webcomponent-owner-diff.html', route =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<likec4-view view-id="index" diff="rfc1" diff-mode="to-be"></likec4-view>
               <script src="/model-diffs-views.js"></script>`,
      }))
    await page.goto('/webcomponent-owner-diff.html')
    await node(page, 'New API').click({ timeout: TIMEOUT_CANVAS })
    const overlay = page.locator('dialog[open]')
    const overlayNode = (title: string) => overlay.locator('.react-flow__node').filter({ hasText: title })
    await overlayNode('New API').hover()
    await overlayNode('New API').getByRole('button', { name: 'Navigate to view' }).click()
    await expect(overlay.getByText('This view exists only in this diff')).toBeVisible()

    // WHEN
    await overlay.locator(MODEL_STATE_SELECTOR).click()
    await overlay.getByRole('option', { name: 'As-is (no diff)' }).click()
    await overlay.locator('button:has(.tabler-icon-arrow-left)').click()

    // THEN
    await expect(overlay.getByText('This view is changed by the diff')).toBeVisible()
    await expect(overlayNode('New API')).toBeVisible()
    await expect(overlayNode('Legacy API')).toHaveCount(0)
  })
})
