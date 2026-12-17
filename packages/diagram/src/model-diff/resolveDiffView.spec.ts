import type { LikeC4Model } from '@likec4/core/model'
import type { ProjectDiffs } from '../LikeC4ModelProvider'
import { Builder } from '@likec4/core/builder'
import { computeCompareViews, computeLikeC4Model, createCompareModels } from '@likec4/core/compute-view'
import {
  type DiffSummary,
  type LayoutedView,
  type ModelDiff,
  type ParsedLikeC4ModelData,
  DiffId,
} from '@likec4/core/types'
import { describe, expect, it } from 'vitest'
import { resolveDiffView } from './resolveDiffView'

const parsed: ParsedLikeC4ModelData = Builder
  .specification({ elements: { actor: {}, system: {} } })
  .model(({ actor, system, rel }, _) =>
    _(
      actor('customer'),
      system('legacy', 'Legacy API'),
      system('other', 'Other'),
      rel('customer', 'legacy', { title: 'uses' }),
    )
  )
  .views(({ view, $include }, _) =>
    _(
      view('index', $include('*')),
      view('others', $include('other')),
      view('checkout', $include('*')),
      view('shared', $include('customer')),
    )
  )
  .build()

const { checkout, shared, ...savedViews } = parsed.views

const data: ParsedLikeC4ModelData = {
  ...parsed,
  views: savedViews,
  diffs: {
    [DiffId('rfc1')]: {
      id: DiffId('rfc1'),
      title: 'RFC 1: New API',
      remove: { elements: ['legacy'], relations: [] },
      add: {
        elements: { api: { id: 'api', kind: 'system', title: 'New API', style: {} } },
        relations: {
          'diff-rel-1': { id: 'diff-rel-1', source: { model: 'customer' }, target: { model: 'api' }, title: 'uses' },
        },
      },
      modify: { elements: {} },
      views: { checkout, shared },
    } as unknown as ModelDiff,
    [DiffId('rfc2')]: {
      id: DiffId('rfc2'),
      title: null,
      remove: { elements: [], relations: [] },
      add: { elements: {}, relations: {} },
      modify: { elements: {} },
      views: { shared },
    } as unknown as ModelDiff,
  },
}

// The tests use a computed model as a layouted one, so its views render with their computed nodes
const likec4model = computeLikeC4Model(data) as unknown as LikeC4Model.Layouted

/**
 * Builds the summaries and compare views in the shape that `likec4:diffs` provides.
 * Each diff lists the views it changes.
 */
function projectDiffs(): ProjectDiffs {
  const summaries: DiffSummary[] = []
  const views: Record<string, Record<string, LayoutedView>> = {}
  for (const diff of Object.values(data.diffs ?? {})) {
    const changed = computeCompareViews(data, createCompareModels(data, diff.id)!).filter(r => r.isAffected)
    summaries.push({
      id: diff.id,
      title: diff.title,
      description: null,
      added: { elements: 0, relations: 0 },
      removed: { elements: 0, relations: 0 },
      modified: { elements: 0 },
      views: changed.map(r => ({ id: r.view.id, title: r.view.title, nodes: r.nodes, edges: r.edges })),
    })
    views[diff.id] = Object.fromEntries(changed.map(r => [r.view.id, r.view as unknown as LayoutedView]))
  }
  return { diffs: summaries, views }
}

const diffs = projectDiffs()

function resolve(viewId: string, diffId: string | null, mode?: 'as-is' | 'changes' | 'to-be') {
  return resolveDiffView({ likec4model, diffs, viewId, diffId, mode, layoutType: 'manual' })
}

function nodeIds(result: ReturnType<typeof resolve>) {
  return result.type === 'view' ? result.view.nodes.map(n => n.id).sort() : []
}

function diffStatuses(result: ReturnType<typeof resolve>) {
  return result.type === 'view' ? Object.fromEntries(result.view.nodes.map(n => [n.id, n.diffStatus ?? null])) : {}
}

function lookupTitle(result: ReturnType<typeof resolve>, elementId: string) {
  return result.type === 'view' ? result.likec4model.findElement(elementId)?.title ?? null : null
}

