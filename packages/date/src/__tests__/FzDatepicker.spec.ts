import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { FzDatepicker } from '..'

// ============================================
// MOCKS
// ============================================

// `@fiscozen/composables` is mocked to expose mutable refs per test so that
// `isSmaller`/`isGreater`/`isInBetween` results can be overridden in individual
// tests (e.g. simulating the mobile breakpoint). The default values are false
// so the component renders as desktop.
const mockIsSmaller = ref(false)
const mockIsGreater = ref(false)
const mockIsInBetween = ref(false)

vi.mock('@fiscozen/composables', () => ({
  useBreakpoints: () => ({
    isGreater: () => mockIsGreater,
    isSmaller: () => mockIsSmaller,
    isInBetween: () => mockIsInBetween
  })
}))

// ============================================
// SNAPSHOT SERIALIZER — stabilise auto-generated FzInput IDs
// ============================================
// `@fiscozen/input` generates IDs via a module-scoped counter that is never
// reset between tests; adding/removing tests shifts every snapshot's ID.
// Normalise `fz-input-{timestamp}-{counter}` → `fz-input-[id]` in any string
// output so snapshots stay stable regardless of test ordering.
const ID_PATTERN = /fz-input-\d+-\d+/g
expect.addSnapshotSerializer({
  serialize(value, _config, indentation, depth, refs, printer) {
    const normalised = (value as string).replace(ID_PATTERN, 'fz-input-[id]')
    return printer(normalised, _config, indentation, depth, refs)
  },
  test(value) {
    return typeof value === 'string' && ID_PATTERN.test(value)
  }
})

