<script setup lang="ts">
/**
 * FzDatepicker – Date/date-range picker built on VueDatePicker v12.
 *
 * Wraps `@vuepic/vue-datepicker` with Fiscozen-branded styling, FzInput
 * integration, and legacy v8-prop mapping. The calendar menu is teleported
 * to `<body>` by default so it renders correctly inside modals, dialogs,
 * and other overflow-hidden containers.
 *
 * Branded extension points provided to the wrapped picker:
 *  - Calendar/overlay navigation arrows: `arrow-left`, `arrow-right`,
 *    `arrow-up`, `arrow-down` (FzIcon, rendered inside VueDatePicker's own
 *    button — would nest two buttons + leak an unlabeled inner button if we
 *    used FzIconButton).
 *  - Inline time-picker chevrons: `tp-inline-arrow-up`,
 *    `tp-inline-arrow-down` (FzIcon, same rationale as above).
 *  - Time-picker mode toggles (overlay mode only): `clock-icon`,
 *    `calendar-icon` (FzIcon).
 *  - Confirm/cancel action row (visible only with `autoApply: false`):
 *    `action-buttons` (FzButton, inherits `inputProps.environment`).
 *
 * @component
 * @example
 * <FzDatepicker
 *   v-model="date"
 *   :inputProps="{ label: 'Data', placeholder: 'gg/mm/aaaa' }"
 * />
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { FzDatepickerProps } from './types'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import { useBreakpoints } from '@fiscozen/composables'
import { breakpoints } from '@fiscozen/style'
import { FzButton } from '@fiscozen/button'
import { FzIcon } from '@fiscozen/icons'
import { FzInput, FzInputProps } from '@fiscozen/input'
import { it } from 'date-fns/locale'
import { format, isValid, parse } from 'date-fns'
import '@vuepic/vue-datepicker/dist/main.css'

const props = withDefaults(defineProps<FzDatepickerProps>(), {
  /** @default true */
  autoApply: true,
  /** @default 'dd/MM/yyyy' */
  format: 'dd/MM/yyyy',
  /** @default it (Italian locale from date-fns) */
  formatLocale: () => it,
  /** @default true */
  autoPosition: true,
  /** @default true – enables keyboard date entry */
  textInput: true,
  /** @default true */
  arrowNavigation: true,
  /** @default 'body' – teleports the calendar menu to body */
  teleport: 'body',
  clearable: false,
  clearAriaLabel: 'Cancella'
})

defineSlots<{
  errorMessage?: () => unknown
  helpText?: () => unknown
}>()

const dp = ref()

/**
 * Imperatively commits the current selection (same as clicking "Seleziona").
 * Useful from a parent via `ref`, e.g. for custom keyboard shortcuts.
 */
const selectDate = () => {
  dp.value.selectDate()
}

/**
 * Imperatively closes the calendar menu without committing the selection
 * (same as clicking "Cancella"). Useful from a parent via `ref`.
 */
const closeMenu = () => {
  dp.value.closeMenu()
}

/**
 * Space (px) kept between the calendar and the edge of the visible area, matching the
 * safety margin `useFloating` uses in `@fiscozen/composables`.
 */
const MENU_VIEWPORT_MARGIN = 8

/**
 * Caps the calendar to the space actually available and lets it scroll inside itself.
 *
 * Without this the menu is laid out at its intrinsic height wherever VueDatePicker put it,
 * so it can hang below the visible area with no way to reach it: the menu does not scroll,
 * and the page behind it (often a dialog body) does not scroll it into view either. Android
 * makes this reachable in practice, because the WebView honours the *system* font scale —
 * larger text grows the surrounding form, pushes the field down, and the calendar no longer
 * fits underneath it (HD-25540). At the largest accessibility font scales no placement fits
 * at all, so an internal scroll is the only thing that keeps the calendar usable.
 *
 * The budget is written to a custom property on the document element rather than inline on
 * the menu: the menu is teleported (to `body` by default) and only one calendar can be open
 * at a time, since opening another closes the first.
 */
