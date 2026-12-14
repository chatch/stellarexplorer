import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Theme, ThemeProvider, useTheme } from '../theme.provider'

const ThemeConsumer = () => {
  const [theme, setTheme] = useTheme()
  return (
    <div>
      <span data-testid="current-theme">{theme}</span>
      <button onClick={() => setTheme(Theme.Dark)}>Set Dark</button>
      <button onClick={() => setTheme(Theme.Light)}>Set Light</button>
    </div>
  )
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults to light theme when localStorage has no saved theme', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('current-theme')).toHaveTextContent(Theme.Light)
  })

  it('restores saved theme from localStorage on mount', () => {
    localStorage.setItem('theme', Theme.Dark)

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('current-theme')).toHaveTextContent(Theme.Dark)
  })

  it('updates theme state when consumers call setTheme', async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Set Dark' }))
    expect(screen.getByTestId('current-theme')).toHaveTextContent(Theme.Dark)

    await user.click(screen.getByRole('button', { name: 'Set Light' }))
    expect(screen.getByTestId('current-theme')).toHaveTextContent(Theme.Light)
  })
})
