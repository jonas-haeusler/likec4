import type { CompareViewMode } from '@likec4/core/compute-view'
import type * as t from '@likec4/core/types'
import type { CSSProperties, ReactNode } from 'react'
import type {
  ElementIconRenderer,
  NodeRenderers,
  OverrideReactFlowProps,
  PaddingWithUnit,
  ViewPadding,
} from './LikeC4Diagram.props'
import { css, cx } from '@likec4/styles/css'
import { Box } from '@likec4/styles/jsx'
import { ActionIcon } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { useState } from 'react'
import { isBoolean } from 'remeda'
import { FitViewPaddings } from './base/const'
import { ErrorMessage } from './components/ViewNotFound'
import { LikeC4ModelContextProvider, useLikeC4ModelDiffs } from './context/LikeC4ModelContext'
import { customizable } from './customization/customizable'
import { useOptionalLikeC4Model } from './hooks/useLikeC4Model'
import { useUpdateEffect } from './hooks/useUpdateEffect'
import { LikeC4Diagram } from './LikeC4Diagram'
import { DiffOnlyViewNotice } from './model-diff/DiffOnlyViewNotice'
import { ModelDiffPanel } from './model-diff/ModelDiffPanel'
import { useResolvedDiffView } from './model-diff/useResolvedDiffView'
import { Overlay } from './overlays/overlay/Overlay'
import { ShadowRoot } from './shadowroot'
import { stopPropagation } from './utils'
import { pickViewBounds } from './utils/view-bounds'

export interface LikeC4ViewProps<A extends t.Any = t.Any> {
  /**
   * View to display.
   */
  viewId: t.aux.ViewId<A>

  /**
   * Layout to display
   * - `auto`: auto-layouted from the current sources
   * - `manual`: manually layouted (if available, falls back to `auto`)
   *
   * @default 'manual'
   */
  layoutType?: t.LayoutType | undefined

  /**
   * Enable/disable panning
   * @default false
   */
  pannable?: boolean | undefined

  /**
   * Enable/disable zooming
   * @default false
   */
  zoomable?: boolean | undefined

  /**
   * @default true
   */
  keepAspectRatio?: boolean | undefined

  /**
   * Background pattern
   * @default 'transparent'
   */
  background?: 'dots' | 'lines' | 'cross' | 'transparent' | 'solid' | undefined

  /**
   * Click on the view opens a modal with browser.
   * You can customize or disable the browser.
   *
   * @default true
   */
  browser?: boolean | LikeC4BrowserProps | undefined

  /**
   * @default - determined by the user's system preferences.
   */
  colorScheme?: 'light' | 'dark' | undefined

  /**
   * LikeC4 views are using 'IBM Plex Sans' font.
   * By default, component injects the CSS to document head.
   * Set to false if you want to handle the font yourself.
   *
   * @default true
   */
  injectFontCss?: boolean | undefined

  /**
   * Show/hide panel with top left controls,
   * @default false
   */
  controls?: boolean | undefined

  /**
   * If set, initial viewport will show all nodes & edges
   * @default true
   */
  fitView?: boolean | undefined

  /**
   * Padding around the diagram
   * @default '16px'
   *
   * @see {@link ViewPadding}
   *
   * @example
   * ```tsx
   * <LikeC4View
   *   fitViewPadding={{
   *     x: '16px',
   *     y: 16,
   *   }}
   * />
   *
   * <LikeC4View
   *   fitViewPadding={{
   *     top: 8,
   *     right: '8px',
   *     bottom: '1px',
   *     left: '8px',
   *   }}
   * />
   * ```
   */
  fitViewPadding?: ViewPadding | undefined

  /**
   * Show back/forward navigation buttons in controls panel
   * @default false
   */
  showNavigationButtons?: undefined | boolean

  /**
   * Display notations of the view
   * @default false
   */
  enableNotations?: boolean | undefined

  /**
   * If double click on a node should enable focus mode, i.e. highlight incoming/outgoing edges
   * Conflicts with `browser` prop
   *
   * @default false
   */
  enableFocusMode?: boolean | undefined

  /**
   * If Walkthrough for dynamic views should be enabled
   * @default false
   */
  enableDynamicViewWalkthrough?: boolean | undefined

  /**
   * Default dynamic view display variant
   * @default 'diagram'
   */
  dynamicViewVariant?: t.DynamicViewDisplayVariant | undefined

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

