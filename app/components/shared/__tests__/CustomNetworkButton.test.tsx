import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'
import { createRemixStub } from '@remix-run/testing'

import CustomNetworkButton from '../CustomNetworkButton'
import enMessages from '../../../lib/languages/en.json'

const renderCustomNetworkButton = (
  customHorizonAddress = '',
  customSorobanRPCAddress = '',
) => {
  const Stub = createRemixStub([
    {
      path: '/',
      Component: () => (
        <IntlProvider locale="en" messages={enMessages}>
          <CustomNetworkButton
            customHorizonAddress={customHorizonAddress}
            customSorobanRPCAddress={customSorobanRPCAddress}
          />
        </IntlProvider>
      ),
    },
    {
      path: '/settings',
      action: () => null,
    },
  ])

  return render(<Stub />)
}

describe('CustomNetworkButton', () => {
  it('marks button active only when both Horizon and Soroban URLs are valid', () => {
    const { unmount } = renderCustomNetworkButton(
      'https://horizon.example.com',
      'https://soroban.example.com',
    )
    expect(
      screen.getByRole('button', { name: enMessages['network.set-custom'] }),
    ).toHaveClass('is-active')
    unmount()

    renderCustomNetworkButton('not-a-valid-url', 'https://soroban.example.com')
    expect(
      screen.getByRole('button', { name: enMessages['network.set-custom'] }),
    ).toHaveClass('is-inactive')
  })

  it('opens the modal, allows editing Horizon and Soroban inputs, and clears both on Clear', async () => {
    const user = userEvent.setup()
    renderCustomNetworkButton(
      'http://localhost:8000',
      'http://localhost:8000/soroban/rpc',
    )

    await user.click(
      screen.getByRole('button', { name: enMessages['network.set-custom'] }),
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()

    const horizonInput = screen.getByPlaceholderText('http://localhost:8000')
    const sorobanInput = screen.getByPlaceholderText(
      'http://localhost:8000/soroban/rpc',
    )

    expect(horizonInput).toHaveValue('http://localhost:8000')
    expect(sorobanInput).toHaveValue('http://localhost:8000/soroban/rpc')

    await user.clear(horizonInput)
    await user.type(horizonInput, 'https://custom.horizon.org')
    expect(horizonInput).toHaveValue('https://custom.horizon.org')

    await user.click(screen.getByRole('button', { name: 'Clear' }))

    expect(horizonInput).toHaveValue('')
    expect(sorobanInput).toHaveValue('')
    expect(
      screen.getByRole('button', { name: enMessages['save'] }),
    ).toBeInTheDocument()
  })

  it('closes the modal when the close button is clicked', async () => {
    const user = userEvent.setup()
    renderCustomNetworkButton()

    await user.click(
      screen.getByRole('button', { name: enMessages['network.set-custom'] }),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
