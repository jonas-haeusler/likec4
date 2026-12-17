import type { LayoutedView, ProjectDiffs } from '@likec4/core/types'
import JSON5 from 'json5'
import { logGenerating } from '../logger'
import { type ProjectVirtualModule, generateCombinedProjects } from './_shared'

const code = (data: ProjectDiffs) => `
import { atom } from 'likec4/vite-plugin/internal'

export let $diffs = atom(${JSON5.stringify(data)})

if (import.meta.hot) {
  import.meta.hot.accept(md => {
    import.meta.hot.data.$update ??= (data) => {
      $diffs.set(data)
    }
    const update = md.$diffs?.get()
    if (update) {
      import.meta.hot.data.$update(update)
    } else {
      import.meta.hot.invalidate()
    }
  })
}
`

export const projectDiffsModule: ProjectVirtualModule = {
  name: 'diffs',
  hmr: true,
  async load({ likec4, project }) {
    logGenerating('diffs', project.id)
    const diffs = await likec4.modelDiffs.list(project.id)
    const views: Record<string, Record<string, LayoutedView>> = {}
    for (const diff of diffs) {
      const byView: Record<string, LayoutedView> = {}
      for (const { id: viewId } of diff.views) {
        const view = await likec4.modelDiffs.layoutCompareView({ projectId: project.id, diffId: diff.id, viewId })
        if (view) {
          byView[viewId] = view
        }
      }
      views[diff.id] = byView
    }
    return {
      code: code({ diffs, views }),
      moduleType: 'js',
    }
  },
}

export const diffsModule = generateCombinedProjects('diffs', 'loadDiffs')
