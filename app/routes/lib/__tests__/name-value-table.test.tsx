import { render, screen, waitFor } from '@testing-library/react'
import { IntlProvider } from 'react-intl'
import { useLoaderData, useParams } from '@remix-run/react'

import { nameValueAccountTab } from '../name-value-table'
import { loadAccount } from '~/lib/stellar/server_request_utils'
import enMessages from '../../../lib/languages/en.json'

jest.mock('@remix-run/react', () => ({
  ...jest.requireActual('@remix-run/react'),
  useLoaderData: jest.fn(),
  useParams: jest.fn(),
}))

jest.mock('~/lib/stellar/server', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}))

jest.mock('~/lib/stellar/server_request_utils', () => ({
  loadAccount: jest.fn(),
}))

describe('nameValueAccountTab', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useLoaderData as jest.Mock).mockReturnValue({
      serverAddress: 'https://horizon.stellar.org',
      networkType: 'public',
    })
    ;(useParams as jest.Mock).mockReturnValue({
      accountId: 'GABC1234',
    })
  })

  it('renders nothing while loading and then displays account key/value rows', async () => {
    let resolveLoad!: (value: unknown) => void
    ;(loadAccount as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveLoad = resolve
      }),
    )

    const FlagsTab = nameValueAccountTab('Flags')
    const { container } = render(
      <IntlProvider locale="en" messages={enMessages}>
        <FlagsTab />
      </IntlProvider>,
    )

    expect(container.firstChild).toBeNull()
    expect(document.title).toBe('Stellar Explorer | Account Flags GABC1234')

    resolveLoad({
      account: {
        flags: {
          auth_required: true,
          auth_revocable: false,
        },
      },
    })

    await waitFor(() => {
      expect(screen.getByText('auth_required')).toBeInTheDocument()
    })
    expect(screen.getByText('true')).toBeInTheDocument()
    expect(screen.getByText('auth_revocable')).toBeInTheDocument()
    expect(screen.getByText('false')).toBeInTheDocument()
  })

  it('renders No Data when the account section object is empty', async () => {
    ;(loadAccount as jest.Mock).mockResolvedValue({
      account: {
        data: {},
      },
    })

    const DataTab = nameValueAccountTab('Data')
    render(
      <IntlProvider locale="en" messages={enMessages}>
        <DataTab />
      </IntlProvider>,
    )

    expect(await screen.findByText('No Data')).toBeInTheDocument()
  })
})
