<script setup lang="ts">
/**
 * FzAlert – callout for timely information (info, error, warning, success, danger).
 *
 * Variants: background (expanded), accordion (collapsible), text (description only, transparent, no actions).
 * Supports button/link actions, dismiss, and environment (frontoffice/backoffice) for padding and icon size.
 *
 * @component
 * @example
 * <FzAlert tone="info" title="Note" variant="background">Message</FzAlert>
 * <FzAlert tone="info" variant="text">Inline message</FzAlert>
 */
import { computed, ref, useSlots } from 'vue'
import { FzButton, FzIconButton } from '@fiscozen/button'
import { FzIcon } from '@fiscozen/icons'
import { AlertProps, AlertVariant } from './types'
import { FzLink } from '@fiscozen/link'
import type { ButtonEnvironment } from '@fiscozen/button'
import { FzContainer } from '@fiscozen/container'

const props = withDefaults(defineProps<AlertProps>(), {
  alertStyle: 'default',
  defaultOpen: true,
  showButtonAction: true,
  environment: 'frontoffice',
  closeAriaLabel: 'Chiudi avviso',
  expandAriaLabel: 'Espandi avviso',
  collapseAriaLabel: 'Comprimi avviso'
})

const emit = defineEmits(['fzAlert:click', 'fzAlert:dismiss'])
const slots = useSlots()
const isOpen = ref(props.defaultOpen)

const mapToneToContainerClass = {
  info: 'bg-semantic-info-50 border-semantic-info',
  error: 'bg-semantic-error-50 border-semantic-error',
  danger: 'bg-semantic-error-50 border-semantic-error',
  warning: 'bg-semantic-warning-50 border-semantic-warning',
  success: 'bg-semantic-success-50 border-semantic-success'
}

const sizeToEnvironmentMapping = {
  sm: 'backoffice',
  md: 'frontoffice',
  lg: 'frontoffice'
}

const isTextVariant = computed(() => safeVariant.value === 'text')

const containerClass = computed(() => [
  'flex select-none gap-12 rounded justify-between text-core-black',
  ...(isTextVariant.value ? ['bg-transparent'] : [mapToneToContainerClass[props.tone]]),
  ...(!isTextVariant.value && safeEnvironment.value === 'backoffice' ? ['p-6'] : []),
  ...(safeVariant.value === 'accordion' ? ['cursor-pointer'] : [])
])

const iconName = computed(
  () =>
    ({
      info: 'circle-info',
      error: 'circle-xmark',
      danger: 'triangle-exclamation',
      warning: 'triangle-exclamation',
      success: 'circle-check'
    })[props.tone]
)

const iconClass = computed(() => [
  {
    info: 'text-semantic-info',
    error: 'text-semantic-error',
    danger: 'text-semantic-error',
    warning: 'text-semantic-warning',
    success: 'text-semantic-success'
  }[props.tone]
])

/** Icon size: `sm` when variant is text and environment is backoffice, `md` otherwise. */
const iconSize = computed(() =>
  isTextVariant.value && safeEnvironment.value === 'backoffice' ? 'sm' : 'md'
)

/** Inner content padding: none for text variant, p-6/p-12 by environment otherwise. */
const innerContainerPaddingClass = computed(() =>
  isTextVariant.value ? '' : safeEnvironment.value === 'backoffice' ? 'p-6' : 'p-12'
)

/** Gap between icon and content: xs for text variant, sm otherwise. */
const innerContainerGap = computed(() => (isTextVariant.value ? 'xs' : 'sm'))

/** True when variant allows actions and there is content: button, link, or action slot. Avoids empty action wrapper in DOM. */
const showAction = computed(() => {
  if (isTextVariant.value) return false
  const hasActionContent = props.showButtonAction || props.showLinkAction || !!slots.action
  if (!hasActionContent) return false
  if (safeVariant.value === 'background') return true
  return isOpen.value
})

