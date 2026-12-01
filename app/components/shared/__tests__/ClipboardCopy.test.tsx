import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ClipboardCopy from '../ClipboardCopy'

describe('ClipboardCopy', () => {
  const originalClipboard = navigator.clipboard

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
    })
  })

  it('copies text using navigator.clipboard and resets copied state after 10 seconds', async () => {
    jest.useFakeTimers()
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<ClipboardCopy text="GABC123456" />)

    const icon = screen.getByRole('img', { name: 'clipboard' })
    await user.click(icon)

    expect(writeText).toHaveBeenCalledWith('GABC123456')

    await user.hover(icon)
    expect(await screen.findByText('Copied!')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(10000)
    })

    await user.unhover(icon)
    await user.hover(icon)
    expect(await screen.findByText('Copy to Clipboard')).toBeInTheDocument()
  })

  it('falls back to document.execCommand when navigator.clipboard is unavailable', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    const execCommand = jest.fn().mockReturnValue(true)
    Object.defineProperty(document, 'execCommand', {
      value: execCommand,
      configurable: true,
    })

    render(<ClipboardCopy text="FALLBACK_TEXT" />)

    await user.click(screen.getByRole('img', { name: 'clipboard' }))

    expect(execCommand).toHaveBeenCalledWith('copy')
  })

  it('logs error safely without crashing when clipboard write fails', async () => {
    const user = userEvent.setup()
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const writeText = jest
      .fn()
      .mockRejectedValue(new Error('Clipboard blocked'))
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<ClipboardCopy text="BLOCKED_TEXT" />)

    await user.click(screen.getByRole('img', { name: 'clipboard' }))

    expect(errorSpy).toHaveBeenCalled()
  })
})
