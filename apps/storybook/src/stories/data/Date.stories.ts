import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import { FzDate, formatDate } from '@fiscozen/date'
import { FzDisplayField } from '@fiscozen/displayfield'

const meta = {
  title: 'Data/FzDate',
  component: FzDate,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'text' },
    format: {
      control: 'select',
      options: ['medium', 'numeric']
    }
  },
  args: {
    value: '2025-12-22'
  }
} satisfies Meta<typeof FzDate>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement, step }) => {
    const date = within(canvasElement).getByText('22 dic 2025')

    await step('Verify the date is visible in the medium format', async () => {
      await expect(date).toBeVisible()
    })

    await step('Verify the date is machine-readable', async () => {
      await expect(date.tagName).toBe('TIME')
      await expect(date).toHaveAttribute('datetime', '2025-12-22')
    })
  }
}

export const Numeric: Story = {
  args: { format: 'numeric' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('22/12/2025')).toBeVisible()
  }
}

export const Instant: Story = {
  args: { value: '2025-12-22T23:30:00Z' },
  play: async ({ canvasElement, step }) => {
    await step('Verify the instant is shown on its Italian day', async () => {
      await expect(within(canvasElement).getByText('23 dic 2025')).toBeVisible()
    })
  }
}

export const NoDate: Story = {
  args: { value: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('time')).toBeNull()
  }
}

export const InsideText: Story = {
  render: (args) => ({
    components: { FzDate },
    setup: () => ({ args }),
    template: '<p class="text-lg font-semibold">Emessa il <FzDate v-bind="args" /></p>'
  }),
  play: async ({ canvasElement, step }) => {
    const date = within(canvasElement).getByText('22 dic 2025')

    await step('Verify the date inherits the typography of the text', async () => {
      const paragraph = date.parentElement as HTMLElement
      await expect(getComputedStyle(date).fontSize).toBe(getComputedStyle(paragraph).fontSize)
      await expect(getComputedStyle(date).fontWeight).toBe(getComputedStyle(paragraph).fontWeight)
    })
  }
}

export const FormatDateInTextProp: Story = {
  render: (args) => ({
    components: { FzDisplayField },
    setup: () => ({ text: formatDate(args.value, args.format) }),
    template: '<FzDisplayField label="Data di emissione" :value="text" />'
  }),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('22 dic 2025')).toBeVisible()
  }
}