const applyMenuHeightBudget = () => {
  const root = dp.value?.$el as HTMLElement | undefined
  const input = root?.querySelector?.('input') ?? null
  const visible = window.visualViewport
  const visibleTop = visible?.offsetTop ?? 0
  const visibleHeight = visible?.height ?? window.innerHeight

  // The visible area is the widest defensible budget: it bounds the menu even when the
  // field cannot be measured (not yet rendered, or already gone), which is better than
  // leaving the menu unbounded.
  let budget = visibleHeight - MENU_VIEWPORT_MARGIN * 2
  if (input) {
    const field = input.getBoundingClientRect()
    const below = visibleTop + visibleHeight - field.bottom - MENU_VIEWPORT_MARGIN
    const above = field.top - visibleTop - MENU_VIEWPORT_MARGIN

    // Budget the side the menu is *actually* on. An earlier version budgeted the roomier
    // side, assuming VueDatePicker would place the calendar there — it does not always, and
    // when it picks the tighter side the cap is far too generous to ever bind. Measured on a
    // 320x620 viewport with the field at 504..524: 504px above, 96px below, calendar placed
    // below, budget 496px against 88px of real space, so the calendar was cut off by 250px
    // with no row reachable (LIB-2827).
    // Only a menu with a real box counts: a zero-size one is either mid-transition or a
    // leftover from another picker, and trusting its rect would pick the wrong side.
    const menu = [...document.querySelectorAll('.dp__menu')].find(
      (el) => el.getBoundingClientRect().height > 0
    )
    if (menu) {
      const placedBelow = menu.getBoundingClientRect().top >= field.bottom - 1
      budget = Math.min(budget, placedBelow ? below : above)
    } else {
      // First run happens before VueDatePicker has rendered the menu, so the side is not
      // known yet. Stay generous rather than flash a needlessly short calendar; the
      // post-render recompute below refines it.
      budget = Math.min(budget, Math.max(below, above))
    }
  }

  document.documentElement.style.setProperty(
    '--fz-datepicker-menu-max-height',
    `${Math.max(0, Math.round(budget))}px`
  )
}

const clearMenuHeightBudget = () => {
  document.documentElement.style.removeProperty('--fz-datepicker-menu-max-height')
}

/**
 * Coalesces recomputes into one per animation frame.
 *
 * The budget is recomputed from scroll and resize, and the scroll listener is a capturing
 * one so it also sees scrolling inside any container between the field and the document.
 * Measuring on every one of those events would interleave a forced layout read
 * (`getBoundingClientRect`) with a style write on each event and thrash layout on exactly
 * the low-end mobile devices this cap exists for. `FzFloating` schedules its own
 * repositioning the same way.
 */
let scheduledFrame = 0

const scheduleMenuHeightBudget = () => {
  if (scheduledFrame) return
  scheduledFrame = requestAnimationFrame(() => {
    scheduledFrame = 0
    applyMenuHeightBudget()
  })
}

/**
 * Watches the menu so the budget follows its real height: the calendar is not in the DOM on
 * the first pass, and it changes height when the user switches to the month or year view.
 */
let menuResizeObserver: ResizeObserver | null = null

const observeMenu = () => {
  const menu = [...document.querySelectorAll('.dp__menu')].find(
    (el) => el.getBoundingClientRect().height > 0
  )
  if (!menu || menuResizeObserver) return
  menuResizeObserver = new ResizeObserver(scheduleMenuHeightBudget)
  menuResizeObserver.observe(menu)
}

const handleMenuOpen = () => {
  isCalendarOpen.value = true
  guardFieldFocus()
  // Applied synchronously on open: the menu is about to be shown, so it must not render
  // once unbounded and settle a frame later.
  applyMenuHeightBudget()
  // ...then again once VueDatePicker has rendered the menu, which is when the side it was
  // placed on becomes knowable.
  requestAnimationFrame(() => {
    observeMenu()
    applyMenuHeightBudget()
  })
  window.addEventListener('resize', scheduleMenuHeightBudget)
  window.addEventListener('scroll', scheduleMenuHeightBudget, true)
  window.visualViewport?.addEventListener('resize', scheduleMenuHeightBudget)
}

const stopTrackingMenuHeight = () => {
  window.removeEventListener('resize', scheduleMenuHeightBudget)
  window.removeEventListener('scroll', scheduleMenuHeightBudget, true)
  window.visualViewport?.removeEventListener('resize', scheduleMenuHeightBudget)
  if (scheduledFrame) {
    cancelAnimationFrame(scheduledFrame)
    scheduledFrame = 0
  }
  menuResizeObserver?.disconnect()
  menuResizeObserver = null
  clearMenuHeightBudget()
}

const handleMenuClosed = () => {
  isCalendarOpen.value = false
  typedText.value = null
  stopGuardingFieldFocus()
  stopTrackingMenuHeight()
  emit('closed')
}

onBeforeUnmount(() => {
  stopGuardingFieldFocus()
  stopTrackingMenuHeight()
})

/**
 * Re-emits VueDatePicker's `flow-step` event to consumers of FzDatepicker.
 * Intentionally a plain forward: an earlier `handleFlowStep` also force-closed
 * the menu on the last step, which broke the `autoApply: false` flow (the
 * "Seleziona" button was bypassed). With this no-op forward, menu close is
 * driven by VueDatePicker's own logic (auto-apply when enabled; otherwise
 * the user explicitly confirms).
 */
const forwardFlowStep = (step: number, ...rest: unknown[]) => {
  emit('flow-step', step, ...rest)
}

/**
 * Stable sub-objects for mappedProps – kept outside the computed so that
 * VueDatePicker receives the **same reference** across re-evaluations when
 * only unrelated props (e.g. modelValue) change.  This prevents v12's
 * internal `watch([placement, y])` / `shouldRender` toggle from firing
 * unnecessary DOM cycles that manifest as a visual flicker.
 */
const stableFormats = computed(() => {
  const fmt = props.format
  return fmt && !props.formats ? { input: fmt } : props.formats
})

