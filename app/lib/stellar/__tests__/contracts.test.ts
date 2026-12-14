import { StrKey, xdr } from '@stellar/stellar-sdk'

import type SorobanServer from '../server_soroban'
import {
  API_URL,
  getContractCode,
  getContractDecompiled,
  getContractInfo,
  getContractInterface,
  getContractWat,
  loadContract,
} from '../contracts'
import ContractIdInvalid from '../../error/ContractIdInvalid'

const validContractId = StrKey.encodeContract(Buffer.alloc(32, 7))
const sampleWasmHash = Buffer.alloc(32, 0xab)
const sampleWasmBytes = Buffer.from([0x00, 0x61, 0x73, 0x6d])

const createMockInstanceEntry = (withStorage = false) => ({
  lastModifiedLedgerSeq: 12345,
  val: {
    contractData: () => ({
      val: () => ({
        instance: () => ({
          executable: () => ({
            wasmHash: () => sampleWasmHash,
          }),
          storage: () =>
            withStorage
              ? [
                  new xdr.ScMapEntry({
                    key: xdr.ScVal.scvSymbol('admin'),
                    val: xdr.ScVal.scvU32(42),
                  }),
                ]
              : undefined,
        }),
      }),
    }),
  },
})

const createMockCodeEntry = () => ({
  lastModifiedLedgerSeq: 12300,
  val: {
    contractCode: () => ({
      code: () => sampleWasmBytes,
    }),
  },
})

describe('Soroban contracts API helpers', () => {
  beforeEach(() => {
    fetchMock.resetMocks()
    jest.restoreAllMocks()
  })

  it('getContractDecompiled posts wasm FormData with contract header and returns text', async () => {
    fetchMock.mockResponseOnce('fn hello() {}')

    const result = await getContractDecompiled(validContractId, '0061736d')

    expect(result).toBe('fn hello() {}')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_URL}/decompile`)
    expect(options?.method).toBe('POST')
    expect(options?.headers).toEqual({
      'X-Steexp-Contract-Id': validContractId,
    })
    expect(options?.body).toBeInstanceOf(FormData)
  })

  it('getContractWat posts wasm FormData to /wat endpoint', async () => {
    fetchMock.mockResponseOnce('(module)')

    const result = await getContractWat(validContractId, '0061736d')

    expect(result).toBe('(module)')
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_URL}/wat`)
  })

  it('getContractInterface posts wasm FormData and parses JSON response', async () => {
    fetchMock.mockResponseOnce(
      JSON.stringify({ rustInterface: 'pub trait Token {}' }),
    )

    const result = await getContractInterface(validContractId, '0061736d')

    expect(result).toEqual({ rustInterface: 'pub trait Token {}' })
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_URL}/interface`)
  })

  it('rejects when backend API request fails', async () => {
    fetchMock.mockRejectOnce(new Error('API unreachable'))

    await expect(
      getContractDecompiled(validContractId, '0061736d'),
    ).rejects.toThrow('API unreachable')
  })
})

describe('Soroban ledger contract loaders', () => {
  beforeEach(() => {
    jest.restoreAllMocks()
  })

  it('getContractInfo extracts wasmId, ledger, and storage entries', async () => {
    const server = {
      getLedgerEntries: jest.fn().mockResolvedValue({
        entries: [createMockInstanceEntry(true)],
      }),
    } as unknown as SorobanServer

    const info = await getContractInfo(server, validContractId)

    expect(info).toEqual({
      wasmId: sampleWasmHash,
      wasmIdLedger: 12345,
      storage: [
        {
          key: 'admin',
          keyType: 'scvSymbol',
          value: '42',
          valueType: 'scvU32',
        },
      ],
    })
  })

  it('getContractInfo returns null when no ledger entries exist and rethrows RPC errors', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const emptyServer = {
      getLedgerEntries: jest.fn().mockResolvedValue({ entries: [] }),
    } as unknown as SorobanServer

    expect(await getContractInfo(emptyServer, validContractId)).toBeNull()

    const failingServer = {
      getLedgerEntries: jest.fn().mockRejectedValue(new Error('RPC down')),
    } as unknown as SorobanServer

    await expect(
      getContractInfo(failingServer, validContractId),
    ).rejects.toThrow('RPC down')
    expect(errorSpy).toHaveBeenCalled()
  })

  it('getContractCode returns hex wasmCode or null when missing', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const server = {
      getLedgerEntries: jest.fn().mockResolvedValue({
        entries: [createMockCodeEntry()],
      }),
    } as unknown as SorobanServer

    expect(await getContractCode(server, sampleWasmHash)).toEqual({
      wasmCode: '0061736d',
      wasmCodeLedger: 12300,
    })

    const emptyServer = {
      getLedgerEntries: jest.fn().mockResolvedValue({ entries: [] }),
    } as unknown as SorobanServer

    expect(await getContractCode(emptyServer, sampleWasmHash)).toBeNull()
    expect(warnSpy).toHaveBeenCalled()
  })

  it('loadContract returns full ContractProps on success and throws ContractIdInvalid on invalid id', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const server = {
      getLedgerEntries: jest
        .fn()
        .mockResolvedValueOnce({ entries: [createMockInstanceEntry(false)] })
        .mockResolvedValueOnce({ entries: [createMockCodeEntry()] }),
    } as unknown as SorobanServer

    const contract = await loadContract(server, validContractId)
    expect(contract).toEqual({
      id: validContractId,
      wasmId: sampleWasmHash.toString('hex'),
      wasmIdLedger: '12345',
      wasmCode: '0061736d',
      wasmCodeLedger: '12300',
    })

    await expect(loadContract(server, 'INVALID_ID')).rejects.toThrow(
      ContractIdInvalid,
    )
    expect(errorSpy).toHaveBeenCalled()
  })
})