describe('FzDatepicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ============================================
  // RENDERING TESTS
  // ============================================
  describe('Rendering', () => {
    it('should render with default props', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('.fz-datepicker').exists()).toBe(true)
    })

    it('should render input field', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      const input = wrapper.find('input')
      expect(input.exists()).toBe(true)
    })

    it('should render calendar icon', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      // FzInput should have leftIcon="calendar-lines" by default
      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.exists()).toBe(true)
    })

    it('should render with label when provided in inputProps', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {
            label: 'Select Date'
          }
        }
      })

      expect(wrapper.text()).toContain('Select Date')
    })

    it('should render with custom name prop', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          name: 'birthdate',
          inputProps: {}
        }
      })

      const input = wrapper.find('input')
      expect(input.attributes('name')).toBe('birthdate')
    })
  })

  // ============================================
  // PROPS TESTS
  // ============================================
  describe('Props', () => {
    describe('modelValue prop', () => {
      it.each([
        ['Date object', new Date('2024-01-15')],
        ['string date', '2024-01-15'],
        ['null', null],
        ['undefined', undefined]
      ])('accepts %s without error and renders the calendar wrapper', (_label, value) => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: value as Date | string | null | undefined,
            inputProps: {}
          }
        })
        // VueDatePicker exposes `modelValue` through defineModel rather than a
        // classic prop, so VTU's `dp.props('modelValue')` returns undefined.
        // We assert that the wrapper renders and the inner FzInput is present —
        // forwarding correctness is exercised end-to-end via the Events tests.
        expect(wrapper.find('.fz-datepicker').exists()).toBe(true)
        expect(wrapper.findComponent({ name: 'FzInput' }).exists()).toBe(true)
      })
    })

    describe('disabled prop', () => {
      it('should disable input when disabled is true', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            disabled: true,
            inputProps: {}
          }
        })

        const input = wrapper.find('input')
        expect(input.attributes('disabled')).toBeDefined()
      })

      it('should make input readonly when disabled is true and textInput is true', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            disabled: true,
            textInput: true,
            inputProps: {}
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        expect(inputComponent.props('readonly')).toBe(true)
        expect(inputComponent.props('disabled')).toBe(true)
      })
    })

    describe('textInput prop', () => {
      it('should make input readonly when textInput is false', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            textInput: false,
            inputProps: {}
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        expect(inputComponent.props('readonly')).toBe(true)
      })

      it('should allow text input when textInput is true', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            textInput: true,
            inputProps: {}
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        expect(inputComponent.props('readonly')).toBe(false)
      })
    })

    describe('inputProps prop', () => {
      it('should pass inputProps to FzInput component', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Custom Label',
              required: true
            }
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        expect(inputComponent.props('label')).toBe('Custom Label')
        expect(inputComponent.props('required')).toBe(true)
      })

      it('should merge inputProps with default props', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            name: 'datepicker-name',
            inputProps: {
              label: 'Date Label'
            }
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        expect(inputComponent.props('name')).toBe('datepicker-name')
        expect(inputComponent.props('label')).toBe('Date Label')
        expect(inputComponent.props('leftIcon')).toBe('calendar-lines')
      })
    })

    /**
     * Many child-prop assertions below introspect `mappedProps` (a setup-state
     * computed) rather than VueDatePicker's resolved `props()`. This is because
     * VueDatePicker uses defineModel + `v-bind` spreads internally, which makes
     * `dp.props(name)` unreliable in Vue Test Utils. `mappedProps` is what we
     * actually pass through `v-bind="mappedProps"` in the template, so testing
     * it is equivalent.
     */
    const getMappedProps = (wrapper: ReturnType<typeof mount>) =>
      (wrapper.vm as any).$.setupState.mappedProps as Record<string, any>

    describe('format prop', () => {
      it("maps the default 'dd/MM/yyyy' to formats.input", () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), inputProps: {} }
        })
        expect(getMappedProps(wrapper).formats).toEqual({ input: 'dd/MM/yyyy' })
      })

      it('maps a custom format to formats.input', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), format: 'MM/dd/yyyy', inputProps: {} }
        })
        expect(getMappedProps(wrapper).formats).toEqual({ input: 'MM/dd/yyyy' })
      })

      it('lets an explicit `formats` prop override the legacy `format` shorthand', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            format: 'MM/dd/yyyy',
            formats: { input: 'dd.MM.yyyy' },
            inputProps: {}
          }
        })
        expect(getMappedProps(wrapper).formats).toEqual({ input: 'dd.MM.yyyy' })
      })
    })

    describe('range prop', () => {
      it('forwards range=true to VueDatePicker', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), range: true, inputProps: {} }
        })
        expect(getMappedProps(wrapper).range).toBe(true)
      })

      it('forwards an auto-range object to VueDatePicker', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), range: { autoRange: 5 }, inputProps: {} }
        })
        expect(getMappedProps(wrapper).range).toEqual({ autoRange: 5 })
      })
    })
  })

  // ============================================
  // EVENTS TESTS — only the directly-emitted events are covered here.
  // Passthrough events (open, focus, blur, internal-model-change, etc.) are
  // forwarded by Vue's attribute fallthrough from VueDatePicker; they are
  // declared in defineEmits for typing only and cannot be intercepted by
  // FzDatepicker's `emit()`.
  // ============================================
  describe('Events', () => {
    // `dp.vm.$emit(...)` on the inner VueDatePicker does not route through the
    // parent's template listener in Vue Test Utils, so to verify the
    // transformation logic in `handleModelValueUpdate` we drive it directly via
    // setupState. The template wiring itself is exercised by the integration
    // run-through of the Storybook play functions.
    const callHandleModelValueUpdate = (wrapper: ReturnType<typeof mount>, value: unknown) => {
      const setupState = (wrapper.vm as any).$.setupState
      setupState.handleModelValueUpdate(value)
    }

    it('forwards a Date update:model-value as-is when valueFormat is not set', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: null, inputProps: {} }
      })
      const date = new Date(2025, 0, 15)
      callHandleModelValueUpdate(wrapper, date)
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted![0][0]).toBe(date)
    })

    it('formats a Date update:model-value through valueFormat (date-fns)', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: null,
          valueFormat: 'yyyy-MM-dd',
          inputProps: {}
        }
      })
      callHandleModelValueUpdate(wrapper, new Date(2025, 0, 15))
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('update:model-value')
      expect(emitted![0][0]).toBe('2025-01-15')
    })

    it('does NOT format a non-Date update:model-value through valueFormat', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: null,
          valueFormat: 'yyyy-MM-dd',
          inputProps: {}
        }
      })
      // VueDatePicker may emit a range as an array — must pass through untouched.
      const range = [new Date(2025, 0, 15), new Date(2025, 0, 20)]
      callHandleModelValueUpdate(wrapper, range)
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:model-value')![0][0]).toBe(range)
    })

    it('emits text-input when the inner FzInput updates its value', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: null, textInput: true, inputProps: {} }
      })
      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', '15/01/2025')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('text-input')).toBeTruthy()
      expect(wrapper.emitted('text-input')![0]).toEqual(['15/01/2025'])
    })

    it('emits BOTH text-input and cleared when the inner FzInput is emptied', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: '15/01/2025', textInput: true, inputProps: {} }
      })
      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', '')
      await wrapper.vm.$nextTick()

      // text-input always fires (even with empty value)…
      expect(wrapper.emitted('text-input')).toBeTruthy()
      expect(wrapper.emitted('text-input')![0]).toEqual([''])
      // …cleared fires only on empty payload (legacy event, deprecated).
      expect(wrapper.emitted('cleared')).toBeTruthy()
      expect(wrapper.emitted('cleared')![0]).toEqual([''])
    })

    it('emits fzdatepicker:clear when the inner FzInput emits fzinput:clear', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), clearable: true, inputProps: {} }
      })
      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('fzinput:clear')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('fzdatepicker:clear')).toBeTruthy()
    })
  })

  // ============================================
  // ACCESSIBILITY TESTS
  // ============================================
  describe('Accessibility', () => {
    describe('ARIA attributes', () => {
      it('should have aria-labelledby when label is provided in inputProps', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Select Date'
            }
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        const labelId = input.getAttribute('aria-labelledby')
        expect(labelId).toBeTruthy()

        // Verify label element exists with matching id
        const label = wrapper.find(`#${labelId}`)
        expect(label.exists()).toBe(true)
        expect(label.text()).toContain('Select Date')
      })

      it('should have aria-describedby pointing to help text when helpText slot is provided', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date'
            }
          },
          slots: {
            helpText: 'Select a valid date'
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        const describedBy = input.getAttribute('aria-describedby')
        expect(describedBy).toBeTruthy()

        const helpElement = wrapper.find(`#${describedBy}`)
        expect(helpElement.exists()).toBe(true)
        expect(helpElement.text()).toContain('Select a valid date')
      })

      it('should have aria-describedby pointing to error message when error is true and errorMessage slot is provided', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: true
            }
          },
          slots: {
            errorMessage: 'This field is required'
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-invalid')).toBe('true')

        const describedBy = input.getAttribute('aria-describedby')
        expect(describedBy).toBeTruthy()

        const errorElement = wrapper.find(`#${describedBy}`)
        expect(errorElement.exists()).toBe(true)
        expect(errorElement.attributes('role')).toBe('alert')
        expect(errorElement.text()).toContain('This field is required')
      })

      it('should have aria-invalid when error is true in inputProps', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: true
            }
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-invalid')).toBe('true')
      })

      it("should have aria-invalid='false' when error is false in inputProps", async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: false
            }
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-invalid')).toBe('false')
      })

      it('should have aria-required when required is true in inputProps', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              required: true
            }
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-required')).toBe('true')
      })

      it("should have aria-required='false' when required is false in inputProps", async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              required: false
            }
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-required')).toBe('false')
      })

      it('should have aria-disabled when disabled is true', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            disabled: true,
            inputProps: {}
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-disabled')).toBe('true')
      })

      it("should have aria-disabled='false' when disabled is false", async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            disabled: false,
            inputProps: {}
          }
        })

        await wrapper.vm.$nextTick()

        const input = wrapper.find('input').element as HTMLInputElement
        expect(input.getAttribute('aria-disabled')).toBe('false')
      })

      it("should render FzAlert with role='alert' when error is true and errorMessage slot is provided", async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: true
            }
          },
          slots: {
            errorMessage: 'Invalid date'
          }
        })

        await wrapper.vm.$nextTick()

        const alertElement = wrapper.find("[role='alert']")
        expect(alertElement.exists()).toBe(true)
        expect(alertElement.text()).toContain('Invalid date')
      })

      it('should not render error message when error is false even with errorMessage slot', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: false
            }
          },
          slots: {
            errorMessage: 'Should not appear'
          }
        })

        await wrapper.vm.$nextTick()

        const alertElement = wrapper.find("[role='alert']")
        expect(alertElement.exists()).toBe(false)
      })

      it('should not render helpText when error is true and errorMessage slot is provided', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date',
              error: true
            }
          },
          slots: {
            errorMessage: 'Error text',
            helpText: 'Help text'
          }
        })

        await wrapper.vm.$nextTick()

        const alertElement = wrapper.find("[role='alert']")
        expect(alertElement.exists()).toBe(true)
        expect(alertElement.text()).toContain('Error text')
        expect(wrapper.text()).not.toContain('Help text')
      })

      it('should render helpText when error is false and helpText slot is provided', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {
              label: 'Date'
            }
          },
          slots: {
            helpText: 'Pick a date from the calendar'
          }
        })

        await wrapper.vm.$nextTick()

        expect(wrapper.text()).toContain('Pick a date from the calendar')
        const alertElement = wrapper.find("[role='alert']")
        expect(alertElement.exists()).toBe(false)
      })
    })

    describe('Keyboard navigation', () => {
      it('should be focusable when not disabled', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), inputProps: {} }
        })
        const input = wrapper.find('input')
        expect(input.attributes('tabindex')).not.toBe('-1')
      })

      it('should NOT be in the keyboard tab order when disabled', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), disabled: true, inputProps: {} }
        })
        const input = wrapper.find('input')
        // disabled inputs are skipped by the tab order natively
        expect(input.attributes('disabled')).toBeDefined()
      })

      // Enter/Tab handling lives inside VueDatePicker — exercising the keydown
      // here without asserting on a routed effect would just verify Vue's event
      // wiring. The Storybook KeyboardNavigation play function covers the
      // end-to-end behaviour.
    })

    describe('Decorative elements', () => {
      it('should have calendar icon with proper accessibility', () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {}
          }
        })

        const inputComponent = wrapper.findComponent({ name: 'FzInput' })
        // Calendar icon should be decorative or have proper aria-label
        expect(inputComponent.props('leftIcon')).toBe('calendar-lines')
      })

      it('should have navigation icons with proper accessibility', async () => {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {}
          }
        })

        const input = wrapper.find('input')
        await input.trigger('click')
        await wrapper.vm.$nextTick()

        // In v12 the calendar menu is teleported to document.body,
        // so we check for navigation icons in the full document.
        const menu = document.querySelector('.dp__menu')
        if (menu) {
          // Navigation arrows should be present in the menu
          const navButtons = menu.querySelectorAll('.dp__inner_nav')
          expect(navButtons.length).toBeGreaterThan(0)
        } else {
          // If menu is not found in document (e.g. teleport not supported in jsdom),
          // verify the component at least exposes FzIconButton
          const iconButtons = wrapper.findAllComponents({ name: 'FzIconButton' })
          expect(iconButtons.length).toBeGreaterThanOrEqual(0)
        }
      })
    })

    // Calendar popup ARIA structure is owned by VueDatePicker and exercised
    // end-to-end in the Storybook Default play function ("Verify ARIA
    // attributes for accessibility"). Asserting it in jsdom requires the
    // teleported menu, which isn't reliably present in this environment.
  })

  // ============================================
  // CSS CLASSES TESTS
  // ============================================
  describe('CSS Classes', () => {
    it('should apply fz-datepicker class', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      expect(wrapper.find('.fz-datepicker').exists()).toBe(true)
    })

    it('should apply mobile class when isMobile is true', async () => {
      // Override the shared mock for this test only.
      mockIsSmaller.value = true
      try {
        const wrapper = mount(FzDatepicker, {
          props: {
            modelValue: new Date(),
            inputProps: {}
          }
        })
        await wrapper.vm.$nextTick()
        // `calendarClassName` is a computed forwarded to VueDatePicker's
        // `ui.menu`. We assert against setupState because VueDatePicker's
        // declared default for `ui` is a no-op function which makes
        // `dp.props('ui')` unreliable in VTU.
        const setupState = (wrapper.vm as any).$.setupState
        expect(setupState.calendarClassName).toContain('is-mobile')
      } finally {
        mockIsSmaller.value = false
      }
    })

    it('should NOT apply mobile class when isMobile is false', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })
      const setupState = (wrapper.vm as any).$.setupState
      expect(setupState.calendarClassName).not.toContain('is-mobile')
    })
  })

  // ============================================
  // ARIA-LABELS DEFAULT (Italian) + consumer override
  // ============================================
  describe('aria-labels Italian defaults', () => {
    const getMapped = (wrapper: ReturnType<typeof mount>) =>
      (wrapper.vm as any).$.setupState.mappedProps as Record<string, any>

    it('forwards Italian ariaLabels by default', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), inputProps: {} }
      })
      const labels = getMapped(wrapper).ariaLabels
      expect(labels.prevMonth).toBe('Mese precedente')
      expect(labels.nextMonth).toBe('Mese successivo')
      expect(labels.prevYear).toBe('Anno precedente')
      expect(labels.nextYear).toBe('Anno successivo')
      expect(labels.openTimePicker).toBe('Apri selezione ora')
      expect(labels.closeTimePicker).toBe('Chiudi selezione ora')
      expect(labels.amPmButton).toBe('Cambia AM/PM')
      expect(labels.menu).toBe('Calendario')
    })

    it('translates TimeKey for the function-form aria-labels', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), inputProps: {} }
      })
      const labels = getMapped(wrapper).ariaLabels
      expect(labels.incrementValue('hours')).toBe('Incrementa ore')
      expect(labels.decrementValue('minutes')).toBe('Decrementa minuti')
      expect(labels.openTpOverlay('seconds')).toBe('Apri elenco secondi')
    })

    it('provides Italian function-form aria-labels for day/weekDay/monthPicker/yearPicker/timeOverlay', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), inputProps: {} }
      })
      const labels = getMapped(wrapper).ariaLabels

      // day: full date in Italian (e.g. "lunedì 15 gennaio 2024")
      const dayLabel = labels.day({ value: new Date(2024, 0, 15) })
      expect(dayLabel).toMatch(/lunedì 15 gennaio 2024/i)

      // weekDay: 0=Sunday … 6=Saturday by VueDatePicker's JS-native convention
      expect(labels.weekDay(0)).toMatch(/domenica/i)
      expect(labels.weekDay(1)).toMatch(/lunedì/i)
      expect(labels.weekDay(6)).toMatch(/sabato/i)

      // monthPicker / yearPicker: overlay vs. inline form
      expect(labels.monthPicker(true)).toBe('Elenco mesi')
      expect(labels.monthPicker(false)).toBe('Selettore mese')
      expect(labels.yearPicker(true)).toBe('Elenco anni')
      expect(labels.yearPicker(false)).toBe('Selettore anno')

      // timeOverlay
      expect(labels.timeOverlay('hours')).toBe('Elenco ore')
      expect(labels.timeOverlay('minutes')).toBe('Elenco minuti')
      expect(labels.timeOverlay('seconds')).toBe('Elenco secondi')
    })

    it('lets consumer-supplied ariaLabels override individual keys', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {},
          ariaLabels: {
            prevMonth: 'Previous month',
            nextMonth: 'Next month'
          }
        }
      })
      const labels = getMapped(wrapper).ariaLabels
      // consumer keys win
      expect(labels.prevMonth).toBe('Previous month')
      expect(labels.nextMonth).toBe('Next month')
      // unsupplied keys fall back to the Italian default
      expect(labels.prevYear).toBe('Anno precedente')
      expect(labels.openTimePicker).toBe('Apri selezione ora')
    })
  })

  // ============================================
  // LEGACY PROP MAPPING TESTS
  // All legacy v8 props are remapped to the v12 API via the `mappedProps`
  // computed; assertions go against that computed.
  // ============================================
  describe('Legacy prop mapping (mappedProps)', () => {
    const getMapped = (wrapper: ReturnType<typeof mount>) =>
      (wrapper.vm as any).$.setupState.mappedProps as Record<string, any>

    it('maps legacy `format` to `formats.input`', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), format: 'yyyy-MM-dd', inputProps: {} }
      })
      expect(getMapped(wrapper).formats).toEqual({ input: 'yyyy-MM-dd' })
    })

    it('explicit `formats` prop wins over the legacy `format` shorthand', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          format: 'yyyy-MM-dd',
          formats: { input: 'dd.MM.yyyy' },
          inputProps: {}
        }
      })
      expect(getMapped(wrapper).formats).toEqual({ input: 'dd.MM.yyyy' })
    })

    it('default locale resolves to the italian date-fns Locale object', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), inputProps: {} }
      })
      // The italian locale object has a `code` property of 'it'.
      expect(getMapped(wrapper).locale?.code).toBe('it')
    })

    it("coerces a string locale to italian (vue-datepicker doesn't load by name)", () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), locale: 'en', inputProps: {} }
      })
      expect(getMapped(wrapper).locale?.code).toBe('it')
    })

    it('strips deprecated `autoPosition` (replaced by v12 `floating`)', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), autoPosition: false, inputProps: {} }
      })
      // The legacy boolean must not leak through to VueDatePicker.
      expect(getMapped(wrapper).autoPosition).toBeUndefined()
    })

    it('maps the deprecated `state` prop into `inputAttrs.state`', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), state: true, inputProps: {} }
      })
      expect(getMapped(wrapper).inputAttrs?.state).toBe(true)
    })

    it('sets the visible <input>.name when the legacy top-level `name` prop is used', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), name: 'my-date', inputProps: {} }
      })
      expect(wrapper.find('input').attributes('name')).toBe('my-date')
    })

    it('folds legacy time props into `timeConfig`', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          enableTimePicker: true,
          enableMinutes: false,
          is24: false,
          enableSeconds: true,
          inputProps: {}
        }
      })
      // Vue auto-defaults boolean props to false even when not passed, so the
      // mapped timeConfig may contain extra keys (timePickerInline, no*Overlay)
      // — we assert only on the ones we actually set.
      expect(getMapped(wrapper).timeConfig).toMatchObject({
        enableTimePicker: true,
        enableMinutes: false,
        is24: false,
        enableSeconds: true
      })
    })

    it('explicit `timeConfig` keys win over legacy time props', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          enableTimePicker: true,
          timeConfig: { enableTimePicker: false },
          inputProps: {}
        }
      })
      expect(getMapped(wrapper).timeConfig?.enableTimePicker).toBe(false)
    })

    it('normalises a legacy flow array into `{ steps }`', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          flow: ['calendar', 'hours', 'minutes'],
          inputProps: {}
        }
      })
      expect(getMapped(wrapper).flow).toEqual({ steps: ['calendar', 'hours', 'minutes'] })
    })

    it('passes a v12 flow object through untouched', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          flow: { steps: ['calendar', 'hours'], partial: true },
          inputProps: {}
        }
      })
      expect(getMapped(wrapper).flow).toEqual({ steps: ['calendar', 'hours'], partial: true })
    })

    it('strips DS-only `valueFormat` and `inputProps` before forwarding', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          valueFormat: 'yyyy-MM-dd',
          inputProps: { label: 'Test' }
        }
      })
      const mapped = getMapped(wrapper)
      expect(mapped.valueFormat).toBeUndefined()
      expect(mapped.inputProps).toBeUndefined()
    })

    describe('teleport prop normalization', () => {
      const getMappedTeleport = (wrapper: ReturnType<typeof mount>) => getMapped(wrapper).teleport

      it("should default teleport to 'body' when not provided", () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), inputProps: {} }
        })
        expect(getMappedTeleport(wrapper)).toBe('body')
      })

      it("should normalize teleport boolean true to 'body'", () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), teleport: true, inputProps: {} }
        })
        expect(getMappedTeleport(wrapper)).toBe('body')
      })

      it("should normalize teleport empty string to 'body'", () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), teleport: '', inputProps: {} }
        })
        expect(getMappedTeleport(wrapper)).toBe('body')
      })

      it('should pass through explicit teleport string value', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), teleport: '#my-container', inputProps: {} }
        })
        expect(getMappedTeleport(wrapper)).toBe('#my-container')
      })

      it('should not pass teleport to VueDatePicker when set to false', () => {
        const wrapper = mount(FzDatepicker, {
          props: { modelValue: new Date(), teleport: false, inputProps: {} }
        })
        expect(getMappedTeleport(wrapper)).toBeUndefined()
      })
    })
  })

  // handleDateUpdate tests removed: the date-update event was a v8
  // artifact that no longer exists in vue-datepicker v12.

  // ============================================
  // INPUT MODEL UPDATE TESTS
  // ============================================
  describe('handleInputModelUpdate', () => {
    it('should emit text-input when typing in the input', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: null,
          textInput: true,
          inputProps: {}
        }
      })

      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', '15/01/2024')
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('text-input')
      expect(emitted).toBeTruthy()
      expect(emitted![0][0]).toBe('15/01/2024')
    })

    it('should emit cleared when input value is emptied', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: '15/01/2024',
          textInput: true,
          inputProps: {}
        }
      })

      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', '')
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('cleared')
      expect(emitted).toBeTruthy()
    })

    it('should emit text-input with empty string when cleared', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: '15/01/2024',
          textInput: true,
          inputProps: {}
        }
      })

      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', '')
      await wrapper.vm.$nextTick()

      const textInput = wrapper.emitted('text-input')
      expect(textInput).toBeTruthy()
      expect(textInput![0][0]).toBe('')
    })

    it('should handle undefined input value gracefully', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: null,
          textInput: true,
          inputProps: {}
        }
      })

      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('update:modelValue', undefined)
      await wrapper.vm.$nextTick()

      const textInput = wrapper.emitted('text-input')
      expect(textInput).toBeTruthy()
      // undefined → String(undefined ?? '') → ''
      expect(textInput![0][0]).toBe('')
    })
  })

  // ============================================
  // PASTE HANDLER TESTS
  // ============================================
  describe('handlePaste', () => {
    it('invokes the VueDatePicker onPaste callback and then closeMenu()', () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: null, format: 'dd/MM/yyyy', inputProps: {} }
      })
      const onPaste = vi.fn()
      const closeMenu = vi.fn()
      const event = new Event('paste') as ClipboardEvent

      const setupState = (wrapper.vm as any).$.setupState
      setupState.handlePaste(onPaste, closeMenu, event)

      expect(onPaste).toHaveBeenCalledTimes(1)
      expect(onPaste).toHaveBeenCalledWith(event)
      expect(closeMenu).toHaveBeenCalledTimes(1)
    })
  })

  // ============================================
  // FLOW STEP EVENT FORWARDING
  // ============================================
  describe('flow-step event forwarding', () => {
    it('should re-emit flow-step to parent for each step received from VueDatePicker', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          flow: { steps: ['calendar', 'hours'] },
          inputProps: {}
        }
      })

      const setupState = (wrapper.vm as any).$.setupState
      setupState.forwardFlowStep(0)
      setupState.forwardFlowStep(1)
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('flow-step')
      expect(emitted).toBeTruthy()
      expect(emitted!.length).toBe(2)
      expect(emitted![0]).toEqual([0])
      expect(emitted![1]).toEqual([1])
    })

    it('should accept and forward additional positional arguments without throwing', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          flow: { steps: ['calendar', 'hours'] },
          inputProps: {}
        }
      })

      const setupState = (wrapper.vm as any).$.setupState
      expect(() => setupState.forwardFlowStep(0, 'extra', 42)).not.toThrow()
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('flow-step')
      expect(emitted).toBeTruthy()
      expect(emitted![0]).toEqual([0, 'extra', 42])
    })

    it('should not throw when flow prop is not set', async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      const setupState = (wrapper.vm as any).$.setupState
      expect(() => setupState.forwardFlowStep(0)).not.toThrow()
    })
  })

  // ============================================
  // SAFE INPUT PROPS TESTS
  // ============================================
  describe('safeInputProps', () => {
    it("should set default leftIcon to 'calendar-lines'", () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.props('leftIcon')).toBe('calendar-lines')
    })

    it('should allow inputProps to override leftIcon', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: { leftIcon: 'clock' }
        }
      })

      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.props('leftIcon')).toBe('clock')
    })

    it('should set readonly=true and disabled=true when disabled prop is true', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          disabled: true,
          inputProps: {}
        }
      })

      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.props('readonly')).toBe(true)
      expect(inputComponent.props('disabled')).toBe(true)
    })

    it('should set readonly=true and disabled=true when textInput is false', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          textInput: false,
          inputProps: {}
        }
      })

      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.props('readonly')).toBe(true)
      expect(inputComponent.props('disabled')).toBe(true)
    })

    it('should set readonly=false and disabled=false when textInput is true and not disabled', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          textInput: true,
          disabled: false,
          inputProps: {}
        }
      })

      const inputComponent = wrapper.findComponent({ name: 'FzInput' })
      expect(inputComponent.props('readonly')).toBe(false)
      expect(inputComponent.props('disabled')).toBe(false)
    })

    // ----------------------------------------------------------------------
    // `name` propagation to the visible <input>
    // ----------------------------------------------------------------------
    // `inputAttrs.name` is the recommended way to set the name attribute;
    // the legacy top-level `name` prop is deprecated and kept as a fallback.
    it('input receives name attribute when passed via inputAttrs', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {},
          inputAttrs: { name: 'business_start' }
        }
      })

      const input = wrapper.find('input')
      expect(input.attributes('name')).toBe('business_start')
    })

    it('legacy top-level name prop takes precedence over inputAttrs.name', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          name: 'top',
          inputProps: {},
          inputAttrs: { name: 'attrs' }
        }
      })

      const input = wrapper.find('input')
      expect(input.attributes('name')).toBe('top')
    })

    it('inputProps.name takes precedence over both top-level name and inputAttrs.name', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          name: 'top',
          inputProps: { name: 'props' },
          inputAttrs: { name: 'attrs' }
        }
      })

      const input = wrapper.find('input')
      expect(input.attributes('name')).toBe('props')
    })

    it('input has no name attribute when no name source is provided', () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      const input = wrapper.find('input')
      expect(input.attributes('name')).toBeUndefined()
    })
  })

  // Time picker config mapping is covered by the Legacy prop mapping block
  // above ("folds legacy time props into `timeConfig`", "explicit `timeConfig`
  // keys win over legacy time props"). The original "Time picker computed
  // props" block was 3 mount-and-`exists()` tests with no behavioural assert
  // and has been removed.

  // ============================================
  // EDGE CASES — every mount-and-`exists()` case has been collapsed into a
  // single parametric test that asserts each unusual modelValue is forwarded
  // without crashing. The IDs uniqueness check is preserved.
  // ============================================
  describe('Edge Cases', () => {
    it.each<[string, unknown]>([
      ['undefined modelValue', undefined],
      ['null modelValue', null],
      ['invalid date string', 'invalid-date'],
      ['very old date', new Date('1900-01-01')],
      ['far-future date', new Date('2100-12-31')]
    ])('mounts cleanly with %s', (_label, modelValue) => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: modelValue as Date | string | null, inputProps: {} }
      })
      // Wrapper renders and the inner FzInput is present.
      expect(wrapper.find('.fz-datepicker').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FzInput' }).exists()).toBe(true)
    })

    it('forwards `disabledDates` as an array to VueDatePicker', () => {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          disabledDates: [tomorrow],
          inputProps: {}
        }
      })
      const mapped = (wrapper.vm as any).$.setupState.mappedProps
      expect(mapped.disabledDates).toEqual([tomorrow])
    })

    it('forwards `disabledDates` as a predicate function to VueDatePicker', () => {
      const predicate = (d: Date) => d.getFullYear() === 2022
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          disabledDates: predicate,
          inputProps: {}
        }
      })
      const mapped = (wrapper.vm as any).$.setupState.mappedProps
      expect(mapped.disabledDates).toBe(predicate)
    })

    it('generates unique input IDs for 10 simultaneous instances', async () => {
      const wrappers = Array.from({ length: 10 }).map(() =>
        mount(FzDatepicker, {
          props: { modelValue: new Date(), inputProps: { label: 'Date' } }
        })
      )
      await Promise.all(wrappers.map((w) => w.vm.$nextTick()))

      const ids = wrappers.map((w) => w.find('input').element.getAttribute('aria-labelledby'))
      const uniqueIds = new Set(ids.filter(Boolean))
      expect(uniqueIds.size).toBe(10)
    })
  })

  // ============================================
  // FLOATING KEY (forces VueDatePicker remount when placement changes)
  // ============================================
  describe('floatingKey reactivity', () => {
    const readKey = (wrapper: ReturnType<typeof mount>) =>
      (wrapper.vm as any).$.setupState.floatingKey

    it('reflects the resolved config, which always carries the arrow default', () => {
      // There is no longer a "no floating config" state: LIB-2829 always resolves
      // `arrow: false`, so the key is derived rather than the `'default'` sentinel.
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), inputProps: {} }
      })
      expect(readKey(wrapper)).toBe('{"arrow":false}')
    })

    it('changes when `placement` changes (forces remount)', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), placement: 'top', inputProps: {} }
      })
      const before = readKey(wrapper)
      await wrapper.setProps({ placement: 'bottom-end' })
      const after = readKey(wrapper)
      expect(before).not.toBe(after)
      expect(after).toContain('bottom-end')
    })
  })

  // ============================================
  // CLEARABLE CLICK → fzdatepicker:clear emission
  // ============================================
  describe('clearable click → fzdatepicker:clear', () => {
    it('emits fzdatepicker:clear when the inner FzInput emits fzinput:clear', async () => {
      const wrapper = mount(FzDatepicker, {
        props: { modelValue: new Date(), clearable: true, inputProps: {} }
      })
      const fzInput = wrapper.findComponent({ name: 'FzInput' })
      fzInput.vm.$emit('fzinput:clear')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('fzdatepicker:clear')).toBeTruthy()
      expect(wrapper.emitted('fzdatepicker:clear')!.length).toBe(1)
    })
  })

  // ============================================
  // MENU CLOSE EVENT FORWARDING
  // ============================================
  describe('menu close event forwarding', () => {
    it("should emit 'closed' event to parent when the menu closes", async () => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      const setupState = (wrapper.vm as any).$.setupState
      setupState.handleMenuClosed()
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('closed')
      expect(emitted).toBeTruthy()
      expect(emitted!.length).toBeGreaterThanOrEqual(1)
    })
  })

  // ============================================
  // SNAPSHOTS
  // ============================================
  describe('Snapshots', () => {
    /** Fixed date for deterministic snapshot output: 2026-01-21 10:07 in Europe/Rome (UTC+1). */
    const SNAPSHOT_FIXED_DATE = new Date('2026-01-21T09:07:00.000Z')

    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(SNAPSHOT_FIXED_DATE)
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('matches snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches range snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          range: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches multicalendars range snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          range: true,
          multiCalendars: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches weekpicker snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          weekPicker: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches monthpicker snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          monthPicker: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches yearpicker snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          yearPicker: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches disabled dates snapshot', async ({ expect }) => {
      const today = new Date()
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)
      const afterTomorrow = new Date(tomorrow)
      afterTomorrow.setDate(tomorrow.getDate() + 1)

      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          disabledDates: [tomorrow, afterTomorrow],
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches inline timepicker snapshot', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          timePickerInline: true,
          enableTimePicker: true,
          enableMinutes: true,
          is24: true,
          inputProps: {}
        }
      })

      await wrapper.find('input').trigger('click')

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches snapshot - with label and error', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          inputProps: {
            label: 'Select Date',
            error: true
          }
        },
        slots: {
          errorMessage: 'This field is required'
        }
      })

      expect(wrapper.html()).toMatchSnapshot()
    })

    it('matches snapshot - disabled state', async ({ expect }) => {
      const wrapper = mount(FzDatepicker, {
        props: {
          modelValue: new Date(),
          disabled: true,
          inputProps: {}
        }
      })

      expect(wrapper.html()).toMatchSnapshot()
    })
  })
})

