<script setup lang="ts">
/**
 * FzSelect Component
 *
 * A dropdown typeahead component with floating panel positioning, lazy loading, and keyboard navigation.
 * Supports grouped options, custom icons, error/help states, and environment-based styling.
 *
 * Features:
 * - Environment-aware styling (backoffice/frontoffice)
 * - Lazy loading for large option lists
 * - Grouped options with label separators
 * - Custom icons (left and right positions)
 * - Error and help states with custom slots
 * - Full keyboard navigation support
 * - Focus management with focus trap
 * - Readonly state support
 * - WCAG 2.1 AA compliant accessibility
 *
 * @component
 * @example
 * <FzSelect
 *   v-model="selectedValue"
 *   :options="options"
 *   label="Select an option"
 *   placeholder="Choose..."
 *   environment="frontoffice"
 * />
 */
import { computed, ref, watch, nextTick, onMounted, Ref } from "vue";

import Fuse from "fuse.js";

import type {
  FzSelectProps,
  FzSelectOptionsProps,
  FzSelectOptionProps,
} from "./types";

import {
  FzFloating,
  FzFloatingPosition,
  useClickOutside,
} from "@fiscozen/composables";

import {
  debounce,
  isSelectableOption,
  applyCustomFilter,
  filterSelectableOptions,
} from "./utils";

import {
  calculateContainerWidth,
  DEFAULT_MAX_HEIGHT,
  MIN_WIDTH,
  OPTIONS_HEIGHT,
  OPTIONS_BUFFER,
} from "./common";
import FzSelectLabel from "./components/FzSelectLabel.vue";
import FzSelectButton from "./components/FzSelectButton.vue";
import FzSelectHelpError from "./components/FzSelectHelpError.vue";
import FzSelectOptionsList from "./components/FzSelectOptionsList.vue";

const props = withDefaults(defineProps<FzSelectProps>(), {
  clearable: true,
  delayTime: 500,
  disabled: false,
  disableTruncate: false,
  // An explicit undefined default keeps Vue from casting an absent Boolean prop to false,
  // so the deprecation warnings in onMounted fire only when the consumer passes the prop.
  disableEmitOnFocus: undefined,
  emptySearchNoFilter: undefined,
  fuzzySearch: true,
  environment: "frontoffice",
  error: false,
  filterable: false,
  highlighted: false,
  highlightedDescription: "Campo in evidenza",
  aiReasoning: false,
  aiReasoningDescription: "Suggerito dall'intelligenza artificiale",
  noResultsMessage: "Nessun risultato trovato",
  optionsToShow: 25,
  position: "auto-vertical-start",
  readonly: false,
  required: false,
  rightIconButton: false,
  rightIconButtonVariant: "invisible",
  teleport: true,
  variant: "normal",
});

const model = defineModel<string | number | undefined>({
  required: true,
  default: undefined,
});

// ============================================================================
// STATE
// ============================================================================

const effectiveHighlighted = ref(props.highlighted);
const effectiveAiReasoning = ref(props.aiReasoning);

watch(
  () => props.highlighted,
  (val) => {
    effectiveHighlighted.value = val;
  },
);
watch(
  () => props.aiReasoning,
  (val) => {
    effectiveAiReasoning.value = val;
  },
);

const isOpen = ref(false);
const buttonRef = ref<InstanceType<typeof FzSelectButton>>();
const optionsListRef = ref<InstanceType<typeof FzSelectOptionsList>>();
const containerWidth = ref<string>(`${MIN_WIDTH}px`);
const openerMaxWidth = ref<string>("none");
const loadedOptionsCount = ref<number>(0);
const focusedIndex = ref<number>(-1);
const optionRefs = ref<Map<string, HTMLElement>>(new Map());
const maxHeight = ref("");
const isScrollingToFocus = ref(false);
const searchValue = ref<string>("");
const debouncedSearchValue = ref<string>("");
const internalFilteredOptions = ref<FzSelectOptionsProps[] | undefined>(
  undefined,
);

/**
 * Tracks the last search value used for filterFn to prevent duplicate calls
 *
 * Prevents calling filterFn multiple times with the same search value,
 * which can happen during rapid state updates or watch triggers.
 */
const lastFilterFnSearchValue = ref<string | undefined>(undefined);

/**
 * Flag to track when an option is being selected
 *
 * When true, prevents filterFn from being called when searchValue becomes empty
 * after selection. This distinguishes between user clearing input manually vs
 * input being cleared automatically after option selection.
 */
const isSelectingOption = ref(false);

/**
 * Cached Fuse instance for fuzzy search
 *
 * Recreated only when options change to avoid expensive index rebuilds
 * on each search operation. This significantly improves performance for
 * large option lists with frequent searches.
 */