describe('resolveDiffView', () => {
  it('shows the compare view without removed elements in to-be mode', () => {
    // GIVEN
    const viewId = 'index'

    // WHEN
    const result = resolve(viewId, 'rfc1', 'to-be')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'changed', isComparing: true })
    expect(nodeIds(result)).toEqual(['api', 'customer', 'other'])
    expect(diffStatuses(result)).toEqual({ api: null, customer: null, other: null })
    expect(lookupTitle(result, 'api')).toBe('New API')
  })

  it('shows the compare view without added elements in as-is mode', () => {
    // GIVEN
    const viewId = 'index'

    // WHEN
    const result = resolve(viewId, 'rfc1', 'as-is')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'changed', isComparing: true })
    expect(nodeIds(result)).toEqual(['customer', 'legacy', 'other'])
    expect(lookupTitle(result, 'api')).toBeNull()
  })

  it('marks added and removed elements in changes mode', () => {
    // GIVEN
    const viewId = 'index'

    // WHEN
    const result = resolve(viewId, 'rfc1', 'changes')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'changed', isComparing: true })
    expect(diffStatuses(result)).toMatchObject({ api: 'added', legacy: 'removed' })
  })

  it('uses changes mode by default', () => {
    // GIVEN
    const viewId = 'index'

    // WHEN
    const result = resolve(viewId, 'rfc1')

    // THEN
    expect(diffStatuses(result)).toMatchObject({ api: 'added', legacy: 'removed' })
  })

  it('shows the saved view when the diff leaves it unchanged', () => {
    // GIVEN
    const viewId = 'others'

    // WHEN
    const result = resolve(viewId, 'rfc1', 'to-be')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'unchanged', isComparing: false })
    expect(nodeIds(result)).toEqual(['other'])
  })

  it('shows the saved view without a diff and reports an unknown diff id', () => {
    // GIVEN
    const viewId = 'index'

    // WHEN
    const result = resolve(viewId, 'typo', 'to-be')

    // THEN
    expect(result).toMatchObject({
      type: 'view',
      diffId: null,
      status: null,
      isComparing: false,
      unknownDiff: 'typo',
    })
    expect(nodeIds(result)).toEqual(['customer', 'legacy', 'other'])
  })

  it('shows a view that exists only in the selected diff', () => {
    // GIVEN
    const viewId = 'checkout'

    // WHEN
    const result = resolve(viewId, 'rfc1', 'to-be')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'only-in-diff', isComparing: true })
    expect(nodeIds(result)).toEqual(['api', 'customer', 'other'])
  })

  it('selects the only diff that has the view when no diff is selected', () => {
    // GIVEN
    const viewId = 'checkout'

    // WHEN
    const result = resolve(viewId, null, 'to-be')

    // THEN
    expect(result).toMatchObject({ type: 'view', diffId: 'rfc1', status: 'only-in-diff', isComparing: true })
    expect(nodeIds(result)).toEqual(['api', 'customer', 'other'])
  })

  it('asks to pick a diff for a view that exists in several diffs', () => {
    // GIVEN
    const viewId = 'shared'

    // WHEN
    const result = resolve(viewId, null)

    // THEN
    expect(result).toMatchObject({ type: 'pick-diff', diffId: null })
    expect(result.type === 'pick-diff' && result.owners.map(d => d.id)).toEqual(['rfc1', 'rfc2'])
  })

  it('asks to pick a diff when the view exists only in another diff', () => {
    // GIVEN
    const viewId = 'checkout'

    // WHEN
    const result = resolve(viewId, 'rfc2')

    // THEN
    expect(result).toMatchObject({ type: 'pick-diff', diffId: 'rfc2' })
    expect(result.type === 'pick-diff' && result.owners.map(d => d.id)).toEqual(['rfc1'])
  })

  it('finds no view that neither the model nor a diff provides', () => {
    // GIVEN
    const viewId = 'missing'

    // WHEN
    const withoutDiff = resolve(viewId, null)
    const withDiff = resolve(viewId, 'rfc1')

    // THEN
    expect(withoutDiff.type).toBe('not-found')
    expect(withDiff.type).toBe('not-found')
  })
})
