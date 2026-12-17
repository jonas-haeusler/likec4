import type { CompareViewMode } from '@likec4/core/compute-view'
import type * as t from '@likec4/core/types'
import type { CSSProperties, ReactNode } from 'react'
import type { LikeC4DiagramEventHandlers, LikeC4DiagramProperties } from './LikeC4Diagram.props'
import { cx } from '@likec4/styles/css'
import { ErrorMessage, ViewNotFound } from './components/ViewNotFound'
import { LikeC4ModelContextProvider } from './context/LikeC4ModelContext'
import { customizable } from './customization/customizable'
import { useOptionalLikeC4Model } from './hooks/useLikeC4Model'
import { LikeC4Diagram } from './LikeC4Diagram'
import { DiffOnlyViewNotice } from './model-diff/DiffOnlyViewNotice'
import { useResolvedDiffView } from './model-diff/useResolvedDiffView'
import { ShadowRoot } from './shadowroot'
import { pickViewBounds } from './utils'

export type ReactLikeC4Props<A extends t.Any = t.Any> =
  & {
    viewId: t.aux.ViewId<A>

    /**
     * Layout to display
     * - `auto`: auto-layouted from the current sources
     * - `manual`: manually layouted (if available, falls back to `auto`)
     *
     * Uncontrolled initial value, use `onLayoutTypeChange` to control it.
     *
     * @default 'manual'
     */
    layoutType?: t.LayoutType | undefined

    /**
     * Keep aspect ratio of the diagram
     *
     * @default false
     */
    keepAspectRatio?: boolean | undefined

    /**
     * By default determined by the user's system preferences.
     */
    colorScheme?: 'light' | 'dark' | undefined

    /**
     * LikeC4 views are using 'IBM Plex Sans Variable' font.
     * By default, component injects the CSS to document head.
     * Set to false if you want to handle the font yourself.
     *
     * @default true
     */
    injectFontCss?: boolean | undefined

    style?: CSSProperties | undefined

    mantineTheme?: any

    /** Function to generate nonce attribute added to all generated `<style />` tags */
    styleNonce?: string | (() => string | undefined) | undefined

    /**
     * Id of the model diff to apply. An unknown id renders the view without a diff and logs a warning.
     */
    diff?: string | undefined

    /**
     * How to show the diff: `as-is` shows the model before it, `changes` shows both states,
     * `to-be` shows the model after it.
     * @default 'changes'
     */
    diffMode?: CompareViewMode | undefined

    children?: ReactNode | undefined
  }
  & Omit<LikeC4DiagramProperties<A>, 'view'>
  & LikeC4DiagramEventHandlers<A>

/**
 * Ready-to-use component to display embedded LikeC4 view, same as {@link LikeC4View}
 * But provides more control over the diagram
 *
 * Component is wrapped in ShadowRoot to isolate styles.
 */
export const ReactLikeC4 = customizable('ReactLikeC4')(
  <A extends t.Any = t.Any>(properties: ReactLikeC4Props<A>) => {
    let {
      viewId,
      layoutType = 'manual',
      className,
      colorScheme,
      injectFontCss = true,
      enableNotations,
      keepAspectRatio,
      style,
      mantineTheme,
      styleNonce,
      diff,
      diffMode,
      ...props
    } = properties
    const likec4model = useOptionalLikeC4Model()
    const resolved = useResolvedDiffView({ viewId, diffId: diff ?? null, mode: diffMode, layoutType })

    if (!likec4model) {
      return (
        <ErrorMessage>
          LikeC4Model not found. Make sure you provided LikeC4ModelProvider.
        </ErrorMessage>
      )
    }

    if (resolved.type === 'not-found') {
      return <ViewNotFound viewId={viewId} />
    }

    const viewModel = likec4model.findView(viewId)

    if (viewModel && !viewModel.isLayouted()) {
      return (
        <ErrorMessage>
          LikeC4 View "${viewId}" is not layouted. Make sure you have LikeC4ModelProvider with layouted model.
        </ErrorMessage>
      )
    }

    const view = resolved.type === 'view' ? resolved.view : null

    const bounds = view ? pickViewBounds(view, props.dynamicViewVariant) : false

    const hasNotations = !!enableNotations && (view?.notation?.nodes?.length ?? 0) > 0

    return (
      <ShadowRoot
        injectFontCss={injectFontCss}
        theme={mantineTheme}
        colorScheme={colorScheme}
        styleNonce={styleNonce}
        keepAspectRatio={keepAspectRatio ? bounds : false}
        className={cx(
          'likec4-view',
          className,
        )}
        style={style}>
        {resolved.type === 'view'
          ? (
            <LikeC4ModelContextProvider value={resolved.likec4model}>
              <LikeC4Diagram
                view={resolved.view}
                enableNotations={hasNotations}
                {...props}
                {...resolved.isComparing && { enableDynamicViewWalkthrough: false, enableCompareWithLatest: false }}
              />
            </LikeC4ModelContextProvider>
          )
          : <DiffOnlyViewNotice owners={resolved.owners} />}
      </ShadowRoot>
    )
  },
)