/**
 * VueDatePicker v12 expects a `date-fns` Locale object. We accept also a
 * v8-style string for backward compatibility, but **any string is treated
 * as Italian** (fallback to `it`) — VueDatePicker won't load arbitrary
 * locales by name. Consumers who need a different language must pass the
 * Locale object directly.
 */
const stableLocale = computed(() => {
  const loc = props.locale ?? props.formatLocale
  return typeof loc === 'string' ? it : loc
})

const stableInputAttrs = computed(() => {
  const base = props.inputAttrs ?? {}
  const attrs: Record<string, unknown> = { ...base }
  if (props.state !== undefined && attrs.state === undefined) attrs.state = props.state
  if (props.name !== undefined && attrs.name === undefined) attrs.name = props.name
  return attrs
})

/**
 * The separator between the two dates of a range typed in the field, set explicitly on the
 * text-input config so that `typedDates` splits the text the way VueDatePicker does.
 */
const RANGE_SEPARATOR = ' - '

const textInputFormat = computed(() =>
  typeof props.format === 'string' ? props.format : 'dd/MM/yyyy'
)

const stableTextInput = computed<
  boolean | Partial<import('@vuepic/vue-datepicker').TextInputConfig>
>(() => {
  if (!props.textInput) return false
  return { format: textInputFormat.value, rangeSeparator: RANGE_SEPARATOR }
})

const stableFloating = computed(() => {
  const base = props.floating
  const merged: Record<string, unknown> = { ...(base ?? {}) }

  if (props.placement) {
    merged.placement = props.placement
  }

  // `autoPosition` is our own prop and predates VueDatePicker v12, which dropped it in favour
  // of the Floating UI middlewares `floating.flip` / `floating.shift`. It used to be deleted
  // on the way through, so setting it had no effect at all. Translate it, and let an explicit
  // `floating.flip` / `floating.shift` win so the finer-grained option stays authoritative.
  if (props.autoPosition === false) {
    if (merged.flip === undefined) merged.flip = false
    if (merged.shift === undefined) merged.shift = false
  }

  // The arrow is off by default because it silently disables auto-positioning.
  //
  // VueDatePicker builds its middleware as `[offset, arrow, flip, shift]` — arrow *before*
  // flip, the reverse of Floating UI's documented order — and on an aligned placement it
  // renders the arrow with neither `dp__arrow_top` nor `dp__arrow_bottom`, because the class
  // binding compares the whole placement against `"bottom"` / `"top"` instead of just the
  // side. An unstyled arrow is a full-width, zero-height block, so `arrow()` sees an arrow
  // wider than the reference, decides it points at nothing, and returns an `alignmentOffset`
  // with a reset. `flip` opens with `if (middlewareData.arrow?.alignmentOffset) return {}`,
  // so from the first render onwards it bails on every recompute and the menu can never
  // leave the side it started on.
  //
  // Measured in production at a 320x640 viewport with the field at 465..537: flip was handed
  // `overflow.bottom: 231` and did nothing, leaving a 324px calendar hanging to 871 with
  // 497px free above it. Disabling the arrow restores the chain — bottom-start, bottom-end,
  // then top-start with no overflow.
  //
  // We hide the arrow in CSS anyway, so this costs nothing visually. A consumer that really
  // wants one can pass `floating.arrow` explicitly and gets the old behaviour, arrow included.
  if (merged.arrow === undefined) merged.arrow = false

  return Object.keys(merged).length > 0 ? merged : undefined
})

const stableTimeConfig = computed(() => {
  const timeKeys = [
    'enableTimePicker',
    'enableMinutes',
    'is24',
    'timePickerInline',
    'enableSeconds',
    'noHoursOverlay',
    'noMinutesOverlay',
    'noSecondsOverlay'
  ] as const

  const hasLegacy = timeKeys.some((k) => (props as any)[k] !== undefined)
  if (!hasLegacy) return props.timeConfig

  const cfg: Record<string, unknown> = { ...(props.timeConfig ?? {}) }
  for (const key of timeKeys) {
    const val = (props as any)[key]
    if (val !== undefined && cfg[key] === undefined) cfg[key] = val
  }
  return cfg
})

const stableFlow = computed(() => {
  const f = props.flow
  return Array.isArray(f) ? { steps: f } : f
})

/**
 * Italian aria-label defaults for screen readers. VueDatePicker exposes its
 * own `ariaLabels` prop with English defaults (`"Previous month"`, `"Open
 * time picker"`, ...). Since the component is Italian-localised by default
 * (date-fns `it` locale), we provide an Italian aria-label map and merge any
 * consumer-supplied `ariaLabels` on top (consumer wins per-key).
 *
 * To localise into a different language, pass a complete `ariaLabels` map.
 */
const TIME_UNIT_IT: Record<'hours' | 'minutes' | 'seconds', string> = {
  hours: 'ore',
  minutes: 'minuti',
  seconds: 'secondi'
}

