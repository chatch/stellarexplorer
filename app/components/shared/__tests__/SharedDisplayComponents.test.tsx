import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import FormattedAmount from '../FormattedAmount'
import OperationType from '../OperationType'
import TitleWithLink from '../TitleWithLink'
import TransactionHash from '../TransactionHash'

describe('FormattedAmount', () => {
  it('renders amount with trailing decimal zeros stripped', () => {
    render(<FormattedAmount amount="125.4500000" />)
    expect(screen.getByText('125.45')).toBeInTheDocument()
  })

  it('preserves integers and small decimal amounts', () => {
    const { rerender } = render(<FormattedAmount amount="100.0000" />)
    expect(screen.getByText('100')).toBeInTheDocument()

    rerender(<FormattedAmount amount="0.0000001" />)
    expect(screen.getByText('0.0000001')).toBeInTheDocument()
  })
})

describe('OperationType', () => {
  it('renders truncated label when compact is true', () => {
    render(<OperationType type="create_account" compact={true} />)

    const link = screen.getByRole('link', { name: 'create_...' })
    expect(link).toBeInTheDocument()
    expect(link.parentElement).toHaveAttribute('title', 'create_account')
    expect(link.parentElement).not.toHaveClass('monospace')
  })

  it('renders full operation type in monospace when compact is false', () => {
    render(<OperationType type="create_account" compact={false} />)

    const link = screen.getByRole('link', { name: 'create_account' })
    expect(link).toBeInTheDocument()
    expect(link.parentElement).toHaveClass('monospace')
  })
})

describe('TransactionHash', () => {
  const sampleHash =
    '5a2114b123f7128c37f84004f5cf54b11c1ba38daeebc7295a2a1cd67ddd0482'

  it('renders truncated link to transaction route when compact is true', () => {
    render(
      <MemoryRouter>
        <TransactionHash hash={sampleHash} compact={true} />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: '5a2114b...' })
    expect(link).toHaveAttribute('href', `/tx/${sampleHash}`)
  })

  it('renders full hash in monospace when compact is false', () => {
    render(
      <MemoryRouter>
        <TransactionHash hash={sampleHash} compact={false} />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: sampleHash })
    expect(link).toHaveAttribute('href', `/tx/${sampleHash}`)
    expect(link.parentElement).toHaveClass('monospace')
  })
})

describe('TitleWithLink', () => {
  it('renders title text and right-aligned navigation link', () => {
    render(
      <MemoryRouter>
        <TitleWithLink
          title="Latest Ledgers"
          rightLinkLabel="View All"
          rightLinkAddr="/ledgers"
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('Latest Ledgers')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'View All' })
    expect(link).toHaveAttribute('href', '/ledgers')
  })
})
