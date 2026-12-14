import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ThemeSwitcher from '../ThemeSwitcher'
import { Theme, ThemeProvider } from '~/context/theme.provider'

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders sun icon in default light mode and toggles to moon icon in dark mode', async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>,
    )

    expect(screen.getByRole('img', { name: 'sun' })).toBeInTheDocument()

    await user.click(screen.getByRole('img', { name: 'sun' }))

    expect(screen.getByRole('img', { name: 'moon' })).toBeInTheDocument()
    expect(localStorage.getItem('theme')).toBe(Theme.Dark)

    await user.click(screen.getByRole('img', { name: 'moon' }))

    expect(screen.getByRole('img', { name: 'sun' })).toBeInTheDocument()
    expect(localStorage.getItem('theme')).toBe(Theme.Light)
  })
})
