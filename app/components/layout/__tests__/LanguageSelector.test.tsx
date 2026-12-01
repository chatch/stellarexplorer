import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'

import LanguageSelector from '../LanguageSelector'
import enMessages from '../../../lib/languages/en.json'

describe('LanguageSelector', () => {
  it('renders accessible toggle button and opens language menu on click', async () => {
    const user = userEvent.setup()
    const switcher = jest.fn()

    render(
      <IntlProvider locale="en" messages={enMessages}>
        <LanguageSelector switcher={switcher} />
      </IntlProvider>,
    )

    const toggleButton = screen.getByRole('button', {
      name: enMessages['language.selector'],
    })
    expect(toggleButton).toBeInTheDocument()

    await user.click(toggleButton)

    expect(screen.getByText('English')).toBeInTheDocument()
    expect(screen.getByText('Français')).toBeInTheDocument()
    expect(screen.getByText('日本語')).toBeInTheDocument()
    expect(screen.getByText(enMessages['translate.help'])).toBeInTheDocument()
  })

  it('invokes switcher callback when a language option is selected', async () => {
    const user = userEvent.setup()
    const switcher = jest.fn()

    render(
      <IntlProvider locale="en" messages={enMessages}>
        <LanguageSelector switcher={switcher} />
      </IntlProvider>,
    )

    await user.click(
      screen.getByRole('button', { name: enMessages['language.selector'] }),
    )
    await user.click(screen.getByText('Français'))

    expect(switcher).toHaveBeenCalledTimes(1)
  })
})