const stableAriaLabels = computed(() => {
  const italianDefaults = {
    menu: 'Calendario',
    input: 'Selettore data',
    calendarIcon: 'Icona calendario',
    toggleOverlay: 'Apri o chiudi il pannello',
    openTimePicker: 'Apri selezione ora',
    closeTimePicker: 'Chiudi selezione ora',
    timePicker: 'Selezione ora',
    incrementValue: (t: 'hours' | 'minutes' | 'seconds') => `Incrementa ${TIME_UNIT_IT[t]}`,
    decrementValue: (t: 'hours' | 'minutes' | 'seconds') => `Decrementa ${TIME_UNIT_IT[t]}`,
    openTpOverlay: (t: 'hours' | 'minutes' | 'seconds') => `Apri elenco ${TIME_UNIT_IT[t]}`,
    amPmButton: 'Cambia AM/PM',
    openYearsOverlay: 'Apri elenco anni',
    openMonthsOverlay: 'Apri elenco mesi',
    nextMonth: 'Mese successivo',
    prevMonth: 'Mese precedente',
    nextYear: 'Anno successivo',
    prevYear: 'Anno precedente',
    clearInput: 'Cancella valore',
    day: (d: { value: Date }) => format(d.value, 'EEEE d MMMM yyyy', { locale: it }),
    // VueDatePicker passes the JS-native weekday number (0=Sunday … 6=Saturday).
    // Jan 7 2024 is a Sunday, so the offset reproduces the full week in order.
    weekDay: (d: number) => format(new Date(2024, 0, 7 + d), 'EEEE', { locale: it }),
    monthPicker: (isOverlay: boolean) => (isOverlay ? 'Elenco mesi' : 'Selettore mese'),
    yearPicker: (isOverlay: boolean) => (isOverlay ? 'Elenco anni' : 'Selettore anno'),
    timeOverlay: (t: 'hours' | 'minutes' | 'seconds') => `Elenco ${TIME_UNIT_IT[t]}`
  }
  return { ...italianDefaults, ...(props.ariaLabels ?? {}) }
})

/**
 * Compute the props to pass to VueDatePicker v12,
 * remapping legacy v8 props to their new v12 equivalents.
 *
 * Sub-objects are individually memoised (computed) so that VueDatePicker
 * only sees a new reference when the relevant inputs actually change.
 * Props already bound explicitly in the template (modelValue, textInput)
 * are excluded to avoid redundant merge work.
 */
const mappedProps = computed(() => {
  const p = { ...props } as Record<string, any>

  // ── Replace legacy scalars with stable sub-objects ────────
  delete p.format
  delete p.formatLocale
  p.formats = stableFormats.value
  p.locale = stableLocale.value

  delete p.autoPosition
  delete p.placement
  p.floating = stableFloating.value

  delete p.state
  delete p.name
  p.inputAttrs = stableInputAttrs.value

  const timeKeys = [
    'enableTimePicker',
    'enableMinutes',
    'is24',
    'timePickerInline',
    'enableSeconds',
    'noHoursOverlay',
    'noMinutesOverlay',
    'noSecondsOverlay'
  ]
  for (const key of timeKeys) delete p[key]
  p.timeConfig = stableTimeConfig.value

  p.flow = stableFlow.value

  // Italian aria-label defaults (consumer-supplied keys win — see `stableAriaLabels`).
  p.ariaLabels = stableAriaLabels.value

  // ── Normalize teleport: true/"" → "body", falsy → remove ─
  if (p.teleport === true || p.teleport === '') {
    p.teleport = 'body'
  } else if (!p.teleport) {
    delete p.teleport
  }

  // ── Remove custom props that VueDatePicker doesn't need ───
  delete p.inputProps
  delete p.valueFormat
  delete p.clearable
  delete p.clearAriaLabel

  // ── Remove props already bound explicitly in the template ─
  delete p.modelValue
  delete p.textInput

  return p
})

/**
 * VueDatePicker reads `floating.placement` once during setup (it passes a
 * plain value, not a ref, to `useFloating`). To make placement changes
 * reactive we force a remount via `:key` whenever the floating config changes.
 */
const floatingKey = computed(() => {
  const f = mappedProps.value.floating
  return f ? JSON.stringify(f) : 'default'
})

/**
 * Emits declared by FzDatepicker.
 *
 * Two categories live here:
 *
 *  1. **Owned emits** — directly emitted by this component:
 *     `update:model-value`, `text-input`, `closed`, `cleared` (deprecated),
 *     `fzdatepicker:clear`, `flow-step`.
 *
 *  2. **Pass-through emits** — declared here so that parents can listen with
 *     `@event-name` on `<FzDatepicker>` while Vue's attribute fallthrough
 *     forwards them from the inner `<VueDatePicker>` (we render it as the
 *     single root). These are NOT routed via this component's `emit()`, so
 *     `wrapper.emitted('name')` in isolated VTU tests will not capture them.
 *     To verify them, listen on the parent or assert through VueDatePicker.
 *     Includes: `text-submit`, `open`, `focus`, `blur`,
 *     `internal-model-change`, `update-month-year`, `invalid-select`,
 *     `tooltip-open/close`, `invalid-fixed-range`, `am-pm-change`,
 *     `range-start/end`, `invalid-date`, `overlay-toggle`.
 */
