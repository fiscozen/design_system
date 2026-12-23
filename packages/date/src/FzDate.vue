<script setup lang="ts">
/**
 * FzDate – shows a date in Italian, as `22 dic 2025` by default.
 *
 * Renders a `<time>` that inherits the typography around it, and nothing at all when there is no
 * date to show. Where a component takes text rather than a slot, use `formatDate`.
 *
 * @component
 * @example
 * <FzDate value="2025-12-22" />
 */
import { computed } from 'vue'
import { formatDate } from './formatDate'
import type { FzDateProps } from './types'

const props = withDefaults(defineProps<FzDateProps>(), {
  format: 'medium'
})

const text = computed(() => formatDate(props.value, props.format))

const machineReadable = computed(() =>
  props.value instanceof Date ? props.value.toISOString() : (props.value ?? undefined)
)
</script>

<template>
  <time v-if="text" :datetime="machineReadable">{{ text }}</time>
</template>
