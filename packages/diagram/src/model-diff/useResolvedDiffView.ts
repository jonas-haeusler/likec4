import type { CompareViewMode } from '@likec4/core/compute-view'
import type { LayoutType } from '@likec4/core/types'
import { useEffect, useMemo } from 'react'
import { useLikeC4ModelDiffs, useOptionalLikeC4Model } from '../context/LikeC4ModelContext'
import { type ResolvedDiffView, resolveDiffView } from './resolveDiffView'

const warnedUnknownDiffs = new Set<string>()

/**
 * Resolves what a view shows for a diff and a mode, with the model and diffs of the nearest LikeC4ModelProvider.
 * Logs one warning per unknown diff id on the page.
 * With `viewId` set to `null`, it returns `not-found` and builds no compare model.
 * A closed browser overlay passes `null`.
 */
export function useResolvedDiffView({ viewId, diffId, mode, layoutType }: {
  viewId: string | null
  diffId: string | null
  mode: CompareViewMode | undefined
  layoutType: LayoutType
}): ResolvedDiffView {
  const likec4model = useOptionalLikeC4Model()
  const diffs = useLikeC4ModelDiffs()
  const resolved = useMemo(
    () =>
      likec4model && viewId !== null
        ? resolveDiffView({ likec4model, diffs, viewId, diffId, mode, layoutType })
        : { type: 'not-found' as const, unknownDiff: null },
    [likec4model, diffs, viewId, diffId, mode, layoutType],
  )

  const unknownDiff = resolved.unknownDiff
  useEffect(() => {
    if (unknownDiff && !warnedUnknownDiffs.has(unknownDiff)) {
      warnedUnknownDiffs.add(unknownDiff)
      console.warn(`LikeC4: diff '${unknownDiff}' not found. The view renders without a diff.`)
    }
  }, [unknownDiff])

  return resolved
}