const emit = defineEmits<{
  'update:model-value': [value: unknown]
  'text-submit': [value: string]
  closed: []
  /** @deprecated Use `fzdatepicker:clear` instead. Will be removed in a future version. */
  cleared: [value: string]
  'fzdatepicker:clear': []
  open: []
  focus: []
  blur: []
  'internal-model-change': [...args: any[]]
  'flow-step': [step: number, ...rest: unknown[]]
  'update-month-year': [...args: any[]]
  'invalid-select': [...args: any[]]
  'tooltip-open': [...args: any[]]
  'tooltip-close': [...args: any[]]
  'invalid-fixed-range': [...args: any[]]
  'text-input': [value: string]
  'am-pm-change': [...args: any[]]
  'range-start': [...args: any[]]
  'range-end': [...args: any[]]
  'invalid-date': [...args: any[]]
  'overlay-toggle': [...args: any[]]
}>()

/**
 * Formats and emits the selected date value.
 * When `valueFormat` is set and the value is a Date, applies date-fns
 * formatting so consumers receive a string instead of a Date object.
 */
const handleModelValueUpdate = (e: any) => {
  typedText.value = null
  emit(
    'update:model-value',
    props.valueFormat && e instanceof Date ? format(e, props.valueFormat) : e
  )
}

const breakpointsMatch = useBreakpoints(breakpoints)
const isMobile = breakpointsMatch.isSmaller('sm')

const calendarClassName = computed(() => (isMobile.value ? ['is-mobile'] : []))

/**
 * Composes the props passed to the inner <FzInput>. `clearable` /
 * `clearAriaLabel` flow through after the consumer's `inputProps` spread so
 * the dedicated DS-level props always win over an attempt to set them via
 * `inputProps`. The same holds for `readonly`/`disabled` which derive from
 * `textInput` + `disabled` and intentionally override user input.
 *
 * `name` precedence (kept for backward compatibility — see types.ts):
 *   inputProps.name > top-level `name` prop > inputAttrs.name
 */
const safeInputProps = computed<FzInputProps>(() => {
  const inputAttrsName = (props.inputAttrs as Record<string, unknown> | undefined)?.name as
    | string
    | undefined
  return {
    leftIcon: 'calendar-lines',
    name: props.name ?? inputAttrsName,
    ...props.inputProps,
    clearable: props.clearable,
    clearAriaLabel: props.clearAriaLabel,
    readonly: !props.textInput || props.disabled,
    disabled: !props.textInput || props.disabled
  }
})

const handlePaste = (
  onPaste: (() => void) | ((e: ClipboardEvent) => any),
  closeMenu: () => void,
  e: ClipboardEvent
) => {
  onPaste(e)
  closeMenu()
}

/**
 * What the user is typing, shown in the field instead of VueDatePicker's text until it is
 * dropped: when a value is saved, when the calendar closes, when focus leaves the field.
 */
const typedText = ref<string | null>(null)

const isCalendarOpen = ref(false)

/**
 * Whether `text` is one date written in full in the field's format, such as `10/01/2026`.
 *
 * VueDatePicker reads a partial text with the format cut to the text's length, so `1` is the
 * 1st of the current month and `10/01/202` a day in the year 202, and with `autoApply` it
 * saves that date at once. Writing the parsed date back in the full format and comparing it
 * with the text rejects both, and an impossible date such as `31/02/2026` does not parse.
 */
const isWholeDate = (text: string) => {
  const options = { locale: stableLocale.value }
  const parsed = parse(text, textInputFormat.value, new Date(), options)
  return isValid(parsed) && format(parsed, textInputFormat.value, options) === text
}

/** The dates written in the field, split as VueDatePicker splits them. */
const typedDates = (text: string) => {
  if (props.range) return text.split(RANGE_SEPARATOR)
  if (props.multiDates) return text.split(';')
  return [text]
}

/**
 * Whether VueDatePicker may read `text`: only an empty field or whole dates reach it, so it
 * never turns a partial or impossible date into another one. An empty slot between separators
 * is held back too, since VueDatePicker reads it as today.
 */
const isTextComplete = (text: string) =>
  text === '' || typedDates(text).every((date) => isWholeDate(date.trim()))

const handleInputModelUpdate = (
  onInput: (val: string) => void,
  onClear: () => void,
  value: string
) => {
  typedText.value = value
  if (isTextComplete(value)) {
    onInput(value)
  } else if (!isCalendarOpen.value) {
    dp.value.openMenu()
  }
  emit('text-input', value)
  if (!value) {
    onClear()
    emit('cleared', value)
  }
}

/** Hands Enter to VueDatePicker only when the field holds no partial date. */
const forwardWhenTextComplete = (handler: (event: KeyboardEvent) => void, event: KeyboardEvent) => {
  if (isTextComplete((event.target as HTMLInputElement).value)) handler(event)
}

