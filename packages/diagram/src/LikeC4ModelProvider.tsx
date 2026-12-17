import type { LikeC4Model } from '@likec4/core/model'
import type { ProjectDiffs } from '@likec4/core/types'
import type { PropsWithChildren } from 'react'
import type { JSX } from 'react/jsx-runtime'
import { LikeC4ModelContextProvider, LikeC4ModelDiffsContextProvider } from './context/LikeC4ModelContext'

export type { ProjectDiffs }

export interface LikeC4ModelProviderProps {
  likec4model: LikeC4Model<any>
  /** Diffs of the project with their compare views, as `likec4:diffs` provides them */
  diffs?: ProjectDiffs | undefined
}

/**
 * Ensures LikeC4Model context
 */
export function LikeC4ModelProvider({
  children,
  likec4model,
  diffs,
}: PropsWithChildren<LikeC4ModelProviderProps>): JSX.Element {
  return (
    <LikeC4ModelContextProvider value={likec4model}>
      <LikeC4ModelDiffsContextProvider value={diffs ?? null}>
        {children}
      </LikeC4ModelDiffsContextProvider>
    </LikeC4ModelContextProvider>
  )
}