const fuseInstance = ref<Fuse<FzSelectOptionProps> | undefined>(undefined);

/**
 * Updates filtered options based on search value
 *
 * Applies filtering strategy based on component configuration:
 * - Custom filterFn (if provided) - takes precedence, can be async
 *   - Only called when search value is not empty (avoids unnecessary calls)
 * - Fuzzy search or simple search (when filterable with search value)
 * - All options (when filterable but search is empty, or when not filterable)
 *
 * For grouped options, preserves labels only for groups with filtered results.
 * Empty input shows all options regardless of filterable state.
 *
 * Priority: filterFn (when search value exists) > fuzzy/simple search > all options
 */
const updateFilteredOptions = async () => {
  // If options is undefined, keep internalFilteredOptions as undefined (will show FzProgress)
  if (props.options === undefined) {
    internalFilteredOptions.value = undefined;
    return;
  }

  // When not filterable, show all options
  if (!props.filterable) {
    internalFilteredOptions.value = props.options;
    return;
  }

  // Check if search value is empty
  const hasSearchValue =
    debouncedSearchValue.value && debouncedSearchValue.value.trim() !== "";
  const trimmedSearchValue = debouncedSearchValue.value?.trim() || "";

  // Custom filter function takes precedence (can be async)
  if (props.filterFn) {
    // Don't call filterFn if we're in the process of selecting an option
    // This prevents calling filterFn("") when input is cleared after selection
    if (isSelectingOption.value) {
      return;
    }

    // Check if the search value has actually changed to prevent duplicate calls
    const searchValueChanged =
      trimmedSearchValue !== lastFilterFnSearchValue.value;

    // Call filterFn if:
    // 1. There's a search value and it changed, OR
    // 2. Search is empty but we had a previous value (user cleared the input - need to reset filter)
    const shouldCallFilterFn =
      (hasSearchValue && searchValueChanged) ||
      (!hasSearchValue &&
        lastFilterFnSearchValue.value !== undefined &&
        searchValueChanged);

    if (shouldCallFilterFn) {
      lastFilterFnSearchValue.value = trimmedSearchValue;
      internalFilteredOptions.value = undefined;
      internalFilteredOptions.value = await applyCustomFilter(
        props.filterFn,
        debouncedSearchValue.value || "",
      );
      return;
    }

    // If filterFn exists but we shouldn't call it (no change), return early to avoid other filtering
    // This prevents showing props.options when filterFn should handle empty state
    if (!hasSearchValue && lastFilterFnSearchValue.value === undefined) {
      // First time with empty value - show all options (filterFn hasn't been called yet)
      internalFilteredOptions.value = props.options;
      return;
    }

    // If we have a previous value but search is now empty and we didn't call filterFn above,
    // it means the value didn't change, so we keep current state
    if (!hasSearchValue) {
      return;
    }
  }

  // When filterable but input is empty and no filterFn, show all options
  if (!hasSearchValue) {
    internalFilteredOptions.value = props.options;
    return;
  }

  // Apply search-based filtering (fuzzy or simple)
  const useFuzzySearch = props.filterable
    ? ((props as any).fuzzySearch ?? true)
    : false;
  internalFilteredOptions.value = filterSelectableOptions(
    props.options,
    debouncedSearchValue.value,
    useFuzzySearch,
    fuseInstance.value,
  );
};

/**
 * Debounced function to update debouncedSearchValue
 * Only used when filterable is true
 */
const debouncedUpdateSearchValue = debounce(
  (value: unknown) => {
    debouncedSearchValue.value = value as string;
  },
  (props as any).delayTime ?? 500,
);

watch(
  () => props.filterable && searchValue.value,
  (newValue) => {
    // Only watch searchValue when filterable is true
    // When filterable is false, searchValue never changes (no input field visible)
    if (props.filterable && newValue !== undefined) {
      debouncedUpdateSearchValue(newValue);
    }
  },
  { immediate: true },
);

watch(
  debouncedSearchValue,
  () => {
    updateFilteredOptions();
  },
  { immediate: false },
);

watch(
  () => props.options,
  () => {
    // Invalidate Fuse cache when options change
    if (props.filterable && (props as any).fuzzySearch !== false) {
      const selectableOptions = props.options?.filter(isSelectableOption) || [];
      fuseInstance.value = new Fuse(selectableOptions, { keys: ["label"] });
    } else {
      fuseInstance.value = undefined;
    }

    // Only update filtered options if not using filterFn, or if using filterFn but search is empty
    // This prevents unnecessary filterFn calls when options change
    if (
      !props.filterable ||
      !(props as any).filterFn ||
      !debouncedSearchValue.value ||
      debouncedSearchValue.value.trim() === ""
    ) {
      updateFilteredOptions();
    }

    // When not filterable, reset loaded count when options change (like FzSelect)
    if (!props.filterable) {
      loadedOptionsCount.value = Math.min(
        props.optionsToShow,
        props.options?.length || 0,
      );
    }
  },
  { immediate: true },
);