/**
 * Tab hands a whole date to VueDatePicker, which saves it and closes the calendar. With a
 * partial date the calendar stays open, and when it is the next tab stop (with
 * `teleport: false`, or when the field is the last one on the page) focus moves into it:
 * `keepFocusInField` would otherwise send focus back to the field on every Tab.
 */
const handleFieldTab = (onTab: (event: KeyboardEvent) => void, event: KeyboardEvent) => {
  if (isTextComplete((event.target as HTMLInputElement).value)) {
    onTab(event)
  } else if (isCalendarOpen.value) {
    tabPressed = true
  }
}

const calendarOf = (node: EventTarget | null) =>
  node instanceof Element ? node.closest('.dp__menu') : null

/**
 * Clears the date VueDatePicker's field last parsed. The field re-applies that date when it
 * loses focus with the calendar closed and `autoApply` on, and every date it holds was saved
 * when it was typed or picked, so the re-apply only emits the saved value twice more. That
 * happens after a mouse pick with `multiDates`, which saves on mousedown and closes the
 * calendar before focus leaves the field.
 */
const forgetParsedDate = () => {
  dp.value?.inputRef?.()?.value?.setParsedDate(null)
}

/**
 * Focus leaving the field for anything but the calendar closes the calendar and drops a
 * partial date, so the field shows the saved value again rather than text that was never
 * saved. A pointer pressed on a part of the calendar that takes no focus counts as the
 * calendar.
 */
const handleFieldBlur = (onBlur: () => void, event: FocusEvent) => {
  forgetParsedDate()
  onBlur()
  const nextFocus = event.relatedTarget instanceof Element ? event.relatedTarget : null
  const toCalendar = calendarOf(nextFocus) !== null || (nextFocus === null && pointerOnCalendar)
  if (toCalendar) return
  typedText.value = null
  if (isCalendarOpen.value) dp.value?.closeMenu()
}

/**
 * Set when the user asks to move from the field into the calendar: ArrowDown, a pointer
 * pressed on the calendar, or Tab. Any other move of focus from the field to the calendar is
 * VueDatePicker's own, and `keepFocusInField` undoes it.
 */
let calendarFocusRequested = false
let pointerOnCalendar = false
let tabPressed = false

const fieldInput = () => (dp.value?.$el as HTMLElement | undefined)?.querySelector('input')

/** The day ArrowDown lands on: the selected one, else today, else the calendar's first control. */
const calendarFocusTarget = (menu: Element) =>
  menu.querySelector<HTMLElement>('[data-dp-element-active="0"]') ??
  menu.querySelector('.dp__today')?.closest<HTMLElement>('[data-dp-action-element="0"]') ??
  menu.querySelector<HTMLElement>('[data-dp-action-element="0"]')

/**
 * With `arrowNavigation`, VueDatePicker moves focus into the calendar as soon as it opens,
 * even with text input on: the calendar opens on a click in the field or on the first key
 * typed, and the keys that follow land in the calendar instead of the field. Focus that
 * leaves the field that way is sent back to it; ArrowDown redirects it to the calendar day.
 */
const keepFocusInField = (event: FocusEvent) => {
  const menu = calendarOf(event.target)
  const input = fieldInput()
  const leftField = Boolean(input) && event.relatedTarget === input
  const movedByUser = pointerOnCalendar || tabPressed
  tabPressed = false
  if (!menu || !leftField || movedByUser) return
  if (calendarFocusRequested) {
    calendarFocusRequested = false
    calendarFocusTarget(menu)?.focus()
    return
  }
  input?.focus({ preventScroll: true })
}

const trackCalendarPointer = (event: PointerEvent) => {
  pointerOnCalendar = calendarOf(event.target) !== null
}

const isShiftTabOnCalendar = (event: KeyboardEvent) => {
  const onCalendar = event.target instanceof Element && event.target.classList.contains('dp__menu')
  return onCalendar && event.key === 'Tab' && event.shiftKey
}

/**
 * Shift+Tab on the calendar container, the tab stop Tab reaches from the field, moves focus
 * back to the field with the typed text. VueDatePicker closes the calendar on that key
 * instead, which drops the text and leaves focus on nothing, the focused calendar being gone.
 * The listener captures on the document to run before VueDatePicker's own on the calendar.
 */
const returnToFieldOnShiftTab = (event: KeyboardEvent) => {
  if (!isShiftTabOnCalendar(event)) return
  event.preventDefault()
  event.stopPropagation()
  fieldInput()?.focus({ preventScroll: true })
}

const guardFieldFocus = () => {
  document.addEventListener('focusin', keepFocusInField)
  document.addEventListener('pointerdown', trackCalendarPointer, true)
  document.addEventListener('keydown', returnToFieldOnShiftTab, true)
}

const stopGuardingFieldFocus = () => {
  document.removeEventListener('focusin', keepFocusInField)
  document.removeEventListener('pointerdown', trackCalendarPointer, true)
  document.removeEventListener('keydown', returnToFieldOnShiftTab, true)
  calendarFocusRequested = false
  pointerOnCalendar = false
  tabPressed = false
}