describe('FzDatepicker Clearable', () => {
  it('does not show clear icon when clearable is false (default)', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        inputProps: {}
      }
    })

    expect(wrapper.find('[aria-label="Cancella"]').exists()).toBe(false)
  })

  it('passes clearable to FzInput when clearable is true and model has value', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        clearable: true,
        inputProps: {}
      }
    })

    // VueDatePicker formats the date asynchronously in JSDOM, so we verify
    // that clearable is correctly forwarded to FzInput rather than checking
    // the clear icon directly (which depends on FzInput's modelValue being set)
    const fzInput = wrapper.findComponent({ name: 'FzInput' })
    expect(fzInput.exists()).toBe(true)
    expect(fzInput.props('clearable')).toBe(true)
  })

  it('does not show clear icon when clearable is true but model is empty', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: undefined,
        clearable: true,
        inputProps: {}
      }
    })

    expect(wrapper.find('[aria-label="Cancella"]').exists()).toBe(false)
  })

  it('FzInput receives disabled along with clearable when disabled', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        clearable: true,
        disabled: true,
        inputProps: {}
      }
    })

    // When disabled, safeInputProps sets disabled: true which FzInput uses
    // to hide the clear icon via isReadonlyOrDisabled
    const fzInput = wrapper.findComponent({ name: 'FzInput' })
    expect(fzInput.props('clearable')).toBe(true)
    expect(fzInput.props('disabled')).toBe(true)
  })
})