/**
 * Updates Fuse instance when filterable or fuzzySearch props change
 *
 * Recreates the Fuse instance when filtering configuration changes
 * to ensure the cache matches the current search strategy.
 */
watch(
  () => [
    props.filterable,
    props.filterable ? (props as any).fuzzySearch : undefined,
  ],
  () => {
    if (
      props.filterable &&
      (props as any).fuzzySearch !== false &&
      props.options
    ) {
      const selectableOptions = props.options.filter(isSelectableOption);
      fuseInstance.value = new Fuse(selectableOptions, { keys: ["label"] });
    } else {
      fuseInstance.value = undefined;
    }
  },
  { immediate: true },
);

const containerElement = computed(
  () =>
    optionsListRef.value?.containerElement?.containerElement as
      | HTMLElement
      | undefined,
);

const instanceId = Math.random().toString(36).substring(2, 9);
const openerId = `fzselect-opener-${instanceId}`;
const labelId = `fzselect-label-${instanceId}`;
const labelAsideId = `fzselect-label-aside-${instanceId}`;

// ============================================================================
// COMPUTED - State Flags
// ============================================================================

const isDisabled = computed(() => props.disabled);
const isReadonly = computed(() => props.readonly);
const isInteractive = computed(() => !isDisabled.value && !isReadonly.value);

// ============================================================================
// COMPUTED - Options
// ============================================================================

const selectedOption = computed(() => {
  if (!props.options || model.value === undefined || model.value === null)
    return undefined;
  return props.options.find(
    (option): option is FzSelectOptionProps =>
      isSelectableOption(option) && option.value === model.value,
  );
});

const visibleOptions = computed(() => {
  // When not filterable, behave exactly like FzSelect
  if (!props.filterable) {
    if (!props.options) return [];
    return props.options.slice(0, loadedOptionsCount.value);
  }
  // When filterable, use internal filtered options
  if (!internalFilteredOptions.value) return undefined;
  return internalFilteredOptions.value.slice(0, loadedOptionsCount.value);
});

/**
 * The list the lazy loading slices into `visibleOptions`: the filtered options when filterable,
 * every option otherwise. `undefined` while options are still loading.
 */
const loadableOptions = computed(() =>
  props.filterable ? internalFilteredOptions.value : props.options,
);

const selectableOptions = computed(() => {
  if (!visibleOptions.value) return [];
  return visibleOptions.value.filter(isSelectableOption);
});

const selectedOptionIndex = computed(() => {
  if (!selectedOption.value) return -1;
  return selectableOptions.value.findIndex(
    (option) => option.value === selectedOption.value?.value,
  );
});

const focusedOptionValue = computed(() => {
  if (focusedIndex.value < 0 || !isOpen.value) return null;
  const selectable = selectableOptions.value;
  if (focusedIndex.value >= selectable.length) return null;
  return selectable[focusedIndex.value]?.value ?? null;
});

const activeDescendantId = computed(() => {
  if (focusedIndex.value < 0 || !isOpen.value) return undefined;
  const selectable = selectableOptions.value;
  if (focusedIndex.value >= selectable.length) return undefined;
  const focusedOption = selectable[focusedIndex.value];
  return focusedOption
    ? `${openerId}-option-${focusedOption.value}`
    : undefined;
});

const variantProp = computed(() => (props as any).variant);
const rightIconButtonProp = computed(() => props.rightIconButton);
const rightIconButtonVariantProp = computed(() => props.rightIconButtonVariant);

const safeOpener = computed(() => {
  return props.extOpener
    ? props.extOpener
    : (buttonRef.value?.openerButton as HTMLElement | undefined);
});

useClickOutside(safeOpener, () => {
  isOpen.value = false;
});

const emit = defineEmits([
  "fzselect:select",
  "update:highlighted",
  "update:aiReasoning",
  "fzselect:clear",
  "fzselect:right-icon-click",
]);

const resetEmphasis = () => {
  if (effectiveHighlighted.value) {
    effectiveHighlighted.value = false;
    emit("update:highlighted", false);
  }
  if (effectiveAiReasoning.value) {
    effectiveAiReasoning.value = false;
    emit("update:aiReasoning", false);
  }
};

// ============================================================================
// FLOATING PANEL
// ============================================================================

