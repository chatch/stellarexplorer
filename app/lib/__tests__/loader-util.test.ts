import { getHorizonRecords, horizonRecordsLoader } from '../loader-util'
import HorizonServer, { requestToServer } from '../stellar/server'
import * as serverRequestUtils from '../stellar/server_request_utils'

jest.mock('../stellar/server', () => {
  const mockServerCtor = jest.fn().mockImplementation((serverAddress) => ({
    serverURL: new URL(serverAddress),
  }))
  return {
    __esModule: true,
    default: mockServerCtor,
    requestToServer: jest.fn(),
  }
})

jest.mock('../stellar/server_request_utils', () => ({
  ledgers: jest.fn(),
  operations: jest.fn(),
}))

describe('loader-util', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('getHorizonRecords fetches records in descending order without reversing', async () => {
    ;(serverRequestUtils.ledgers as jest.Mock).mockResolvedValue([
      { sequence: 10 },
      { sequence: 9 },
    ])

    const result = await getHorizonRecords(
      {
        serverAddress: 'https://horizon.stellar.org',
        networkType: 'public',
        requestURL: 'https://steexp.com/ledgers?cursor=10&order=desc',
      },
      'ledgers',
      5,
    )

    expect(HorizonServer).toHaveBeenCalledWith(
      'https://horizon.stellar.org',
      'public',
    )
    expect(serverRequestUtils.ledgers).toHaveBeenCalledWith(
      expect.any(Object),
      { cursor: '10', order: 'desc', limit: 5 },
    )
    expect(result).toEqual({
      records: [{ sequence: 10 }, { sequence: 9 }],
      cursor: '10',
      horizonURL: 'https://horizon.stellar.org/',
    })
  })

  it('getHorizonRecords reverses records when order is asc', async () => {
    ;(serverRequestUtils.ledgers as jest.Mock).mockResolvedValue([
      { sequence: 8 },
      { sequence: 9 },
    ])

    const result = await getHorizonRecords(
      {
        serverAddress: 'https://horizon-testnet.stellar.org',
        networkType: 'test',
        requestURL: 'https://testnet.steexp.com/ledgers?cursor=7&order=asc',
      },
      'ledgers',
      10,
    )

    expect(result.records).toEqual([{ sequence: 9 }, { sequence: 8 }])
    expect(result.cursor).toBe('7')
  })

  it('horizonRecordsLoader resolves JSON response from server records', async () => {
    const mockServer = {
      serverURL: new URL('https://horizon.stellar.org'),
    }
    ;(requestToServer as jest.Mock).mockResolvedValue(mockServer)
    ;(serverRequestUtils.operations as jest.Mock).mockResolvedValue([
      { id: '1' },
      { id: '2' },
    ])

    const loader = horizonRecordsLoader('operations', 20)
    const response = await loader({
      request: new Request('https://steexp.com/operations?order=asc'),
      params: {},
    })

    const body = await response.json()
    expect(body).toEqual({
      records: [{ id: '2' }, { id: '1' }],
      horizonURL: 'https://horizon.stellar.org/',
    })
  })

  it('propagates rejection when Horizon request fails', async () => {
    ;(serverRequestUtils.ledgers as jest.Mock).mockRejectedValue(
      new Error('Horizon 503'),
    )

    await expect(
      getHorizonRecords(
        {
          serverAddress: 'https://horizon.stellar.org',
          networkType: 'public',
          requestURL: 'https://steexp.com/ledgers',
        },
        'ledgers',
        5,
      ),
    ).rejects.toThrow('Horizon 503')
  })
})