  /**
   * Enable popup with element details
   * @default false
   */
  enableElementDetails?: boolean | undefined

  /**
   * Display element tags in the bottom left corner
   * @default false
   */
  enableElementTags?: boolean | undefined

  /**
   * Display dropdown with details on relationship's label click
   * @default false
   */
  enableRelationshipDetails?: boolean | undefined

  /**
   * Allow popup to browse relationships
   *
   * @default enableRelationshipDetails
   */
  enableRelationshipBrowser?: boolean | undefined

  /**
   * Display element notes, if they are present in the view
   *
   * @default false
   */
  enableNotes?: boolean | undefined

  /**
   * Improve performance by hiding certain elements and reducing visual effects (disable mix-blend, shadows, animations)
   *
   * @default 'auto' - will be set to true if view is pannable and has more than 3000 * 2000 pixels
   */
  reduceGraphics?: 'auto' | boolean | undefined

  where?: t.WhereOperator<A> | undefined

  /**
   * Override some react flow props
   */
  reactFlowProps?: OverrideReactFlowProps | undefined

  className?: string | undefined
  style?: CSSProperties | undefined

  /**
   * Override Mantine theme
   */
  mantineTheme?: any

  /** Function to generate nonce attribute added to all generated `<style />` tags */
  styleNonce?: string | (() => string) | undefined

  /**
   * Override node renderers
   */
  renderNodes?: NodeRenderers | undefined

  /**
   * Render custom icon for a node
   * By default, if icon is http:// or https://, it will be rendered as an image
   */
  renderIcon?: ElementIconRenderer | undefined

  /**
   * Children to render inside the diagram (not inside the browser overlay)
   */
  children?: ReactNode | undefined
}

export interface LikeC4BrowserProps {
  /**
   * Background pattern for the browser view.
   * @default 'dots'
   */
  background?: 'dots' | 'lines' | 'cross' | 'transparent' | 'solid' | undefined

  /**
   * Padding around the diagram
   * @default '16px'
   */
  fitViewPadding?: PaddingWithUnit | undefined

  /**
   * Show/hide panel with top left controls,
   *
   * @default true
   */
  controls?: boolean | undefined

  /**
   * Show back/forward navigation buttons
   * @default true
   */
  showNavigationButtons?: undefined | boolean

  /**
   * Enable search popup for elements and views
   * @default true
   */
  enableSearch?: boolean | undefined

  /**
   * If double click on a node should enable focus mode
   *
   * @default true
   */
  enableFocusMode?: boolean | undefined

  /**
   * If Walkthrough for dynamic views should be enabled
   * @default true
   */
  enableDynamicViewWalkthrough?: boolean | undefined

  /**
   * Default dynamic view display variant
   * @default 'diagram'
   */
  dynamicViewVariant?: t.DynamicViewDisplayVariant | undefined

  /**
   * Enable popup with element details
   * @default true
   */
  enableElementDetails?: boolean | undefined

  /**
   * Experimental feature to browse relationships
   *
   * @default true
   */
  enableRelationshipBrowser?: boolean | undefined

  /**
   * Display dropdown with details on relationship's label click
   * @default enableRelationshipBrowser
   */
  enableRelationshipDetails?: boolean | undefined

  /**
   * Display element tags in the bottom left corner
   * @default true
   */
  enableElementTags?: boolean | undefined

  /**
   * Display notations of the view
   * @default true
   */
  enableNotations?: boolean | undefined

  /**
   * Enable "Compare with auto layout" action when view was manually modified and out of sync with latest model
   * @default true
   */
  enableCompareWithLatest?: boolean | undefined

  /**
   * Display element notes, if they are present in the view
   *
   * @default true
   */
  enableNotes?: boolean | undefined

  /**
   * Improve performance by hiding certain elements and reducing visual effects (disable mix-blend, shadows, animations)
   *
   * @default 'auto' - will be set to true if view is pannable and has more than 3000 * 2000 pixels
   */
  reduceGraphics?: 'auto' | boolean | undefined

  className?: string | undefined

  style?: CSSProperties | undefined

  /**
   * Override some react flow props
   */
  reactFlowProps?: OverrideReactFlowProps | undefined

  /**
   * Children to render inside the browser overlay
   */
  children?: ReactNode | undefined
}

