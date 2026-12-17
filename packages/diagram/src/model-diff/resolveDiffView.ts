import type { CompareViewMode } from '@likec4/core/compute-view'
import type { LikeC4Model, LikeC4ViewModel } from '@likec4/core/model'
import type { aux, DiffId, DiffSummary, LayoutedView, LayoutType, ProjectDiffs } from '@likec4/core/types'
import type { ModelDiffViewStatus } from './ModelDiffPanel'
import { compareLookupModel, filterCompareView } from '@likec4/core/compute-view'

export type ResolvedDiffView =
  | {
    type: 'view'
    view: LayoutedView
    /** Model that the detail popups of this view read */
    likec4model: LikeC4Model
    diffId: DiffId | null
    status: ModelDiffViewStatus | null
    isComparing: boolean
  }
  | {
    type: 'pick-diff'
    /** Diffs that have the view */
    owners: ReadonlyArray<DiffSummary>
    diffId: DiffId | null
  }
  | { type: 'not-found' }

export interface ResolveDiffViewInput {
  likec4model: LikeC4Model.Layouted
  diffs: ProjectDiffs | null | undefined
  viewId: string
  diffId: string | null
  /** @default 'changes' */
  mode?: CompareViewMode | undefined
  layoutType: LayoutType
}

/**
 * Decides what a view shows for a diff and a mode.
 * If no diff has the requested id, `unknownDiff` holds that id and the view resolves as if no diff were selected.
 */
export function resolveDiffView(input: ResolveDiffViewInput): ResolvedDiffView & { unknownDiff: string | null } {
  const diff = input.diffId ? input.diffs?.diffs.find(d => d.id === input.diffId) ?? null : null
  return {
    ...resolve(input, diff),
    unknownDiff: input.diffId && !diff ? input.diffId : null,
  }
}

function resolve(input: ResolveDiffViewInput, diff: DiffSummary | null): ResolvedDiffView {
  const { likec4model, diffs, viewId, mode = 'changes', layoutType } = input
  const saved = likec4model.findView(viewId)
  const owners = diffs?.diffs.filter(d => d.views.some(v => v.id === viewId)) ?? []

  const plain = (
    viewModel: LikeC4ViewModel.Layouted<aux.UnknownLayouted>,
    diffId: DiffId | null,
  ): ResolvedDiffView => ({
    type: 'view',
    // A view model that is not layouted renders an error in the view components
    view: layoutType === 'auto' || !viewModel.isLayouted() ? viewModel.$view : viewModel.$layouted,
    likec4model,
    diffId,
    status: diffId ? 'unchanged' : null,
    isComparing: false,
  })

  if (!diff) {
    switch (true) {
      case !!saved:
        return plain(saved, null)
      case owners.length === 1:
        return resolve(input, owners[0]!)
      case owners.length > 1:
        return { type: 'pick-diff', owners, diffId: null }
      default:
        return { type: 'not-found' }
    }
  }

  const compare = diffs?.views[diff.id]?.[viewId]
  switch (true) {
    case !!compare: {
      const view = filterCompareView(compare, mode)
      return {
        type: 'view',
        view,
        likec4model: compareLookupModel(likec4model, { diffId: diff.id, mode, view }),
        diffId: diff.id,
        status: saved ? 'changed' : 'only-in-diff',
        isComparing: true,
      }
    }
    case !!saved:
      return plain(saved, diff.id)
    case owners.length > 0:
      return { type: 'pick-diff', owners, diffId: diff.id }
    default:
      return { type: 'not-found' }
  }
}