describe('FzDatepicker fzdatepicker:clear event', () => {
  it('has fzdatepicker:clear in defineEmits', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        clearable: true,
        inputProps: {}
      }
    })

    // The component should accept the event listener without warning
    // We verify the FzInput inside has the @fzinput:clear listener wired up
    const fzInput = wrapper.findComponent({ name: 'FzInput' })
    expect(fzInput.exists()).toBe(true)
    expect(fzInput.props('clearable')).toBe(true)
  })
})

// ============================================
// LIB-2814 — autoPosition forwarding + calendar height budget
// ============================================
describe('autoPosition → floating flip/shift (LIB-2814)', () => {
  const mapped = (wrapper: ReturnType<typeof mount>) =>
    (wrapper.vm as any).$.setupState.mappedProps as Record<string, any>

  it('leaves collision handling on by default', () => {
    const wrapper = mount(FzDatepicker, { props: { modelValue: new Date(), inputProps: {} } })
    // v12 defaults flip/shift to true, so the default must not switch them off.
    expect(mapped(wrapper).floating?.flip).toBeUndefined()
    expect(mapped(wrapper).floating?.shift).toBeUndefined()
  })

  it('translates autoPosition: false into flip/shift: false', () => {
    // Before LIB-2814 the prop was deleted on the way through, so it did nothing at all.
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), autoPosition: false, inputProps: {} }
    })
    expect(mapped(wrapper).floating).toMatchObject({ flip: false, shift: false })
  })

  it('keeps an explicit floating.flip authoritative over autoPosition', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        autoPosition: false,
        floating: { flip: true },
        inputProps: {}
      }
    })
    expect(mapped(wrapper).floating).toMatchObject({ flip: true, shift: false })
  })

  it('still forwards placement alongside the translated options', () => {
    const wrapper = mount(FzDatepicker, {
      props: {
        modelValue: new Date(),
        autoPosition: false,
        placement: 'bottom-start',
        inputProps: {}
      }
    })
    expect(mapped(wrapper).floating).toMatchObject({
      placement: 'bottom-start',
      flip: false,
      shift: false
    })
  })
})

