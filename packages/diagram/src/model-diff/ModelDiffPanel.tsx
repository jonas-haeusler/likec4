import type { CompareViewMode } from '@likec4/core/compute-view'
import { type DiffSummary, DiffId } from '@likec4/core/types'
import { token } from '@likec4/styles/tokens'
import { Box, Group, Paper, SegmentedControl, Select, Stack, Text } from '@mantine/core'

const NoDiff = '__as-is__'

/** @internal */
export type ModelDiffViewStatus = 'changed' | 'unchanged' | 'only-in-diff'

const viewStatusText: Record<ModelDiffViewStatus, string> = {
  'only-in-diff': 'This view exists only in this diff',
  'changed': 'This view is changed by the diff',
  'unchanged': 'This view is not changed by the diff',
}

const compareModes: Array<{ value: CompareViewMode; label: string }> = [
  { value: 'as-is', label: 'As-is' },
  { value: 'changes', label: 'Changes' },
  { value: 'to-be', label: 'To-be' },
]

const legend = [
  { label: 'added', color: token.var('colors.likec4.diff.added'), style: 'solid' },
  { label: 'removed', color: token.var('colors.likec4.diff.removed'), style: 'dashed' },
  { label: 'modified', color: token.var('colors.likec4.diff.modified'), style: 'dashed' },
] as const

/** @internal */
export interface ModelDiffPanelProps {
  diffs: ReadonlyArray<DiffSummary>
  diffId: DiffId | null
  onDiffChange: (diffId: DiffId | null) => void
  mode: CompareViewMode
  onModeChange: (mode: CompareViewMode) => void
  /** Status of the view, shown under the mode switch while a diff is selected */
  viewStatus: ModelDiffViewStatus | null
}

/**
 * Shows the select for the model state, the switch for the compare mode, the legend and the status of the view.
 * The model state is as-is or one of the diffs.
 * The select renders its dropdown without a portal, so the dropdown stays inside the shadow root and the modal dialog
 * that contain the panel.
 *
 * @internal
 */
export function ModelDiffPanel({ diffs, diffId, onDiffChange, mode, onModeChange, viewStatus }: ModelDiffPanelProps) {
  return (
    <Paper shadow="md" p="xs" withBorder w={280}>
      <Stack gap="xs">
        <Select
          size="xs"
          aria-label="Model state"
          data={[
            { value: NoDiff, label: 'As-is (no diff)' },
            ...diffs.map(d => ({ value: d.id, label: d.title ?? d.id })),
          ]}
          value={diffId ?? NoDiff}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
          onChange={value => onDiffChange(value && value !== NoDiff ? DiffId(value) : null)}
        />
        {diffId && (
          <>
            <SegmentedControl
              size="xs"
              fullWidth
              value={mode}
              onChange={onModeChange}
              data={compareModes}
            />
            {mode === 'changes' && (
              <Group gap="sm">
                {legend.map(item => (
                  <Group key={item.label} gap={4} wrap="nowrap">
                    <Box w={12} h={12} style={{ border: `2px ${item.style} ${item.color}`, borderRadius: 3 }} />
                    <Text size="xs" c="dimmed">{item.label}</Text>
                  </Group>
                ))}
              </Group>
            )}
            {viewStatus && (
              <Text size="xs" c="dimmed">
                {viewStatusText[viewStatus]}
              </Text>
            )}
          </>
        )}
      </Stack>
    </Paper>
  )
}