const descriptionClass = computed(() => {
  const hasBottomAction = showAction.value
  return [
    'font-normal',
    'leading-[20px]',
    {
      'mt-8': props.title && !isTextVariant.value,
      'mb-16': hasBottomAction,
      'mb-0': !hasBottomAction
    }
  ]
})
const collapseIcon = computed(() => (isOpen.value ? 'angle-up' : 'angle-down'))
const rightIconName = computed(() => {
  if (safeVariant.value === 'accordion') return collapseIcon.value
  if (props.isDismissible) return 'xmark'
})
const rightIconAriaLabel = computed(() => {
  if (safeVariant.value === 'accordion') {
    return isOpen.value ? props.collapseAriaLabel : props.expandAriaLabel
  }
  return props.closeAriaLabel
})
/** True when description area should be visible. Used together with default slot so we don't render an empty paragraph. */
const showDescription = computed(() => {
  if (isTextVariant.value || safeVariant.value === 'background') return true
  if (safeVariant.value === 'accordion') return isOpen.value
  return true
})

/** Only render description wrapper when we have default slot content; avoids empty <p> in DOM. */
const showDescriptionArea = computed(() => showDescription.value && !!slots.default)

function handleButtonClick(event: Event) {
  event.stopPropagation()
  emit('fzAlert:click')
}

const safeEnvironment = computed<ButtonEnvironment>(() => {
  if (props.size) {
    return sizeToEnvironmentMapping[props.size] as ButtonEnvironment
  }
  return props.environment
})

const safeVariant = computed<AlertVariant>(() => {
  if (props.variant) {
    return props.variant
  }
  return ['default', 'simple'].includes(props.alertStyle) ? 'background' : 'accordion'
})

const hasRightIcon = computed(
  () => !isTextVariant.value && (safeVariant.value === 'accordion' || props.isDismissible)
)
const handleRightIconClick = () => {
  if (safeVariant.value === 'accordion') {
    isOpen.value = !isOpen.value
  }
  if (props.isDismissible) {
    emit('fzAlert:dismiss')
  }
}

const handleClick = () => {
  if (!isTextVariant.value && safeVariant.value === 'accordion') {
    isOpen.value = !isOpen.value
  }
}
</script>

<template>
  <div :class="containerClass" @click="handleClick">
    <FzContainer
      horizontal
      :gap="innerContainerGap"
      :class="['flex-1', innerContainerPaddingClass]"
      alignItems="start"
    >
      <FzIcon :name="iconName" :size="iconSize" :class="iconClass" aria-hidden="true" />
      <div class="flex flex-1 flex-col">
        <p v-if="title && !isTextVariant" v-bold class="mb-0 leading-[20px]">
          {{ title }}
        </p>

        <p v-if="showDescriptionArea" :class="descriptionClass">
          <slot></slot>
        </p>

        <slot name="action" v-if="showAction">
          <FzContainer horizontal gap="sm">
            <FzButton
              v-if="showButtonAction"
              @click="handleButtonClick"
              :tooltip="buttonActionTooltip"
              :environment="safeEnvironment"
              variant="secondary"
              >{{ buttonActionLabel }}</FzButton
            >
            <FzLink
              v-if="showLinkAction"
              :to="linkActionLocation!"
              @click="handleButtonClick"
              size="md"
              :target="linkActionTarget"
              :external="linkActionExternal"
              >{{ linkActionLabel }}</FzLink
            >
          </FzContainer>
        </slot>
      </div>
    </FzContainer>
    <FzIconButton
      v-if="hasRightIcon"
      :iconName="rightIconName!"
      :environment="safeEnvironment"
      :ariaLabel="rightIconAriaLabel"
      variant="invisible"
      @click.stop="handleRightIconClick"
    />
  </div>
</template>

<style scoped>
.bg-semantic-info-50 {
  background-color: #f3f7ff;
}

.bg-semantic-error-50 {
  background-color: #fef3f3;
}

.bg-semantic-warning-50 {
  background-color: #fff8f3;
}

.bg-semantic-success-50 {
  background-color: #f2f8f6;
}
</style>
