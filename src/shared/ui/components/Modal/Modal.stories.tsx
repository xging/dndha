import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Modal, type ModalProps } from '../index'

const ModalExample = (args: ModalProps) => {
  const [open, setOpen] = useState(args.open)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Открыть окно</Button>
      <Modal {...args} open={open} onOpenChange={setOpen} />
    </>
  )
}

const meta = {
  title: 'Modals/Modal',
  component: ModalExample,
  args: {
    open: false,
    title: 'Удалить персонажа?',
    description: 'Это действие нельзя отменить.',
    children: <Button variant="danger">Удалить</Button>,
    onOpenChange: () => undefined,
  },
  argTypes: {
    open: { control: false },
    role: { control: 'radio', options: ['dialog', 'alertdialog'], description: 'Семантика диалога; alertdialog подходит для срочного подтверждения.' },
  },
  parameters: {
    docs: { description: { component: 'Модальное окно на нативном dialog с поддержкой Escape и фокусировки браузера.' } },
  },
} satisfies Meta<typeof ModalExample>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const LongContent: Story = {
  args: {
    open: true,
    title: 'Выберите персонажа',
    description: 'Прокрутите список, чтобы увидеть все варианты.',
    children: (
      <div>
        {Array.from({ length: 20 }, (_, index) => (
          <p key={index}>Персонаж {index + 1}</p>
        ))}
      </div>
    ),
  },
}
export const OpenOnLoad: Story = {
  args: { open: true },
  render: (args) => {
    const OpenModal = () => {
      const [open, setOpen] = useState(true)
      return <Modal {...args} open={open} onOpenChange={setOpen} />
    }
    return <OpenModal />
  },
}
