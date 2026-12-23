import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { FzDate } from '..'

describe('FzDate', () => {
  it('shows the date as "22 dic 2025" by default', () => {
    const wrapper = mount(FzDate, { props: { value: '2025-12-22' } })

    expect(wrapper.text()).toBe('22 dic 2025')
  })

  it('shows the date as "22/12/2025" in the numeric format', () => {
    const wrapper = mount(FzDate, { props: { value: '2025-12-22', format: 'numeric' } })

    expect(wrapper.text()).toBe('22/12/2025')
  })

  it('exposes an ISO string to assistive technology and parsers as written', () => {
    const wrapper = mount(FzDate, { props: { value: '2025-12-22' } })

    expect(wrapper.get('time').attributes('datetime')).toBe('2025-12-22')
  })

  it('exposes a Date as an ISO instant', () => {
    const wrapper = mount(FzDate, { props: { value: new Date('2025-12-22T10:30:00Z') } })

    expect(wrapper.get('time').attributes('datetime')).toBe('2025-12-22T10:30:00.000Z')
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an invalid Date', new Date('domani')]
  ])('renders no element for %s', (_case, value) => {
    const wrapper = mount(FzDate, { props: { value } })

    expect(wrapper.find('time').exists()).toBe(false)
  })

  it('follows a value that changes', async () => {
    const wrapper = mount(FzDate, { props: { value: '2025-12-22' } })

    await wrapper.setProps({ value: '2026-01-07' })

    expect(wrapper.text()).toBe('7 gen 2026')
  })
})
