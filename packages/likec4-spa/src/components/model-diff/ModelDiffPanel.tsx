import type { DiffId, ViewId } from '@likec4/core/types'
import { type ModelDiffViewStatus, ModelDiffPanel as DiagramModelDiffPanel } from '@likec4/diagram'
import { Box } from '@mantine/core'
import { useStore } from '@nanostores/react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { memo, useEffect } from 'react'
import { useLikeC4ProjectContext } from '../../context/safeCtx'
import { useModelDiffState } from './state'

function viewStatus(existsOnlyInDiff: boolean, changed: boolean): ModelDiffViewStatus {
  switch (true) {
    case existsOnlyInDiff:
      return 'only-in-diff'
    case changed:
      return 'changed'
    default:
      return 'unchanged'
  }
}

/**
 * A view that only a diff introduces opens with that diff selected,
 * if exactly one diff introduces it and no diff is selected yet.
 * Call it only where the view has neither a saved view nor a compare view.
 */
export function useSelectOwnerDiff(owners: ReadonlyArray<DiffId>) {
  const navigate = useNavigate()
  const diffParam = useSearch({
    from: '__root__',
    select: (search) => search.diff ?? null,
  })
  const { selectDiff } = useLikeC4ProjectContext()
  const { diffId } = useModelDiffState()
  const owner = owners.length === 1 ? owners[0] : undefined
  useEffect(() => {
    if (!owner || diffParam || diffId) {
      return
    }
    selectDiff(owner)
    void navigate({
      to: './',
      replace: true,
      search: (prev) => ({ ...prev, diff: owner }),
    })
  }, [owner, diffParam, diffId, selectDiff, navigate])
}

/**
 * Model state selector (as-is or a diff) and compare mode.
 * Renders nothing if the project has no diffs.
 */
export const ModelDiffPanel = memo(({ viewId }: { viewId: ViewId }) => {
  const hasDiffs = useStore(useLikeC4ProjectContext().$hasDiffs)
  if (!hasDiffs) {
    return null
  }
  return <ModelDiffPanelContent viewId={viewId} />
})
ModelDiffPanel.displayName = 'ModelDiffPanel'

function ModelDiffPanelContent({ viewId }: { viewId: ViewId }) {
  const { selectDiff, selectCompareMode, $diffs, $diffViews, $viewmodel } = useLikeC4ProjectContext()
  const diffs = useStore($diffs)
  const diffViews = useStore($diffViews)
  const viewModel = useStore($viewmodel(viewId))
  const { diffId, mode } = useModelDiffState()
  const navigate = useNavigate()

  const existsInDiff = !!diffViews?.[viewId]
  const existsOnlyInDiff = existsInDiff && !viewModel

  const chooseDiff = (next: DiffId | null) => {
    selectDiff(next)
    void navigate({
      to: './',
      replace: true,
      search: (prev) => ({ ...prev, diff: next ?? undefined }),
    })
  }

  return (
    <Box pos="absolute" top={56} right={12} style={{ zIndex: 20 }}>
      <DiagramModelDiffPanel
        diffs={diffs}
        diffId={diffId}
        onDiffChange={chooseDiff}
        mode={mode}
        onModeChange={selectCompareMode}
        viewStatus={viewStatus(existsOnlyInDiff, existsInDiff)}
      />
    </Box>
  )
}