const calculateMaxHeight = (
  _rect: Ref<DOMRect | undefined>,
  openerRect: Ref<DOMRect | undefined>,
  _containerRect: Ref<DOMRect | undefined>,
  position: Ref<FzFloatingPosition>,
  actualPosition: Ref<FzFloatingPosition | undefined>,
): void => {
  nextTick(() => {
    if (!props.floatingPanelMaxHeight) {
      const bottom = openerRect.value?.bottom ?? 0;
      const top = openerRect.value?.top ?? 0;
      const pos = actualPosition.value ? actualPosition.value : position.value;
      const availableHeight = pos.includes("bottom")
        ? `calc(100vh - ${bottom}px - ${OPTIONS_BUFFER * OPTIONS_HEIGHT}px)`
        : `${top}px`;
      maxHeight.value = `min(${DEFAULT_MAX_HEIGHT}px, ${availableHeight})`;
    }
    loadUntilScrollable();
  });
};

function updateContainerWidth() {
  if (!safeOpener.value) return;

  const { minWidth, maxWidth } = calculateContainerWidth(safeOpener.value);

  containerWidth.value = `${minWidth}px`;
  openerMaxWidth.value = `${maxWidth}px`;
}

// ============================================================================
// EVENT HANDLERS - Opener
// ============================================================================

const handlePickerClick = () => {
  if (!isInteractive.value) return;
  const wasOpen = isOpen.value;
  isOpen.value = !isOpen.value;

  // Update container width when opening (not when closing)
  if (!wasOpen && isOpen.value) {
    nextTick(() => {
      updateContainerWidth();
    });
  }
};

const handleOpenerKeydown = (event: KeyboardEvent) => {
  if (!isInteractive.value) return;

  switch (event.key) {
    case "Enter":
    case " ":
      event.preventDefault();
      if (!isOpen.value) {
        isOpen.value = true;
        updateContainerWidth();
      }
      break;

    case "Escape":
      if (isOpen.value) {
        event.preventDefault();
        isOpen.value = false;
      }
      break;
  }
};

/**
 * Opens dropdown if closed and component is interactive
 *
 * Checks interactivity state and opens the dropdown if it's currently closed,
 * then updates container width for proper positioning.
 */
function openDropdownIfClosed() {
  if (!isInteractive.value) return;
  if (!isOpen.value) {
    isOpen.value = true;
    updateContainerWidth();
  }
}

const handleInputFocus = (event: FocusEvent) => {
  openDropdownIfClosed();
};

const handleInputClick = (event: MouseEvent) => {
  openDropdownIfClosed();
};

const handleInputKeydown = (event: KeyboardEvent) => {
  if (!isInteractive.value) return;

  if (!isOpen.value) {
    // If dropdown is closed, only handle keys that open it
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      isOpen.value = true;
      updateContainerWidth();
    }
  } else {
    // If dropdown is open
    if (props.filterable && event.key === "Tab" && !event.shiftKey) {
      // When filterable and Tab is pressed, move focus to selected option (or first)
      event.preventDefault();
      const selectable = selectableOptions.value;
      if (selectable.length > 0) {
        // Set focusedIndex to selected option index, or 0 if no selection
        focusedIndex.value =
          selectedOptionIndex.value >= 0 ? selectedOptionIndex.value : 0;
        scrollToFocusedOption();
      }
    } else {
      // Delegate other keys to options keyboard handler
      handleOptionsKeydown(event);
    }
  }
};

// ============================================================================
// EVENT HANDLERS - Options
// ============================================================================

const handleSelect = (option: FzSelectOptionProps) => {
  // Don't select if option is disabled or readonly
  if (option.disabled || option.readonly) return;

  // Set flag to prevent filterFn from being called when searchValue is cleared
  isSelectingOption.value = true;

  const isClearing = props.clearable && model.value === option.value;

  if (isClearing) {
    // Deselect if clicking the same option and clearable is enabled
    model.value = undefined;
  } else {
    // Select the option (or re-select if already selected and clearable is false)
    model.value = option.value;
  }

  // Reset search value and filtered options when selection is made
  searchValue.value = "";
  // Reset internalFilteredOptions to show all options on next open
  internalFilteredOptions.value = props.options;
  // Reset lastFilterFnSearchValue since we're starting fresh after selection
  lastFilterFnSearchValue.value = undefined;

  // Emit appropriate event based on action
  if (isClearing) {
    emit("fzselect:clear");
    emit("fzselect:select", undefined, undefined);
  } else {
    emit("fzselect:select", option.value, option);
  }

  resetEmphasis();

  isOpen.value = false;

  // Reset flag after nextTick to allow watch to process the change
  nextTick(() => {
    isSelectingOption.value = false;
  });
};

/**
 * Handles clear icon click
 *
 * Resets the selected value and related state when user clicks the clear icon.
 */