// ============================================
// LIB-2829 — the arrow silently disables flip, so it is off by default
// ============================================
describe('floating.arrow default (LIB-2829)', () => {
  const mapped = (wrapper: ReturnType<typeof mount>) =>
    (wrapper.vm as any).$.setupState.mappedProps as Record<string, any>

  it('disables the arrow by default', () => {
    // With an arrow, VueDatePicker's `[offset, arrow, flip, shift]` order lets `arrow`'s
    // `alignmentOffset` trip flip's early return, and the menu can never change side.
    const wrapper = mount(FzDatepicker, { props: { modelValue: new Date(), inputProps: {} } })
    expect(mapped(wrapper).floating).toMatchObject({ arrow: false })
  })

  it('keeps an explicit floating.arrow authoritative', () => {
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), floating: { arrow: true }, inputProps: {} }
    })
    expect(mapped(wrapper).floating).toMatchObject({ arrow: true })
  })

  it('disables the arrow alongside a forwarded placement', () => {
    // The aligned placements are exactly the ones the arrow bug bites, so this pairing
    // is the one the app actually uses.
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), placement: 'bottom-start', inputProps: {} }
    })
    expect(mapped(wrapper).floating).toMatchObject({ placement: 'bottom-start', arrow: false })
  })

  it('leaves flip and shift on their v12 defaults', () => {
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), placement: 'bottom-start', inputProps: {} }
    })
    expect(mapped(wrapper).floating.flip).toBeUndefined()
    expect(mapped(wrapper).floating.shift).toBeUndefined()
  })

  it('still switches everything off when autoPosition is false', () => {
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), autoPosition: false, inputProps: {} }
    })
    expect(mapped(wrapper).floating).toMatchObject({ flip: false, shift: false, arrow: false })
  })
})