const moveFocusToCalendar = (event: KeyboardEvent) => {
  event.preventDefault()
  event.stopPropagation()
  calendarFocusRequested = true
  const menu = document.querySelector('.dp__menu.dp__menu_index')
  if (isCalendarOpen.value && menu) {
    calendarFocusTarget(menu)?.focus()
  } else {
    dp.value.openMenu()
  }
}

const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])

/**
 * Keys the field handles itself now that focus stays in it while the calendar is open.
 * ArrowDown moves into the calendar for `arrowNavigation`, and Escape closes the calendar.
 * The other arrows move the caret: VueDatePicker's arrow navigation listens on the whole
 * document and cancels every arrow key while the calendar is open.
 */
const handleFieldKeydown = (event: KeyboardEvent) => {
  if (event.key === 'ArrowDown' && props.arrowNavigation) {
    moveFocusToCalendar(event)
  } else if (isCalendarOpen.value && event.key === 'Escape') {
    event.stopPropagation()
    closeMenu()
  } else if (isCalendarOpen.value && ARROW_KEYS.has(event.key)) {
    event.stopPropagation()
  }
}
</script>

<template>
  <VueDatePicker
    class="fz-datepicker"
    ref="dp"
    :key="floatingKey"
    v-bind="mappedProps"
    :text-input="stableTextInput"
    :ui="{ menu: calendarClassName }"
    @update:model-value="handleModelValueUpdate"
    @open="handleMenuOpen"
    @closed="handleMenuClosed"
    @flow-step="forwardFlowStep"
    :model-value="modelValue"
  >
    <template
      #dp-input="{
        value,
        onBlur,
        onFocus,
        onInput,
        onEnter,
        onTab,
        onKeypress,
        onPaste,
        closeMenu,
        onClear
      }"
    >
      <FzInput
        @focus="onFocus"
        @blur="(e: FocusEvent) => handleFieldBlur(onBlur, e)"
        @update:modelValue="
          (e: string | number | undefined) =>
            handleInputModelUpdate(onInput, onClear, String(e ?? ''))
        "
        @keydown="handleFieldKeydown"
        @keyup.enter="(e: KeyboardEvent) => forwardWhenTextComplete(onEnter, e)"
        @keydown.tab="(e: KeyboardEvent) => handleFieldTab(onTab, e)"
        @keypress="(e: KeyboardEvent) => forwardWhenTextComplete(onKeypress, e)"
        @paste="(e: ClipboardEvent) => handlePaste(onPaste, closeMenu, e)"
        @fzinput:clear="emit('fzdatepicker:clear')"
        v-bind="safeInputProps"
        :modelValue="typedText ?? value"
      >
        <template v-if="$slots.errorMessage" #errorMessage>
          <slot name="errorMessage"></slot>
        </template>
        <template v-if="$slots.helpText" #helpText>
          <slot name="helpText"></slot>
        </template>
      </FzInput>
    </template>
    <template #arrow-left>
      <FzIcon name="angle-left" size="md" />
    </template>
    <template #arrow-right>
      <FzIcon name="angle-right" size="md" />
    </template>
    <template #arrow-up>
      <FzIcon name="angle-up" size="md" />
    </template>
    <template #arrow-down>
      <FzIcon name="angle-down" size="md" />
    </template>
    <!--
      Inline time-picker chevrons. Slots are active only when
      timePickerInline: true and are rendered INSIDE VueDatePicker's own
      <button>, so we use FzIcon (not FzIconButton) to avoid nested buttons.
    -->
    <template #tp-inline-arrow-up>
      <FzIcon name="angle-up" size="md" />
    </template>
    <template #tp-inline-arrow-down>
      <FzIcon name="angle-down" size="md" />
    </template>
    <template #clock-icon>
      <FzIcon name="clock" size="sm" />
    </template>
    <template #calendar-icon>
      <FzIcon name="calendar" size="sm" />
    </template>
    <template #action-buttons>
      <FzButton :environment="props.inputProps?.environment" variant="invisible" @click="closeMenu"
        >Cancella</FzButton
      >
      <FzButton :environment="props.inputProps?.environment" @click="selectDate" class="ml-4"
        >Seleziona</FzButton
      >
    </template>
    <template #clear-icon></template>
  </VueDatePicker>
</template>

<style>
/**
 * Global (unscoped) styles – required because VueDatePicker's calendar menu
 * is teleported to <body> by default.  Scoped styles would not reach the
 * teleported DOM, so all `.dp__*` overrides must be global.
 */

/* ── Design tokens: Fiscozen brand colours applied to VueDatePicker ── */
:root {
  --dp-menu-min-width: 320px;
  --dp-font-family: var(--font-sans-inter, 'Inter', sans-serif);
}