const handleClearClick = () => {
  if (!isInteractive.value) return;

  // Clear selection flag is not set here because user is manually clearing,
  // so filterFn should be called if needed
  model.value = undefined;
  searchValue.value = "";
  internalFilteredOptions.value = props.options;
  // Reset lastFilterFnSearchValue to allow filterFn to be called on next input
  lastFilterFnSearchValue.value = undefined;

  resetEmphasis();

  emit("fzselect:clear");
  emit("fzselect:select", undefined, undefined);
  isOpen.value = false;
};

/**
 * Handles keyboard navigation in options list
 *
 * Navigates through all options (including disabled/readonly) for WCAG compliance.
 * Escape always closes dropdown, even when no options are available.
 */
const handleOptionsKeydown = (event: KeyboardEvent) => {
  const hasNoOptions = selectableOptions.value.length === 0;
  if (hasNoOptions && event.key !== "Escape") return;
  optionsKeyHandlers[event.key]?.(event);
};

/**
 * Wraps a focus move into a key handler: the key loses its default action and the newly focused
 * option receives the native focus.
 */
const moveFocusOnKey =
  (moveFocus: (event: KeyboardEvent) => void) => (event: KeyboardEvent) => {
    event.preventDefault();
    moveFocus(event);
    scrollToFocusedOption();
  };

const optionsKeyHandlers: Record<string, (event: KeyboardEvent) => void> = {
  ArrowDown: moveFocusOnKey(focusOptionBelow),
  ArrowUp: moveFocusOnKey(focusOptionAbove),
  Home: moveFocusOnKey(focusFirstOption),
  End: moveFocusOnKey(focusLastOption),
  Tab: moveFocusOnKey(focusOptionByTab),
  Enter: selectFocusedOption,
  " ": selectFocusedOption,
  Escape: closeOptionsFromKeyboard,
};

/** ArrowDown: the next option, or the selected (else first) one when none is focused. */
function focusOptionBelow() {
  if (focusedIndex.value < 0) {
    focusSelectedOrFirstOption();
  } else {
    focusNextOption();
  }
}

/**
 * ArrowUp. With an option focused: the previous one. With none focused (from the filter input):
 * the selected option; else the last one, when every option is rendered; else the first one.
 */
function focusOptionAbove() {
  if (focusedIndex.value >= 0) {
    focusPreviousOption();
  } else if (selectedOptionIndex.value >= 0) {
    focusedIndex.value = selectedOptionIndex.value;
  } else if (isEveryOptionRendered()) {
    focusLastRenderedOption();
  } else {
    focusFirstOption();
  }
}

/**
 * Tab moves like ArrowDown and Shift+Tab like ArrowUp once an option is focused. With none
 * focused (from the filter input) both start from the selected option, else the first one.
 */
function focusOptionByTab(event: KeyboardEvent) {
  if (focusedIndex.value < 0) {
    focusSelectedOrFirstOption();
  } else if (event.shiftKey) {
    focusPreviousOption();
  } else {
    focusNextOption();
  }
}

function focusFirstOption() {
  focusedIndex.value = 0;
}

function focusSelectedOrFirstOption() {
  focusedIndex.value =
    selectedOptionIndex.value >= 0 ? selectedOptionIndex.value : 0;
}

/**
 * Moves the keyboard focus to the option after the focused one.
 *
 * When the focused option is the last one rendered, loads further blocks first: the focus
 * wraps to the first option only at the end of the whole list.
 */
function focusNextOption() {
  const nextIndex = focusedIndex.value + 1;
  loadSelectableOptions(nextIndex + 1);
  focusedIndex.value =
    nextIndex < selectableOptions.value.length ? nextIndex : 0;
}

/**
 * Moves the keyboard focus to the option before the focused one.
 *
 * On the first option it wraps to the last one only when every option is rendered. Reaching the
 * last option of a longer list renders all of them in one go, which freezes a list of thousands
 * on a key pressed in passing at its top: there the focus stays, and End goes to the end on
 * purpose.
 */
function focusPreviousOption() {
  if (focusedIndex.value > 0) {
    focusedIndex.value -= 1;
  } else if (isEveryOptionRendered()) {
    focusLastRenderedOption();
  }
}

/** Renders every option, so that "last" is the last option of the whole list, and focuses it. */
function focusLastOption() {
  loadedOptionsCount.value = loadableOptions.value?.length ?? 0;
  focusLastRenderedOption();
}

function focusLastRenderedOption() {
  focusedIndex.value = selectableOptions.value.length - 1;
}

function isEveryOptionRendered() {
  return loadedOptionsCount.value >= (loadableOptions.value?.length ?? 0);
}

