import { render, screen } from '@testing-library/react'
import { isRouteErrorResponse, useRouteError } from '@remix-run/react'

import { ErrorBoundary } from '../error-boundary'

jest.mock('@remix-run/react', () => ({
  ...jest.requireActual('@remix-run/react'),
  useRouteError: jest.fn(),
  isRouteErrorResponse: jest.fn(),
}))

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders route error response statusText', () => {
    ;(useRouteError as jest.Mock).mockReturnValue({
      status: 404,
      statusText: 'Account not found',
    })
    ;(isRouteErrorResponse as unknown as jest.Mock).mockReturnValue(true)

    render(<ErrorBoundary />)

    expect(screen.getByRole('heading', { name: 'Error' })).toBeInTheDocument()
    expect(screen.getByText('Account not found')).toBeInTheDocument()
  })

  it('renders Error instance message', () => {
    ;(useRouteError as jest.Mock).mockReturnValue(new Error('Horizon timeout'))
    ;(isRouteErrorResponse as unknown as jest.Mock).mockReturnValue(false)

    render(<ErrorBoundary />)

    expect(screen.getByRole('heading', { name: 'Error' })).toBeInTheDocument()
    expect(screen.getByText('Horizon timeout')).toBeInTheDocument()
  })

  it('renders Unknown Error for non-Error thrown values', () => {
    ;(useRouteError as jest.Mock).mockReturnValue('unexpected string')
    ;(isRouteErrorResponse as unknown as jest.Mock).mockReturnValue(false)

    render(<ErrorBoundary />)

    expect(
      screen.getByRole('heading', { name: 'Unknown Error' }),
    ).toBeInTheDocument()
  })
})
