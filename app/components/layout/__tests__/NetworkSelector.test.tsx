import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'
import { createRemixStub } from '@remix-run/testing'
import Cookies from 'js-cookie'

import NetworkSelector from '../NetworkSelector'
import enMessages from '../../../lib/languages/en.json'

jest.mock('js-cookie', () => ({
  get: jest.fn(),
  set: jest.fn(),
  remove: jest.fn(),
}))

const renderNetworkSelector = (
  props: Partial<React.ComponentProps<typeof NetworkSelector>> = {},
) => {
  const Stub = createRemixStub([
    {
      path: '/',
      Component: () => (
        <IntlProvider locale="en" messages={enMessages}>
          <NetworkSelector
            networkType="public"
            isLocal={false}
            isCustom={false}
            customHorizonAddress=""
            customSorobanRPCAddress=""
            {...props}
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

describe('NetworkSelector', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('highlights the active network button and marks others inactive', () => {
    renderNetworkSelector({ networkType: 'test', isCustom: false })

    expect(screen.getByRole('button', { name: 'PUBLIC' })).toHaveClass(
      'is-inactive',
    )
    expect(screen.getByRole('button', { name: 'TEST' })).toHaveClass(
      'is-active',
    )
    expect(screen.getByRole('button', { name: 'FUTURE' })).toHaveClass(
      'is-inactive',
    )
  })

  it('marks all core network buttons inactive when a custom network is active', () => {
    renderNetworkSelector({
      networkType: 'public',
      isCustom: true,
      customHorizonAddress: 'https://custom-horizon.example.com',
      customSorobanRPCAddress: 'https://custom-soroban.example.com',
    })

    expect(screen.getByRole('button', { name: 'PUBLIC' })).toHaveClass(
      'is-inactive',
    )
    expect(screen.getByRole('button', { name: 'TEST' })).toHaveClass(
      'is-inactive',
    )
    expect(screen.getByRole('button', { name: 'FUTURE' })).toHaveClass(
      'is-inactive',
    )
    expect(
      screen.getByRole('button', { name: enMessages['network.set-custom'] }),
    ).toHaveClass('is-active')
  })

  it('clears custom network cookies and sets selected network cookie on click in localhost', async () => {
    const user = userEvent.setup()
    renderNetworkSelector({ networkType: 'public', isCustom: false })

    await user.click(screen.getByRole('button', { name: 'TEST' }))

    expect(Cookies.remove).toHaveBeenCalledWith('horizonAddress')
    expect(Cookies.remove).toHaveBeenCalledWith('sorobanRPCAddress')
    expect(Cookies.set).toHaveBeenCalledWith('network', 'test')
  })
})