/** Enter and Space select the focused option; they keep their default action when none is. */
function selectFocusedOption(event: KeyboardEvent) {
  const option = selectableOptions.value[focusedIndex.value];
  if (!option) return;
  event.preventDefault();
  handleSelect(option);
}

function closeOptionsFromKeyboard(event: KeyboardEvent) {
  event.preventDefault();
  isOpen.value = false;
  focusedIndex.value = -1;
}

const handleRegisterRef = (
  value: string | number,
  element: HTMLElement | undefined,
) => {
  const key = `${openerId}-option-${value}`;
  if (element) {
    optionRefs.value.set(key, element);
  } else {
    optionRefs.value.delete(key);
  }
};

const handleOptionFocus = (value: string | number) => {
  if (!isOpen.value) return;
  const selectable = selectableOptions.value;
  const index = selectable.findIndex((opt) => opt.value === value);
  if (index >= 0) {
    focusedIndex.value = index;
  }
};

/**
 * Scrolls focused option into view and applies native focus
 *
 * Uses native focus() for visual state and accessibility.
 * Blurs current element first to ensure Tab navigation works with disabled options.
 */
const scrollToFocusedOption = () => {
  if (isScrollingToFocus.value) return;

  nextTick(() => {
    if (!isOpen.value || focusedIndex.value < 0) return;
    const container = containerElement.value;
    if (!container) return;

    const selectable = selectableOptions.value;
    if (focusedIndex.value >= selectable.length || selectable.length === 0)
      return;

    const focusedOption = selectable[focusedIndex.value];
    if (!focusedOption) return;

    // Blur currently focused element to ensure Tab navigation works
    // even when current option is disabled/readonly
    if (document.activeElement && document.activeElement !== document.body) {
      (document.activeElement as HTMLElement).blur();
    }

    const focusedButton = optionRefs.value.get(
      `${openerId}-option-${focusedOption.value}`,
    );
    if (focusedButton && document.contains(focusedButton)) {
      isScrollingToFocus.value = true;

      requestAnimationFrame(() => {
        if (isOpen.value && document.contains(focusedButton)) {
          try {
            // Apply focus first for visual state (focus:!border-blue-200), then scroll
            // Even if option is disabled/readonly, we allow focus for keyboard navigation
            focusedButton.focus({ preventScroll: false });
            focusedButton.scrollIntoView({
              block: "nearest",
              behavior: "smooth",
            });
          } catch (error) {
            console.warn("[FzSelect] Failed to focus option:", error);
          }
        }
        isScrollingToFocus.value = false;
      });
    } else {
      isScrollingToFocus.value = false;
    }
  });
};

// ============================================================================
// LAZY LOADING
// ============================================================================

function handleScroll() {
  const container = containerElement.value;
  if (!container) return;

  const { scrollTop, scrollHeight, clientHeight } = container;
  // OPTIONS_HEIGHT stands in when the rendered rows are only group labels
  const rowHeight =
    container.querySelector<HTMLElement>('[role="option"]')?.offsetHeight ||
    OPTIONS_HEIGHT;
  if (scrollTop + clientHeight >= scrollHeight - OPTIONS_BUFFER * rowHeight) {
    loadNextOptionsBlock();
  }
}

function resetScrollPosition() {
  nextTick(() => {
    const container = containerElement.value;
    if (container) {
      container.scrollTop = 0;
    }
  });
}

/**
 * Renders the next `optionsToShow` options of `loadableOptions`.
 *
 * @returns whether any option was added; `false` once every option is rendered
 */
function loadNextOptionsBlock(): boolean {
  const total = loadableOptions.value?.length ?? 0;
  const loadedBefore = loadedOptionsCount.value;
  if (loadedBefore >= total) return false;

  loadedOptionsCount.value = Math.min(
    loadedBefore + props.optionsToShow,
    total,
  );
  return loadedOptionsCount.value > loadedBefore;
}

/**
 * Loads blocks until at least `count` selectable options are rendered or the list is exhausted.
 * A block may hold only group labels, so a single block is not always enough.
 */
function loadSelectableOptions(count: number) {
  while (selectableOptions.value.length < count) {
    if (!loadNextOptionsBlock()) return;
  }
}

/**
 * Loads blocks after the next render until the list overflows its container or every option is
 * rendered.
 *
 * A list that fits its container never emits a scroll event, the other trigger of lazy loading,
 * so on a tall window the options past the first block would stay unreachable.
 */
function loadUntilScrollable() {
  nextTick(() => {
    const container = containerElement.value;
    // Until maxHeight bounds the list it grows with its content and always fits.
    if (!isOpen.value || !maxHeight.value || !container) return;

    const { scrollHeight, clientHeight } = container;
    // A list with no height is not laid out yet: it has no room to fill.
    const hasRoomForMore = clientHeight > 0 && scrollHeight <= clientHeight;
    if (hasRoomForMore && loadNextOptionsBlock()) {
      loadUntilScrollable();
    }
  });
}