const cssInteractive = css({
  cursor: 'pointer',
  ['--mantine-cursor-pointer']: 'pointer',
  '& :where(.likec4-diagram, .likec4-compound-node, .likec4-element-node)': {
    cursor: 'pointer',
  },
})

/**
 * Ready-to-use component to display embedded LikeC4 view,
 * OnClick allows to browse the model.
 *
 * {@link ReactLikeC4} gives you more control.
 *
 * Component is wrapped in ShadowRoot to isolate styles.
 */
export const LikeC4View = customizable('LikeC4View')(<A extends t.Any = t.Any>(properties: LikeC4ViewProps<A>) => {
  let {
    viewId,
    className,
    pannable = false,
    zoomable = false,
    keepAspectRatio = true,
    colorScheme,
    injectFontCss = true,
    controls = false,
    layoutType: initialLayoutType = 'manual',
    background = 'transparent',
    browser = true,
    showNavigationButtons = false,
    enableNotations,
    enableFocusMode = false,
    enableDynamicViewWalkthrough = false,
    enableElementDetails = false,
    enableRelationshipDetails = false,
    enableRelationshipBrowser = enableRelationshipDetails,
    enableNotes = false,
    reduceGraphics = 'auto',
    mantineTheme,
    styleNonce,
    style,
    reactFlowProps,
    renderNodes,
    children,
    diff,
    diffMode,
    ...props
  } = properties
  const likec4model = useOptionalLikeC4Model()
  const diffs = useLikeC4ModelDiffs()
  const [layoutType, setLayoutType] = useState(initialLayoutType)
  const [browserViewId, _onNavigateTo] = useState(null as t.aux.ViewId<t.aux.UnknownLayouted> | null)

  const inline = useResolvedDiffView({ viewId, diffId: diff ?? null, mode: diffMode, layoutType: initialLayoutType })

  // The overlay keeps its own diff and mode until the element unmounts or the props change
  const [overlayDiff, setOverlayDiff] = useState({ diffId: diff ?? null, mode: diffMode ?? 'changes' })
  useUpdateEffect(() => {
    setOverlayDiff({ diffId: diff ?? null, mode: diffMode ?? 'changes' })
  }, [diff, diffMode])
  const resolvedBrowser = useResolvedDiffView({
    viewId: browserViewId,
    diffId: overlayDiff.diffId,
    mode: overlayDiff.mode,
    layoutType,
  })
  const browserDiffId = resolvedBrowser.type === 'not-found' ? null : resolvedBrowser.diffId

  const onNavigateTo = (viewId: t.aux.ViewId<t.aux.UnknownLayouted> | null) => {
    // reset layout type if we navigate to a different view
    if (viewId && viewId !== browserViewId) {
      setLayoutType(initialLayoutType)
    }
    // A view that exists only in one diff shows that diff even when the overlay holds no diff.
    // The overlay keeps the shown diff when it leaves the view, as useSelectOwnerDiff does in the app.
    if (browserViewId) {
      setOverlayDiff(current => ({ ...current, diffId: browserDiffId }))
    }
    _onNavigateTo(viewId)
  }
  const onNavigateToThisView = () => {
    onNavigateTo(viewId)
  }
  const closeBrowser = () => {
    onNavigateTo(null)
  }

  if (!likec4model) {
    return (
      <ErrorMessage>
        LikeC4Model not found. Make sure you have LikeC4ModelProvider in the component tree.
      </ErrorMessage>
    )
  }

  const projectId = likec4model.projectId
  const viewModel = likec4model.findView(viewId)

  if (inline.type === 'not-found') {
    return (
      <ErrorMessage>
        LikeC4 View <code>{viewId}</code> not found in LikeC4Model.<br />
        Available views: {[...likec4model.views()].map(v => v.id).join(', ')}
      </ErrorMessage>
    )
  }

  if (viewModel && !viewModel.isLayouted()) {
    return (
      <ErrorMessage>
        LikeC4 View <code>{viewId}</code> is not layouted.<br />
        Make sure you have LikeC4ModelProvider with layouted model.
      </ErrorMessage>
    )
  }

  const view = inline.type === 'view' ? inline.view : null

  const browserView = resolvedBrowser.type === 'view' ? resolvedBrowser.view : null

  const hasNotations = !!enableNotations && (view?.notation?.nodes?.length ?? 0) > 0

  const browserViewHasNotations = (browserView?.notation?.nodes?.length ?? 0) > 0

  const isBrowserEnabled = browser !== false

  const browserProps = isBoolean(browser) ? {} : browser

  const bounds = view ? pickViewBounds(view, props.dynamicViewVariant) : false

  const hasDiffs = !!diffs && diffs.diffs.length > 0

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
      {inline.type === 'view'
        ? (
          <LikeC4ModelContextProvider value={inline.likec4model}>
            <LikeC4Diagram<A>
              view={inline.view}
              projectId={projectId}
              pannable={pannable}
              zoomable={zoomable}
              background={background}
              fitView
              fitViewPadding={FitViewPaddings.default}
              enableNotations={hasNotations}
              enableDynamicViewWalkthrough={!inline.isComparing && enableDynamicViewWalkthrough}
              showNavigationButtons={showNavigationButtons}
              enableCompareWithLatest={false}
              enableFocusMode={enableFocusMode}
              enableRelationshipDetails={enableRelationshipDetails}
              enableElementDetails={enableElementDetails}
              enableRelationshipBrowser={enableRelationshipBrowser}
              enableElementTags={false}
              enableNotes={enableNotes}
              controls={controls}
              reduceGraphics={reduceGraphics}
              className={cx(
                'likec4-static-view',
                isBrowserEnabled && cssInteractive,
              )}
              // We may have multiple embedded views on the same page
              // so we don't want enable search and hotkeys
              enableSearch={false}
              {...isBrowserEnabled && {
                onCanvasClick: onNavigateToThisView,
                onNodeClick: onNavigateToThisView,
                onEdgeClick: onNavigateToThisView,
              }}
              reactFlowProps={reactFlowProps}
              renderNodes={renderNodes}
              {...props}
            >
              {children}
            </LikeC4Diagram>
          </LikeC4ModelContextProvider>
        )
        : (
          <DiffOnlyViewNotice
            owners={inline.owners}
            onClick={isBrowserEnabled ? onNavigateToThisView : undefined}
          />
        )}
      {browserViewId && (
        <Overlay onClose={closeBrowser}>
          {resolvedBrowser.type === 'view' && (
            <LikeC4ModelContextProvider value={resolvedBrowser.likec4model}>
              <LikeC4Diagram<A>
                view={resolvedBrowser.view}
                projectId={projectId}
                pannable
                zoomable
                background="dots"
                onNavigateTo={onNavigateTo}
                showNavigationButtons
                enableFocusMode
                enableRelationshipBrowser
                enableElementDetails
                enableRelationshipDetails
                enableSearch
                enableElementTags
                enableNotes
                controls
                fitView
                {...props}
                fitViewPadding={FitViewPaddings.withControls}
                {...browserProps}
                enableDynamicViewWalkthrough={!resolvedBrowser.isComparing &&
                  (browserProps.enableDynamicViewWalkthrough ?? true)}
                enableCompareWithLatest={!resolvedBrowser.isComparing && (browserProps.enableCompareWithLatest ?? true)}
                enableNotations={browserViewHasNotations && (browserProps.enableNotations ?? true)}
                renderNodes={renderNodes}
                onLayoutTypeChange={setLayoutType}
              />
            </LikeC4ModelContextProvider>
          )}
          {resolvedBrowser.type === 'pick-diff' && (
            <Box pos="absolute" inset="0" display="flex" alignItems="center" justifyContent="center" p="8">
              <DiffOnlyViewNotice owners={resolvedBrowser.owners} />
            </Box>
          )}
          {hasDiffs && (
            <Box
              pos="absolute"
              top={'[56px]'}
              right={'4'}
              zIndex={'dropdown'}>
              <ModelDiffPanel
                diffs={diffs.diffs}
                diffId={browserDiffId}
                onDiffChange={diffId => setOverlayDiff(current => ({ ...current, diffId }))}
                mode={overlayDiff.mode}
                onModeChange={mode => setOverlayDiff(current => ({ ...current, mode }))}
                viewStatus={resolvedBrowser.type === 'view' ? resolvedBrowser.status : null}
              />
            </Box>
          )}
          <Box
            pos="absolute"
            top={'4'}
            right={'4'}
            zIndex={'dropdown'}
            onClick={stopPropagation}>
            <ActionIcon
              variant="default"
              color="gray"
              onClick={closeBrowser}>
              <IconX />
            </ActionIcon>
          </Box>
        </Overlay>
      )}
    </ShadowRoot>
  )
})
