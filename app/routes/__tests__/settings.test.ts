import { clientAction } from '../settings'
import { getSession, commitSession } from '~/sessions'

jest.mock('~/sessions', () => ({
  getSession: jest.fn(),
  commitSession: jest.fn(),
}))

describe('settings route clientAction', () => {
  const mockSession = {
    set: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(getSession as jest.Mock).mockResolvedValue(mockSession)
    ;(commitSession as jest.Mock).mockResolvedValue('session=mock')
  })

  it('saves custom Horizon and Soroban RPC addresses and redirects to root', async () => {
    const formData = new FormData()
    formData.append('horizonAddress', 'https://horizon.custom.org')
    formData.append('sorobanRPCAddress', 'https://soroban.custom.org')

    const request = {
      url: 'https://steexp.com/settings',
      headers: new Headers(),
      formData: async () => formData,
    } as unknown as Request

    const response = await clientAction({ request, params: {} })

    expect(mockSession.set).toHaveBeenCalledWith(
      'horizonAddress',
      'https://horizon.custom.org',
    )
    expect(mockSession.set).toHaveBeenCalledWith(
      'sorobanRPCAddress',
      'https://soroban.custom.org',
    )
    expect(response.headers.get('Location')).toBe('/')
    expect(response.headers.get('Set-Cookie')).toBe('session=mock')
  })

  it('redirects to redirect_to target when unset=true is provided', async () => {
    const formData = new FormData()
    formData.append('redirect_to', '/ledgers')

    const request = {
      url: 'https://steexp.com/settings?unset=true',
      headers: new Headers(),
      formData: async () => formData,
    } as unknown as Request

    const response = await clientAction({ request, params: {} })

    expect(mockSession.set).toHaveBeenCalledWith('horizonAddress', '')
    expect(mockSession.set).toHaveBeenCalledWith('sorobanRPCAddress', '')
    expect(response.headers.get('Location')).toBe('/ledgers')
  })

  it('falls back to root when unset=true and redirect_to is empty', async () => {
    const formData = new FormData()
    formData.append('unset', 'true')
    formData.append('redirect_to', '')

    const request = {
      url: 'https://steexp.com/settings',
      headers: new Headers(),
      formData: async () => formData,
    } as unknown as Request

    const response = await clientAction({ request, params: {} })

    expect(response.headers.get('Location')).toBe('/')
  })
})