function ensureSelectedOptionVisible() {
  const selected = selectedOption.value;
  if (!selected) return;

  // The index counts group labels too: loadedOptionsCount slices loadableOptions with them.
  const selectedIndex =
    loadableOptions.value?.findIndex(
      (opt) => isSelectableOption(opt) && opt.value === selected.value,
    ) ?? -1;
  loadOptionsThrough(selectedIndex);
}

/** Loads blocks until the option at `index` of `loadableOptions` is rendered or the list is exhausted. */
function loadOptionsThrough(index: number) {
  while (loadedOptionsCount.value <= index) {
    if (!loadNextOptionsBlock()) return;
  }
}

// ============================================================================
// WATCHERS
// ============================================================================

watch(model, updateContainerWidth);

watch(
  () => internalFilteredOptions.value,
  (newValue, oldValue) => {
    // Reset scroll position when filtered options change (unless it's the initial load)
    if (oldValue !== undefined && newValue !== oldValue) {
      resetScrollPosition();
    }

    // Reset loaded count when filtered options change
    // visibleOptions computed will automatically update
    if (newValue === undefined) {
      loadedOptionsCount.value = 0;
    } else {
      loadedOptionsCount.value = Math.min(props.optionsToShow, newValue.length);
    }
  },
  { immediate: true },
);

watch(isInteractive, (newIsInteractive) => {
  if (!newIsInteractive && isOpen.value) {
    isOpen.value = false;
  }
});

watch(loadableOptions, loadUntilScrollable);

watch(isOpen, (newValue) => {
  if (newValue) {
    // Ensure selected option is loaded before setting focus
    ensureSelectedOptionVisible();
    nextTick(() => {
      if (props.filterable) {
        // When filterable, focus the input instead of the optionlist
        const inputElement = buttonRef.value?.inputRef?.inputRef;
        if (inputElement) {
          inputElement.focus();
        }
        // Don't set focusedIndex when filterable - user types in input
        focusedIndex.value = -1;

        // Scroll to selected option if one exists, otherwise reset to top
        // Do this without setting focusedIndex to avoid interfering with input focus
        if (selectedOption.value) {
          nextTick(() => {
            requestAnimationFrame(() => {
              // Check again in case selectedOption was cleared during nextTick
              if (!selectedOption.value) {
                resetScrollPosition();
                return;
              }
              const selectedOptionElement = optionRefs.value.get(
                `${openerId}-option-${selectedOption.value.value}`,
              );
              if (
                selectedOptionElement &&
                document.contains(selectedOptionElement)
              ) {
                try {
                  selectedOptionElement.scrollIntoView({
                    block: "nearest",
                    behavior: "auto", // Use 'auto' for instant scroll on open
                  });
                } catch (error) {
                  console.warn(
                    "[FzSelect] Failed to scroll to selected option:",
                    error,
                  );
                  resetScrollPosition();
                }
              } else {
                // Option not found yet (lazy loading), reset scroll
                resetScrollPosition();
              }
            });
          });
        } else {
          // No selection: reset scroll to top
          resetScrollPosition();
        }
      } else {
        // When not filterable, behave exactly like FzSelect
        const selectable = selectableOptions.value;
        if (selectable.length === 0) {
          focusedIndex.value = -1;
          return;
        }
        focusedIndex.value =
          selectedOptionIndex.value >= 0 ? selectedOptionIndex.value : 0;
        scrollToFocusedOption();
      }
    });
  } else {
    focusedIndex.value = -1;
    // If internalFilteredOptions is empty (user filtered but didn't select), reset everything
    if (
      internalFilteredOptions.value &&
      internalFilteredOptions.value.length === 0
    ) {
      searchValue.value = "";
      internalFilteredOptions.value = props.options;
      // Reset lastFilterFnSearchValue to allow filterFn to be called on next input
      lastFilterFnSearchValue.value = undefined;
    }
    nextTick(() => {
      const openerButton = buttonRef.value?.openerButton;
      if (openerButton) {
        openerButton.focus();
      }
    });
  }
});

// ============================================================================
// LIFECYCLE
// ============================================================================

