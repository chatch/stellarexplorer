import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'
import { useNavigate } from '@remix-run/react'

import Paging from '../Paging'
import enMessages from '../../../lib/languages/en.json'

const mockNavigate = jest.fn()

jest.mock('@remix-run/react', () => ({
  ...jest.requireActual('@remix-run/react'),
  useNavigate: jest.fn(),
}))

const renderPaging = (
  props: Partial<React.ComponentProps<typeof Paging>> = {},
) =>
  render(
    <IntlProvider locale="en" messages={enMessages}>
      <Paging
        baseUrl="/ledgers"
        records={[{ pagingToken: 'token-1' }, { pagingToken: 'token-2' }]}
        {...props}
      >
        <div>Table Content</div>
      </Paging>
    </IntlProvider>,
  )

describe('Paging', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useNavigate as jest.Mock).mockReturnValue(mockNavigate)
  })

  it('renders children directly without paging controls when usePaging is false', () => {
    renderPaging({ usePaging: false })

    expect(screen.getByText('Table Content')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Next Page/i }),
    ).not.toBeInTheDocument()
  })

  it('hides Previous Page button when currentCursor is not provided', () => {
    renderPaging()

    expect(
      screen.queryByRole('button', { name: /Previous Page/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Next Page/i }),
    ).toBeInTheDocument()
  })

  it('navigates to next and previous pages with expected cursor params', async () => {
    const user = userEvent.setup()
    renderPaging({ currentCursor: 'cursor-100' })

    await user.click(screen.getByRole('button', { name: /Next Page/i }))
    expect(mockNavigate).toHaveBeenCalledWith(
      '/ledgers?cursor=token-2&order=desc',
    )

    await user.click(screen.getByRole('button', { name: /Previous Page/i }))
    expect(mockNavigate).toHaveBeenCalledWith(
      '/ledgers?cursor=token-1&order=asc',
    )
  })

  it('does not throw or navigate when Next Page is clicked with empty records', async () => {
    const user = userEvent.setup()
    renderPaging({ records: [] })

    await user.click(screen.getByRole('button', { name: /Next Page/i }))
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('does not throw or navigate when Previous Page is clicked with empty records', async () => {
    const user = userEvent.setup()
    renderPaging({ records: [], currentCursor: 'cursor-100' })

    await user.click(screen.getByRole('button', { name: /Previous Page/i }))
    expect(mockNavigate).not.toHaveBeenCalled()
  })
})