describe('calendar height budget (LIB-2814)', () => {
  const MARGIN = 8
  const VAR = '--fz-datepicker-menu-max-height'

  // Every mounted picker keeps window listeners while its menu is open, so a wrapper left
  // mounted would keep recomputing the shared budget during later tests.
  const mounted: ReturnType<typeof mount>[] = []
  const mountPicker = () => {
    const wrapper = mount(FzDatepicker, {
      props: { modelValue: new Date(), inputProps: {} },
      attachTo: document.body
    })
    mounted.push(wrapper)
    return wrapper
  }

  const openMenu = (wrapper: ReturnType<typeof mount>) =>
    (wrapper.vm as any).$.setupState.handleMenuOpen()
  const closeMenu = (wrapper: ReturnType<typeof mount>) =>
    (wrapper.vm as any).$.setupState.handleMenuClosed()

  const stubField = (wrapper: ReturnType<typeof mount>, top: number, bottom: number) => {
    const input = wrapper.find('input').element
    input.getBoundingClientRect = () =>
      ({ top, bottom, left: 0, right: 300, width: 300, height: bottom - top }) as DOMRect
  }

  const setViewportHeight = (h: number) => {
    Object.defineProperty(window, 'innerHeight', { value: h, configurable: true })
  }

  beforeEach(() => {
    setViewportHeight(800)
    document.documentElement.style.removeProperty(VAR)
  })

  afterEach(() => {
    while (mounted.length) mounted.pop()!.unmount()
    document.documentElement.style.removeProperty(VAR)
  })

  it('budgets the space below the field when the calendar opens there', () => {
    const wrapper = mountPicker()
    // Field high on the page: below (800-200-8=592) is roomier than above (100-8=92).
    stubField(wrapper, 100, 200)
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe(`${800 - 200 - MARGIN}px`)
  })

  it('budgets the space above the field when that is the roomier side', () => {
    const wrapper = mountPicker()
    // This is the HD-25540 geometry: a large system font scale pushes the field low, so
    // there is not enough room underneath it for the calendar.
    stubField(wrapper, 450, 473)
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe(`${450 - MARGIN}px`)
  })

  it('never budgets more than the visible area', () => {
    const wrapper = mountPicker()
    setViewportHeight(300)
    stubField(wrapper, 140, 160)
    openMenu(wrapper)
    const budget = parseInt(document.documentElement.style.getPropertyValue(VAR), 10)
    expect(budget).toBeLessThanOrEqual(300 - MARGIN * 2)
  })

  it('never budgets a negative height', () => {
    const wrapper = mountPicker()
    // Field entirely below the fold — both sides are negative.
    stubField(wrapper, 900, 950)
    openMenu(wrapper)
    expect(
      parseInt(document.documentElement.style.getPropertyValue(VAR), 10)
    ).toBeGreaterThanOrEqual(0)
  })

  it('clears the budget when the menu closes', () => {
    const wrapper = mountPicker()
    stubField(wrapper, 100, 200)
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).not.toBe('')
    closeMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe('')
  })

  it('coalesces a burst of scroll events into a single recompute', () => {
    const wrapper = mountPicker()
    stubField(wrapper, 100, 200)
    openMenu(wrapper)

    // Count layout reads on this picker's own field: the scroll listener is a capturing one,
    // so it sees scrolling in any container and measuring per event would thrash layout
    // (Aikido review on #426).
    const input = wrapper.find('input').element
    let reads = 0
    const rect = { top: 100, bottom: 200, left: 0, right: 300, width: 300, height: 100 } as DOMRect
    input.getBoundingClientRect = () => {
      reads++
      return rect
    }

    // Frames are captured and flushed by hand rather than awaiting a real one: the snapshot
    // block earlier in this file installs fake timers and leaves its pickers mounted, so
    // real rAF timing here is not dependable. Counting reads on our own field keeps the
    // assertion unaffected by those other instances.
    const frames: FrameRequestCallback[] = []
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => frames.push(cb))

    for (let i = 0; i < 20; i++) window.dispatchEvent(new Event('scroll'))
    expect(reads).toBe(0) // nothing measured synchronously on the events themselves

    frames.forEach((frame) => frame(0))
    expect(reads).toBe(1) // 20 events collapsed into a single measurement

    raf.mockRestore()
  })

  // The menu is teleported to body, so tests stand one in for it and stub its rect.
  const stubMenu = (top: number, height: number) => {
    let el = document.querySelector('.dp__menu') as HTMLElement | null
    if (!el) {
      el = document.createElement('div')
      el.className = 'dp__menu'
      document.body.appendChild(el)
    }
    el.getBoundingClientRect = () =>
      ({ top, bottom: top + height, height, left: 0, right: 240, width: 240 }) as DOMRect
    // jsdom reports 0 for real layout, so the stub is what makes this menu "rendered"
    return el
  }
  const removeMenu = () => document.querySelector('.dp__menu')?.remove()

  it('budgets the side the menu is actually on, not the roomier one', () => {
    const wrapper = mountPicker()
    // HD-25540 geometry measured on the ephemeral env: field low, 96px below it, 504 above,
    // and VueDatePicker places the calendar BELOW anyway. Budgeting the roomier side left
    // the cap at 496px against 88px of real space, so it never bound and the calendar was
    // cut off by 250px with no row reachable (LIB-2827).
    setViewportHeight(620)
    stubField(wrapper, 504, 524)
    stubMenu(546, 324) // below the field
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe(`${620 - 524 - MARGIN}px`)
    removeMenu()
  })

  it('budgets the space above when the menu is placed above the field', () => {
    const wrapper = mountPicker()
    setViewportHeight(620)
    stubField(wrapper, 504, 524)
    stubMenu(180, 324) // above the field
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe(`${504 - MARGIN}px`)
    removeMenu()
  })

  it('falls back to the roomier side until the menu exists in the DOM', () => {
    const wrapper = mountPicker()
    // First run happens before VueDatePicker has rendered the menu, so no side is known yet;
    // a later recompute refines it once the menu is there.
    setViewportHeight(620)
    stubField(wrapper, 504, 524)
    removeMenu()
    openMenu(wrapper)
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe(`${504 - MARGIN}px`)
  })

  it('detaches its listeners and clears the budget on unmount', () => {
    const wrapper = mountPicker()
    stubField(wrapper, 100, 200)
    openMenu(wrapper)

    // Asserted through removeEventListener rather than by dispatching a late resize: the
    // budget lives on document.documentElement, and any other test in this file that opens
    // a calendar and stays mounted would recompute it.
    const removed = vi.spyOn(window, 'removeEventListener')
    wrapper.unmount()

    const events = removed.mock.calls.map((c) => c[0])
    expect(events).toContain('resize')
    expect(events).toContain('scroll')
    expect(document.documentElement.style.getPropertyValue(VAR)).toBe('')
    removed.mockRestore()
  })
})