onMounted(() => {
  if (props.size !== undefined) {
    console.warn(
      `[FzSelect] The 'size' prop is deprecated and will be removed in a future version. ` +
        `The component now uses a fixed 'lg' size. Please remove the size prop from your usage.`,
    );
  }

  if (props.selectProps !== undefined) {
    console.warn(
      `[FzSelect] The 'selectProps' prop is deprecated and will be removed in a future version. ` +
        `Please use the 'options' prop instead.`,
    );
  }

  if (props.inputProps !== undefined) {
    console.warn(
      `[FzSelect] The 'inputProps' prop is deprecated and will be removed in a future version. ` +
        `Please use the 'options' prop instead.`,
    );
  }

  if (props.filteredOptions !== undefined) {
    console.warn(
      `[FzSelect] The 'filteredOptions' prop is deprecated and will be removed in a future version. ` +
        `Please use the 'options' prop instead.`,
    );
  }

  if (props.disableEmitOnFocus !== undefined) {
    console.warn(
      `[FzSelect] The 'disableEmitOnFocus' prop is deprecated and will be removed in a future version. ` +
        `The component no longer emits input events on focus, so this prop has no effect. Please remove it from your usage.`,
    );
  }

  if (props.emptySearchNoFilter !== undefined) {
    console.warn(
      `[FzSelect] The 'emptySearchNoFilter' prop is deprecated and will be removed in a future version. ` +
        `The component now always shows all options when the input is empty, so this prop has no effect. Please remove it from your usage.`,
    );
  }

  if (
    (props as any).rightIconLast !== undefined &&
    (props as any).rightIconLast !== false
  ) {
    console.warn(
      `[FzSelect] The 'rightIconLast' prop is deprecated and will be removed in a future version. ` +
        `The right icon is now always positioned before the chevron. Please remove the rightIconLast prop from your usage.`,
    );
  }

  if (props.floatingPanelMaxHeight) {
    maxHeight.value = props.floatingPanelMaxHeight;
  }
  nextTick(() => {
    updateContainerWidth();
  });
});

// ============================================================================
// EXPOSE
// ============================================================================

const forceOpen = () => {
  isOpen.value = true;
  if (safeOpener.value) {
    calculateContainerWidth(safeOpener.value);
  }
};

defineExpose({
  handlePickerClick,
  calculateContainerWidth,
  openerMaxWidth,
  forceOpen,
});
</script>

<template>
  <FzFloating
    :isOpen
    :position="position ?? 'auto-vertical-start'"
    :teleport="teleport"
    :useViewport="true"
    class="flex flex-col gap-8 overflow-visible text-core-black"
    contentClass="z-70"
    @fzfloating:setPosition="calculateMaxHeight"
  >
    <template #opener-start>
      <FzSelectLabel
        v-if="label"
        :disabled
        :label
        :labelId
        :openerId
        :readonly
        :required
        :truncate="truncateLabel"
        :aside="labelAside"
        :asideId="labelAsideId"
      />
    </template>

    <template #opener="{ floating }">
      <FzSelectButton
        v-model="searchValue"
        :aiReasoning="effectiveAiReasoning"
        :aiReasoningDescription
        :clearable
        :disabled
        :environment
        :error
        :filterable
        :highlighted="effectiveHighlighted"
        :highlightedDescription
        :isOpen
        :label
        :labelId
        :labelAsideId="label && labelAside ? labelAsideId : undefined"
        :leftIcon
        :leftIconVariant
        :openerId
        :pickerClass
        :placeholder
        :readonly
        :required
        :rightIcon
        :rightIconButton="rightIconButtonProp"
        :rightIconButtonVariant="rightIconButtonVariantProp"
        :rightIconVariant
        :selectedOption
        :variant="variantProp"
        @click="handlePickerClick"
        @keydown="handleOpenerKeydown"
        @input-focus="handleInputFocus"
        @input-click="handleInputClick"
        @input-keydown="handleInputKeydown"
        @right-icon-click="emit('fzselect:right-icon-click')"
        @clear-click="handleClearClick"
        ref="buttonRef"
      >
        <template #default="slotProps">
          <slot name="opener" v-bind="{ ...slotProps, floating }" />
        </template>
      </FzSelectButton>
    </template>

    <template #opener-end>
      <FzSelectHelpError :error :disabled :readonly>
        <template v-if="$slots.error" #error>
          <slot name="error" />
        </template>
        <template v-if="$slots.help" #help>
          <slot name="help" />
        </template>
      </FzSelectHelpError>
    </template>

    <FzSelectOptionsList
      :openerId
      :visibleOptions
      :focusedOptionValue
      :selectedValue="model"
      :disableTruncate
      :noResultsMessage
      :containerWidth
      :openerMaxWidth
      :maxHeight
      :activeDescendantId
      @select="handleSelect"
      @keydown="handleOptionsKeydown"
      @scroll="handleScroll"
      @register-ref="handleRegisterRef"
      @focus="handleOptionFocus"
      ref="optionsListRef"
    />
  </FzFloating>
</template>
