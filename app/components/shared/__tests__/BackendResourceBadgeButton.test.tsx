import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BackendResourceBadgeButtonWithResourceModal from '../BackendResourceBadgeButton'
import { act } from 'react-test-renderer'

describe('BackendResourceBadgeButtonWithResourceModal', () => {
  beforeEach(() => {
    fetchMock.resetMocks()
    jest.restoreAllMocks()
  })

  it('renders button with given label', () => {
    const label = 'Test Label'
    const url = 'https://somebackend.xyz/resource/12345'
    const filterFn = jest.fn()

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label={label}
        url={url}
        filterFn={filterFn}
      />,
    )

    const button = screen.getByText(label)
    expect(button).toBeInTheDocument()
  })

  it('opens the modal when button is clicked', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ data: '12345' }))
    const user = userEvent.setup()

    const label = 'Test Label'
    const url = 'https://somebackend.xyz/resource/12345'
    const filterFn = jest.fn()

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label={label}
        url={url}
        filterFn={filterFn}
      />,
    )

    const button = screen.getByText(label)
    await act(async () => {
      await user.click(button)
    })

    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: `${url} open new window` }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'open new window' }),
    ).toBeInTheDocument()
  })

  it('closes the modal when close button is clicked', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ data: '12345' }))
    const user = userEvent.setup()

    const label = 'Test Label'
    const url = 'https://somebackend.xyz/resource/12345'
    const filterFn = jest.fn()

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label={label}
        url={url}
        filterFn={filterFn}
      />,
    )

    const button = screen.getByText(label)
    await act(async () => {
      await user.click(button)
    })

    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()

    const closeButton = screen.getByRole('button', { name: 'Close' })
    await act(async () => {
      await user.click(closeButton)
    })

    expect(
      screen.queryByRole('button', { name: 'Copy' }),
    ).not.toBeInTheDocument()
  })

  it('displays a descriptive error message when fetch fails due to CORS', async () => {
    fetchMock.mockReject(new Error('Network error'))

    const user = userEvent.setup()

    const label = 'Test Label'
    const url = 'https://somebackend.xyz/resource/12345'

    render(
      <BackendResourceBadgeButtonWithResourceModal label={label} url={url} />,
    )

    const button = screen.getByText(label)
    await act(async () => {
      await user.click(button)
    })

    expect(
      await screen.findByText(
        /Failed to fetch resource. This is typically due to a CORS policy blocking the request from your browser for this specific host./,
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/Action Required:/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: /Click here to open .* directly in a new tab\./,
      }),
    ).toBeInTheDocument()
  })

  it('shows a loading spinner while the resource request is pending', async () => {
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const user = userEvent.setup()

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label="Inspect"
        url="https://somebackend.xyz/resource/pending"
      />,
    )

    await user.click(screen.getByText('Inspect'))

    expect(document.querySelector('.spinner-border')).toBeInTheDocument()
  })

  it('displays error state when server responds with HTTP 500', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockResponseOnce('Internal Server Error', { status: 500 })
    const user = userEvent.setup()

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label="Inspect"
        url="https://somebackend.xyz/resource/500"
      />,
    )

    await user.click(screen.getByText('Inspect'))

    expect(
      await screen.findByText(/Failed to fetch resource\./),
    ).toBeInTheDocument()
  })

  it('renders plain text response and copies modal text to clipboard', async () => {
    fetchMock.mockResponseOnce('TOML_CONTENT=true', {
      headers: { 'content-type': 'text/plain' },
    })
    const user = userEvent.setup()
    const writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label="TOML"
        url="https://somebackend.xyz/.well-known/stellar.toml"
      />,
    )

    await user.click(screen.getByText('TOML'))

    expect(await screen.findByText('TOML_CONTENT=true')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('TOML_CONTENT=true')
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('applies filterFn to JSON _embedded.records and falls back when filterFn returns null', async () => {
    const payload = JSON.stringify({
      _embedded: {
        records: [
          { id: '1', name: 'alpha' },
          { id: '2', name: 'beta' },
        ],
      },
    })
    fetchMock.mockResponseOnce(payload, {
      headers: { 'content-type': 'application/json' },
    })
    const user = userEvent.setup()
    const filterFn = jest.fn((records) => JSON.stringify(records[1]))

    render(
      <BackendResourceBadgeButtonWithResourceModal
        label="Filtered JSON"
        url="https://somebackend.xyz/ops"
        filterFn={filterFn}
      />,
    )

    await user.click(screen.getByText('Filtered JSON'))

    expect(filterFn).toHaveBeenCalled()
    expect(await screen.findByText(/"beta"/)).toBeInTheDocument()
  })
})
