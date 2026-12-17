import type { DiffSummary } from '@likec4/core/types'
import { css, cx } from '@likec4/styles/css'
import { UnstyledButton } from '@mantine/core'

const notice = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '[160px]',
  padding: '4',
  borderWidth: '[1px]',
  borderStyle: 'dashed',
  borderColor: 'border.default',
  borderRadius: 'md',
  color: 'text.dimmed',
  fontSize: 'sm',
  textAlign: 'center',
})

const interactive = css({
  // A button is only as wide as its content, and the notice takes the place of the diagram
  width: 'full',
  cursor: 'pointer',
})

/**
 * Takes the place of a view that exists only in diffs when the selected state does not include the view.
 * This happens when no diff is selected and several diffs have the view, or when the selected diff does not have it.
 */
export function DiffOnlyViewNotice({ owners, onClick }: {
  owners: ReadonlyArray<DiffSummary>
  onClick?: (() => void) | undefined
}) {
  const names = owners.map(d => d.title ?? d.id).join(', ')
  const text = `This view exists only in the ${owners.length === 1 ? 'diff' : 'diffs'} ${names}`
  if (onClick) {
    return <UnstyledButton className={cx(notice, interactive)} onClick={onClick}>{text}</UnstyledButton>
  }
  return <div className={notice}>{text}</div>
}