.dp__theme_light {
  --dp-range-between-dates-background-color: var(--blue-100, #dee2ff);
  --dp-range-between-dates-text-color: var(--blue-600, #4858cc);
  --dp-primary-color: var(--blue-500, #5a6eff);
  --dp-primary-text-color: var(--core-white, #fff);
  --dp-hover-color: var(--blue-500, #5a6eff);
  --dp-hover-text-color: var(--core-white, #fff);
  --dp-secondary-color: var(--grey-400, #6e777e);
}

.dp__menu {
  border: none;
  box-shadow:
    0px 1px 2px 0px rgba(0, 0, 0, 0.06),
    0px 1px 3px 0px rgba(0, 0, 0, 0.1);
  /* Budget set by `applyMenuHeightBudget` while the menu is open; the fallback keeps the
     calendar inside the visible area even if that never runs. */
  max-height: var(--fz-datepicker-menu-max-height, calc(100dvh - 16px));
  overflow-y: auto;
}

.dp__range_start,
.dp__range_end,
.dp__range_between,
.dp__date_hover_start:hover,
.dp__date_hover_end:hover {
  @apply rounded;
}

.dp__today {
  @apply border-2 border-blue-500;
}

.dp__cell_auto_range,
.dp__cell_auto_range_start,
.dp__cell_auto_range_end {
  @apply rounded border-2 border-dashed border-blue-400;
}

.dp__cell_inner:hover {
  transition: none;
}

.dp__range_between {
  @apply border-none;
}

.is-mobile .dp__flex_display {
  @apply flex-col;
}

.dp__overlay {
  @apply w-full;
}

.dp__time_picker_inline_container {
  padding: var(--dp-menu-padding);
  padding-top: 0;

  .dp__time_col {
    @apply flex-row;
  }
}

.dp__time_display_inline {
  @apply mx-8;
  @apply w-[30px];
}

/* ── Inline time-picker increment/decrement buttons ──────────────
   * Style the chevron buttons (`tp-inline-arrow-up` / `-down`) to match
   * FzIconButton variant="secondary" size="sm". The slot content itself
   * (FzIcon) is rendered INSIDE this <button>; here we style the button.
   * Using `button.` prefix to win specificity against VueDatePicker's
   * default `.dp__inc_dec_button_inline { width:100%; height:8px; ... }`.
   */
button.dp__inc_dec_button_inline {
  @apply border-1 border-grey-200 bg-core-white rounded border-solid;
  @apply flex items-center justify-center;
  @apply hover:bg-grey-100;
  @apply focus:border-blue-600 focus:outline-none;
  width: 32px;
  height: 32px;
  padding: 0;
}

button.dp__inc_dec_button_inline.dp__inc_dec_button_disabled,
button.dp__inc_dec_button_inline.dp__inc_dec_button_disabled:hover {
  @apply bg-grey-100 border-grey-200 text-grey-200 cursor-not-allowed;
}

.dp--header-wrap,
.dp--header-wrap button {
  @apply h-32;
}

.dp__month_year_wrap {
  @apply h-32;
  @apply gap-[4px];
}

/* ── Calendar/overlay navigation arrow buttons ──────────────────
   * VueDatePicker renders `.dp__inner_nav` as the outer <button> for the
   * prev/next month/year arrows. Slot content (FzIcon) is rendered INSIDE
   * this button; we style the button itself to match
   * `<FzButton variant="secondary" environment="backoffice">` (32×32 boxed
   * look).
   *
   * IMPORTANT: This <style> block does NOT go through PostCSS/Tailwind at
   * package build time, so `@apply` / `theme()` are written as-is to the
   * published CSS. We use raw CSS with Fiscozen design-token CSS custom
   * properties (--grey-100, --grey-200, --core-white, --blue-600) which
   * are defined at runtime by @fiscozen/style and inherited globally.
   *
   * Strategy on hover: vue-datepicker's upstream rule is
   *   .dp__inner_nav:hover { background: var(--dp-hover-color);
   *                          color: var(--dp-hover-icon-color); }
   * We REDEFINE those CSS variables locally on the button so the upstream
   * rule naturally resolves to our grey values — no specificity fight.
   */
.dp__inner_nav {
  --dp-hover-color: var(--grey-100, #f1f1f1);
  --dp-hover-icon-color: var(--grey-500, #495057);

  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--grey-200, #ccc);
  border-radius: 4px;
  background-color: var(--core-white, #fff);
  color: var(--grey-500, #495057);
  display: flex;
  align-items: center;
  justify-content: center;
}

.dp__inner_nav:focus {
  border-color: var(--blue-600, #4858cc);
  outline: none;
}

/* ── Hidden VueDatePicker elements not needed in Fiscozen design ── */
.dp__calendar_header_separator,
.dp__arrow_top {
  @apply hidden;
}

.dp__calendar_item {
  @apply flex justify-center;
}

.dp--menu--inner-stretched {
  @apply p-0;
}

/* z-index override: ensures the teleported calendar floats above modals/dialogs */
.dp--menu-wrapper {
  z-index: unset;
  @apply z-70;
}

.dp__menu:focus {
  border: none;
}

button.dp__overlay_action.dp__button_bottom {
  @apply hidden;
}

.dp__cell_offset.dp__active_date {
  @apply text-core-white;
}

.dp__action_row {
  @apply justify-between;
}

.dp__clear_icon {
  @apply absolute right-0 top-1/2 transform-none cursor-pointer;
}
</style>