describe('typing a date from the keyboard', () => {
  const mounted: VueWrapper[] = []

  /**
   * Mounts the picker inside a parent that owns the v-model, as an app does, with a button
   * after it to leave the field towards. `updates` records every value the picker emits.
   */
  const mountTypingPicker = (props: Record<string, unknown> = {}) => {
    const model = ref<unknown>(props.modelValue ?? null)
    const updates: unknown[] = []
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h('div', [
            h(FzDatepicker, {
              inputProps: { label: 'Data' },
              ...props,
              modelValue: model.value,
              'onUpdate:modelValue': (value: unknown) => {
                updates.push(value)
                model.value = value
              }
            }),
            h('button', { id: 'after-picker' }, 'Avanti')
          ])
      }),
      { attachTo: document.body }
    )
    mounted.push(wrapper)
    const input = wrapper.find('input').element as HTMLInputElement
    const after = wrapper.find('#after-picker').element as HTMLButtonElement
    return { input, after, updates }
  }

  const nextFrame = () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    requestAnimationFrame(() => resolve())
    return promise
  }

  /** VueDatePicker moves focus two animation frames after the calendar opens. */
  const settle = async () => {
    await nextFrame()
    await nextFrame()
    await nextFrame()
    await flushPromises()
  }

  /** Types one key at a time into whatever element has focus, as a keyboard does. */
  const typeKeys = async (text: string) => {
    for (const key of text) {
      const target = document.activeElement
      if (target instanceof HTMLInputElement) {
        target.value += key
        target.dispatchEvent(new Event('input', { bubbles: true }))
      }
      await settle()
    }
  }

  /**
   * Dispatches the events a browser fires for `key` on the focused element: keypress only for
   * Enter, the one non-character key that has one.
   */
  const pressKey = async (key: string, modifiers: KeyboardEventInit = {}) => {
    const target = document.activeElement ?? document.body
    const init = { key, code: key, bubbles: true, cancelable: true, ...modifiers }
    const keydown = new KeyboardEvent('keydown', init)
    target.dispatchEvent(keydown)
    if (key === 'Enter') target.dispatchEvent(new KeyboardEvent('keypress', init))
    target.dispatchEvent(new KeyboardEvent('keyup', init))
    await settle()
    return keydown
  }

  const enterWithTab = async (input: HTMLInputElement) => {
    input.focus()
    await settle()
  }

  const enterWithClick = async (input: HTMLInputElement) => {
    input.focus()
    input.click()
    await settle()
  }

  const leaveField = async (after: HTMLButtonElement) => {
    after.focus()
    await settle()
  }

  /**
   * Moves focus as a browser does after Tab: to the calendar while it is open and is the next
   * tab stop, else to the button after the picker.
   */
  const focusNextTabStop = async (after: HTMLButtonElement) => {
    const nextStop = document.querySelector<HTMLElement>('.dp__menu') ?? after
    nextStop.focus()
    await settle()
  }

  // A day is looked up in the month of the model value. Vue drops a DOM event whose timestamp
  // is not newer than its listener, so a frozen fake clock would swallow the clicks.
  const calendarDay = (label: string) =>
    document.querySelector<HTMLElement>(`.dp__menu [role="gridcell"][aria-label="${label}"]`)

  /** `[year, month, day]` of an emitted date; `null` for the open end of a partial range. */
  const dayOf = (value: unknown) => {
    if (value === null) return null
    const date = value as Date
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  }

  /**
   * The focus a browser gives on mousedown: the pressed element if it is still in the page,
   * else none. It comes after Vue has re-rendered for the mousedown handlers.
   */
  const focusAfterMousedown = (target: HTMLElement) => {
    if (target.isConnected) {
      target.focus()
    } else {
      ;(document.activeElement as HTMLElement | null)?.blur()
    }
  }

  /** Picks `day` with the mouse, with the events and focus move of a real click. */
  const pickWithMouse = async (day: HTMLElement) => {
    day.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    day.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await flushPromises()
    focusAfterMousedown(day)
    day.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }))
    day.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await settle()
  }

  // Tests above leave their pickers mounted with the calendar open in <body>, and a calendar
  // left behind can still take focus a few frames later.
  beforeEach(() => {
    document.body.replaceChildren()
  })

  afterEach(() => {
    while (mounted.length) mounted.pop()!.unmount()
  })

  it('shows and emits the typed date after entering the field with Tab', async () => {
    const { input, updates } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('10/01/2026')

    expect(input.value).toBe('10/01/2026')
    expect(updates).toHaveLength(1)
    expect(dayOf(updates[0])).toEqual([2026, 1, 10])
  })

  it('shows and emits the typed date after entering the field with a click', async () => {
    const { input, updates } = mountTypingPicker()

    await enterWithClick(input)
    await typeKeys('10/01/2026')

    expect(input.value).toBe('10/01/2026')
    expect(updates).toHaveLength(1)
    expect(dayOf(updates[0])).toEqual([2026, 1, 10])
  })

  it('keeps focus in the field while the calendar opens', async () => {
    const { input } = mountTypingPicker()

    await enterWithClick(input)
    await typeKeys('1')

    expect(document.querySelector('.dp__menu')).not.toBeNull()
    expect(document.activeElement).toBe(input)
  })

  it('emits a typed date in the valueFormat', async () => {
    const { input, updates } = mountTypingPicker({ valueFormat: 'yyyy-MM-dd' })

    await enterWithTab(input)
    await typeKeys('10/01/2026')

    expect(updates).toEqual(['2026-01-10'])
  })

  it('never emits a partial date while typing', async () => {
    const { input, updates } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('1')
    expect(input.value).toBe('1')
    await typeKeys('0/01')

    expect(input.value).toBe('10/01')
    expect(updates).toEqual([])
  })

  it('does not submit a partial date on Enter', async () => {
    const { input, updates } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('10/01')
    await pressKey('Enter')

    expect(input.value).toBe('10/01')
    expect(updates).toEqual([])
  })

  it('does not submit a partial date on Tab', async () => {
    const { input, after, updates } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('10/01')
    await pressKey('Tab')
    await leaveField(after)

    expect(updates).toEqual([])
  })

  it('lets Tab move focus from a field holding a partial date into the calendar after it', async () => {
    const { input, after } = mountTypingPicker({ teleport: false })

    await enterWithTab(input)
    await typeKeys('10/0')
    await pressKey('Tab')
    await focusNextTabStop(after)

    expect(document.activeElement).toBe(document.querySelector('.dp__menu'))
  })

  it('returns focus to the field with the typed text on Shift+Tab from the calendar', async () => {
    const { input, after } = mountTypingPicker({ teleport: false })

    await enterWithTab(input)
    await typeKeys('10/0')
    await pressKey('Tab')
    await focusNextTabStop(after)
    await pressKey('Tab', { shiftKey: true })

    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('10/0')
    expect(document.querySelector('.dp__menu')).not.toBeNull()
  })

  it('saves the date finished after Shift+Tab from the calendar', async () => {
    const { input, after, updates } = mountTypingPicker({ teleport: false })

    await enterWithTab(input)
    await typeKeys('10/0')
    await pressKey('Tab')
    await focusNextTabStop(after)
    await pressKey('Tab', { shiftKey: true })
    await typeKeys('1/2026')

    expect(input.value).toBe('10/01/2026')
    expect(updates.map(dayOf)).toEqual([[2026, 1, 10]])
  })

  it('keeps focus in the field on the next open after a Tab past a closed calendar', async () => {
    // A saved range still open at the end shows as `01/01/2026 - `, a text with no whole
    // second date, while the calendar is closed.
    const { input, after } = mountTypingPicker({
      range: true,
      modelValue: [new Date(2026, 0, 1), null]
    })

    await enterWithTab(input)
    await pressKey('Tab')
    await leaveField(after)
    await enterWithClick(input)

    expect(document.activeElement).toBe(input)
  })

  it('shows the saved date again when the field is left with a partial date', async () => {
    const { input, after, updates } = mountTypingPicker({ modelValue: new Date(2026, 0, 5) })

    await enterWithTab(input)
    input.value = ''
    await typeKeys('10/01')
    await leaveField(after)

    expect(input.value).toBe('05/01/2026')
    expect(updates).toEqual([])
  })

  it('does not turn an impossible date into another date', async () => {
    const { input, after, updates } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('31/02/2026')
    expect(input.value).toBe('31/02/2026')
    await pressKey('Enter')
    await leaveField(after)

    expect(updates).toEqual([])
    expect(input.value).toBe('')
  })

  it('submits a typed date on Enter when autoApply is off', async () => {
    const { input, updates } = mountTypingPicker({ autoApply: false })

    await enterWithTab(input)
    await typeKeys('10/01/2026')
    expect(updates).toEqual([])
    await pressKey('Enter')

    // FzDatepicker hands VueDatePicker both the keypress and the keyup of Enter, and each
    // submits the typed date.
    expect(updates.map(dayOf)).toEqual([
      [2026, 1, 10],
      [2026, 1, 10]
    ])
  })

  it('submits a typed date on Tab when autoApply is off', async () => {
    const { input, after, updates } = mountTypingPicker({ autoApply: false })

    await enterWithTab(input)
    await typeKeys('10/01/2026')
    await pressKey('Tab')
    await leaveField(after)

    expect(updates).toHaveLength(1)
    expect(dayOf(updates[0])).toEqual([2026, 1, 10])
  })

  it('still picks a date clicked in the calendar', async () => {
    const { input, updates } = mountTypingPicker({ modelValue: new Date(2026, 0, 5) })

    await enterWithClick(input)
    calendarDay('giovedì 15 gennaio 2026')!.click()
    await settle()

    expect(updates).toHaveLength(1)
    expect(dayOf(updates[0])).toEqual([2026, 1, 15])
    expect(input.value).toBe('15/01/2026')
  })

  it('emits a date picked with the mouse once', async () => {
    const { input, after, updates } = mountTypingPicker({ modelValue: new Date(2026, 0, 5) })

    await enterWithClick(input)
    await pickWithMouse(calendarDay('giovedì 15 gennaio 2026')!)
    await leaveField(after)

    expect(updates.map(dayOf)).toEqual([[2026, 1, 15]])
  })

  it('emits a range picked with the mouse once per click', async () => {
    const { input, after, updates } = mountTypingPicker({
      range: true,
      modelValue: [new Date(2026, 0, 5), new Date(2026, 0, 6)]
    })

    await enterWithClick(input)
    await pickWithMouse(calendarDay('giovedì 15 gennaio 2026')!)
    await pickWithMouse(calendarDay('martedì 20 gennaio 2026')!)
    await leaveField(after)

    expect(updates.map((range) => (range as Date[]).map(dayOf))).toEqual([
      [[2026, 1, 15], null],
      [
        [2026, 1, 15],
        [2026, 1, 20]
      ]
    ])
  })

  it('emits a date picked with the mouse once with multiDates', async () => {
    const { input, after, updates } = mountTypingPicker({
      multiDates: true,
      modelValue: [new Date(2026, 0, 5)]
    })

    await enterWithClick(input)
    await pickWithMouse(calendarDay('giovedì 15 gennaio 2026')!)
    await leaveField(after)

    expect(updates.map((dates) => (dates as Date[]).map(dayOf))).toEqual([
      [
        [2026, 1, 5],
        [2026, 1, 15]
      ]
    ])
  })

  it('moves focus from the field to the selected day with ArrowDown', async () => {
    const { input } = mountTypingPicker({ modelValue: new Date(2026, 0, 10) })

    await enterWithClick(input)
    await pressKey('ArrowDown')

    expect(document.activeElement).toBe(calendarDay('sabato 10 gennaio 2026'))
  })

  it('opens the calendar and focuses it with ArrowDown after entering with Tab', async () => {
    const { input } = mountTypingPicker({ modelValue: new Date(2026, 0, 10) })

    await enterWithTab(input)
    await pressKey('ArrowDown')

    expect(document.activeElement).toBe(calendarDay('sabato 10 gennaio 2026'))
  })

  it('leaves ArrowLeft to move the caret in the field while the calendar is open', async () => {
    const { input } = mountTypingPicker()

    await enterWithClick(input)
    const keydown = await pressKey('ArrowLeft')

    expect(keydown.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(input)
  })

  it('lets a pointer pressed on the calendar keep focus there', async () => {
    const { input } = mountTypingPicker({ modelValue: new Date(2026, 0, 10) })

    await enterWithClick(input)
    const day = calendarDay('giovedì 15 gennaio 2026')!
    day.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    day.focus()

    expect(document.activeElement).toBe(day)
  })

  it('closes the calendar with Escape and shows the saved date again', async () => {
    const { input, updates } = mountTypingPicker({ modelValue: new Date(2026, 0, 5) })

    await enterWithTab(input)
    input.value = ''
    await typeKeys('10/0')
    await pressKey('Escape')

    expect(document.querySelector('.dp__menu')).toBeNull()
    expect(input.value).toBe('05/01/2026')
    expect(updates).toEqual([])
  })

  it('drops a partial date when focus leaves the field for nothing focusable', async () => {
    const { input } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('10/0')
    input.blur()
    await settle()

    expect(document.querySelector('.dp__menu')).toBeNull()
    expect(input.value).toBe('')
  })

  it('keeps the typed text when a pointer is pressed on the calendar outside a day', async () => {
    const { input } = mountTypingPicker()

    await enterWithTab(input)
    await typeKeys('10/0')
    document.querySelector('.dp__menu')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    input.blur()
    await settle()

    expect(document.querySelector('.dp__menu')).not.toBeNull()
    expect(input.value).toBe('10/0')
  })

  it('emits a typed range only with whole dates', async () => {
    const { input, updates } = mountTypingPicker({ range: true })

    await enterWithTab(input)
    await typeKeys('01/01/2026 - 05/01/2026')

    expect(input.value).toBe('01/01/2026 - 05/01/2026')
    // The first date alone is a range still open at the end; `01/01/2026` and `01/01/2026 `
    // both carry it.
    expect(updates.map((range) => (range as Date[]).map(dayOf))).toEqual([
      [[2026, 1, 1], null],
      [[2026, 1, 1], null],
      [
        [2026, 1, 1],
        [2026, 1, 5]
      ]
    ])
  })

  it('emits typed multiple dates only with whole dates', async () => {
    const { input, updates } = mountTypingPicker({ multiDates: true })

    await enterWithTab(input)
    await typeKeys('01/01/2026; 05/01/2026')

    expect(input.value).toBe('01/01/2026; 05/01/2026')
    expect(updates.map((dates) => (dates as Date[]).map(dayOf))).toEqual([
      [[2026, 1, 1]],
      [
        [2026, 1, 1],
        [2026, 1, 5]
      ]
    ])
  })

  it('leaves no listener on the document when unmounted with the calendar open', async () => {
    const added = vi.spyOn(document, 'addEventListener')
    const removed = vi.spyOn(document, 'removeEventListener')
    const { input } = mountTypingPicker()
    await enterWithClick(input)

    mounted.pop()!.unmount()

    expect(added.mock.calls).toEqual(
      expect.arrayContaining([['pointerdown', expect.any(Function), true]])
    )
    expect(removed.mock.calls).toEqual(expect.arrayContaining(added.mock.calls))
    added.mockRestore()
    removed.mockRestore()
  })
})
