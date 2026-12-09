import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'
import { MemoryRouter } from 'react-router-dom'
import { Buffer } from 'buffer'
import { StrKey } from '@stellar/stellar-sdk'

import CreateAccount from '../CreateAccount'
import Payment from '../Payment'
import enMessages from '../../../lib/languages/en.json'

describe('Payment', () => {
  const recipientKey = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 1))
  const issuerKey = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 2))

  it('renders native XLM payment with formatted amount and recipient link', () => {
    render(
      <MemoryRouter>
        <IntlProvider locale="en" messages={enMessages}>
          <Payment
            id="op-1"
            amount="42.5000000"
            assetCode=""
            assetIssuer=""
            assetType="native"
            to={recipientKey}
            toMuxed=""
            sourceAccount={issuerKey}
            time="2026-01-01T00:00:00Z"
            pagingToken="1"
          />
        </IntlProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText(/42\.5/)).toBeInTheDocument()
    expect(screen.getByText(/XLM/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: recipientKey.slice(0, 4) }),
    ).toHaveAttribute('href', `/account/${recipientKey}`)
  })

  it('renders non-native credit asset issuer and prefers muxed recipient when provided', () => {
    const muxedAddress = StrKey.encodeMed25519PublicKey(Buffer.alloc(40, 3))

    render(
      <MemoryRouter>
        <IntlProvider locale="en" messages={enMessages}>
          <Payment
            id="op-2"
            amount="10.0000000"
            assetCode="USDC"
            assetIssuer={issuerKey}
            assetType="credit_alphanum4"
            to={recipientKey}
            toMuxed={muxedAddress}
            sourceAccount={issuerKey}
            time="2026-01-01T00:00:00Z"
            pagingToken="2"
          >
            <span>Path Detail</span>
          </Payment>
        </IntlProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText(/USDC/)).toBeInTheDocument()
    expect(screen.getByText('Path Detail')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: issuerKey.slice(0, 4) }),
    ).toHaveAttribute('href', `/account/${issuerKey}`)
    expect(
      screen.getByRole('link', {
        name: new RegExp(`^${muxedAddress.slice(0, 4)}`),
      }),
    ).toHaveAttribute('href', `/account/${muxedAddress}`)
  })
})

describe('CreateAccount', () => {
  it('renders created account link and formatted starting balance', () => {
    const accountKey = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 4))

    render(
      <MemoryRouter>
        <IntlProvider locale="en" messages={enMessages}>
          <CreateAccount account={accountKey} startingBalance="100.0000000" />
        </IntlProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText(/100/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: accountKey.slice(0, 4) }),
    ).toHaveAttribute('href', `/account/${accountKey}`)
  })
})
