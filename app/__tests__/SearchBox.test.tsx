import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'
import { Buffer } from 'buffer'
import { Keypair, StrKey } from '@stellar/stellar-sdk'
import { useLocation, useNavigate } from '@remix-run/react'

import SearchBox from '../SearchBox'
import enMessages from '../lib/languages/en.json'

const mockNavigate = jest.fn()

jest.mock('@remix-run/react', () => ({
  ...jest.requireActual('@remix-run/react'),
  useNavigate: jest.fn(),
  useLocation: jest.fn(),
}))

const renderSearchBox = (pathname = '/operations') => {
  ;(useNavigate as jest.Mock).mockReturnValue(mockNavigate)
  ;(useLocation as jest.Mock).mockReturnValue({ pathname })

  return render(
    <IntlProvider locale="en" messages={enMessages}>
      <SearchBox />
    </IntlProvider>,
  )
}

describe('SearchBox', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders default placeholder and hides claimable balance prompt outside claimable-balance routes', () => {
    renderSearchBox('/ledgers')

    expect(
      screen.getByPlaceholderText(enMessages['search.placeHolder']),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(enMessages['search.message.claimableBalance']),
    ).not.toBeInTheDocument()
  })

  it('renders claimable-balance placeholder and guidance message on claimable-balance routes', () => {
    renderSearchBox('/claimable-balances')

    expect(
      screen.getByPlaceholderText(
        enMessages['search.placeHolder.claimableBalance'],
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(enMessages['search.message.claimableBalance']),
    ).toBeInTheDocument()
  })

  it('does not navigate when submitted with empty or whitespace-only input', async () => {
    const user = userEvent.setup()
    renderSearchBox('/operations')

    const input = screen.getByRole('textbox')
    await user.type(input, '   {Enter}')

    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('navigates to matching path on Enter submit and on search icon click', async () => {
    const user = userEvent.setup()
    const { container } = renderSearchBox('/operations')

    const input = screen.getByRole('textbox')
    await user.type(input, '123456{Enter}')
    expect(mockNavigate).toHaveBeenCalledWith('/ledger/123456')

    await user.clear(input)
    await user.type(input, 'MOBI')
    const searchIcon = container.querySelector('img[src="/search.svg"]')
    expect(searchIcon).not.toBeNull()
    await user.click(searchIcon as Element)
    expect(mockNavigate).toHaveBeenCalledWith('/asset/MOBI')
  })

  it('clears the search input when a Stellar secret key is entered for security (#62)', async () => {
    const user = userEvent.setup()
    const secretKey = StrKey.encodeEd25519SecretSeed(Buffer.alloc(32, 5))
    const publicKey = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 5))
    const fromSecretSpy = jest
      .spyOn(Keypair, 'fromSecret')
      .mockReturnValue({ publicKey: () => publicKey } as unknown as Keypair)
    renderSearchBox('/operations')

    const input = screen.getByRole('textbox')
    await user.type(input, `${secretKey}{Enter}`)

    expect(input).toHaveValue('')
    expect(mockNavigate).toHaveBeenCalledWith(`/account/${publicKey}`)
    fromSecretSpy.mockRestore()
  })

  it('opens and closes the Search Help modal from the info icon', async () => {
    const user = userEvent.setup()
    renderSearchBox('/operations')

    const infoIcon = screen.getByRole('img', { name: 'search info' })
    await user.click(infoIcon)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Search Help')).toBeInTheDocument()

    const closeButton = screen.getByRole('button', { name: 'Close' })
    await user.click(closeButton)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
