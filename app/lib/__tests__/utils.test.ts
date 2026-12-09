import {
  assetKeyToIssuer,
  base64Decode,
  base64DecodeToHex,
  formatAmount,
  hexStringToBytes,
  isDefInt,
  isValidUrl,
  safeNewURL,
  setTitle,
  shortAddress,
  shortHash,
  storageInit,
} from '../utils'
import AccountTypeUnrecognizedException from '../error/AccountTypeUnrecognizedException'
import ContractIdInvalid from '../error/ContractIdInvalid'

it('assetKeyToIssuer extracts correctly', () => {
  expect(
    assetKeyToIssuer(
      'NGN-GCLRUZDCWBHS7VIFCT43BARPP63BHR32HMEVKXYQODA5BU6SIGFK4HL2',
    ),
  ).toBe('GCLRUZDCWBHS7VIFCT43BARPP63BHR32HMEVKXYQODA5BU6SIGFK4HL2')
  expect(
    assetKeyToIssuer(
      'MOBI-GA6HCMBLTZS5VYYBCATRBRZ3BZJMAFUDKYYF6AH6MVCMGWMRDNSWJPIH',
    ),
  ).toBe('GA6HCMBLTZS5VYYBCATRBRZ3BZJMAFUDKYYF6AH6MVCMGWMRDNSWJPIH')
})

it('isDefInt checks for defined int correctly', () => {
  // Use a number within safe integer range
  expect(isDefInt({ x: 1234567890123456 }, 'x')).toBe(true)
})

it('shortAddress shortens address', () => {
  expect(
    shortAddress('GDZ464OWNGEL4X2DE6JPLEARO2WJ4AGCBN3XM7E4ZSLPHRBV6AZB6CER'),
  ).toBe('GDZ4')
  expect(
    shortAddress(
      'MDZ464OWNGEL4X2DE6JPLEARO2WJ4AGCBN3XM7E4ZSLPHRBV6AZB6AAAAAAAAAAAAGW4M',
    ),
  ).toBe('MDZ4')
})

it('shortHash shortens hash', () => {
  expect(
    shortHash(
      'ddeff3d3b8455f8173ef4d63e6650625734207fd351d2b9eeeaf0e38ffe1064b',
    ),
  ).toBe('ddeff3d...')
})

it('base64Decode decodes', () => {
  expect(base64Decode('aW5kb25lc2lhbg==')).toBe('indonesian')
  expect(base64Decode('6ams6ams6JmO6JmO')).toBe('马马虎虎')
})

it('formatAmount strips trailling 0s after decimal only', () => {
  const expectUnchanged = (amount: string) =>
    expect(formatAmount(amount)).toBe(amount)

  expectUnchanged('0')
  expectUnchanged('1')
  expectUnchanged('100')
  expectUnchanged('0.1')
  expectUnchanged('0.0000001')
  expectUnchanged('100.1')
  expectUnchanged('1234567.1234567')
  expectUnchanged('12345678901234567890.1234567')

  const expectFmt = (amount: string, newAmount: string) =>
    expect(formatAmount(amount)).toBe(newAmount)

  expectFmt('1.00000', '1')
  expectFmt('1.10', '1.1')
  expectFmt('1.002000', '1.002')
  expectFmt('100.0', '100')
})

it('base64DecodeToHex converts base64 bytes to lowercase hex', () => {
  expect(base64DecodeToHex('AQID')).toBe('010203')
  expect(base64DecodeToHex('AP8=')).toBe('00ff')
})

it('hexStringToBytes converts hex string into ArrayBuffer bytes', () => {
  const buffer = hexStringToBytes('0061736d')
  expect(Array.from(new Uint8Array(buffer))).toEqual([0x00, 0x61, 0x73, 0x6d])
})

it('isValidUrl validates well-formed and malformed URLs', () => {
  expect(isValidUrl('https://horizon.stellar.org')).toBe(true)
  expect(isValidUrl('http://localhost:8000/soroban/rpc')).toBe(true)
  expect(isValidUrl('')).toBe(false)
  expect(isValidUrl('not a url')).toBe(false)
})

it('safeNewURL returns parsed URL or fallback when invalid', () => {
  expect(safeNewURL('https://steexp.com/ledgers?cursor=5').pathname).toBe(
    '/ledgers',
  )
  expect(safeNewURL('invalid-url').origin).toBe('http://localhost')
  expect(safeNewURL('invalid-url', 'https://fallback.example.com').origin).toBe(
    'https://fallback.example.com',
  )
})

it('setTitle formats document.title with Stellar Explorer prefix', () => {
  setTitle('Ledgers')
  expect(document.title).toBe('Stellar Explorer | Ledgers')
})

it('storageInit returns localStorage when available', () => {
  expect(storageInit()).toBe(window.localStorage)
})

it('isDefInt and shortAddress handle edge cases safely', () => {
  expect(isDefInt({}, 'x')).toBe(false)
  expect(isDefInt({ x: '12.5' }, 'x')).toBe(false)
  expect(isDefInt(null as unknown as Record<string, unknown>, 'x')).toBe(false)
  expect(shortAddress('')).toBe('')
  expect(shortAddress('GABCDEFG', 6)).toBe('GABCDE')
})

it('custom error classes format descriptive messages', () => {
  const invalidContract = new ContractIdInvalid('C123')
  expect(invalidContract).toBeInstanceOf(Error)
  expect(invalidContract.contractId).toBe('C123')
  expect(invalidContract.message).toContain('C123')

  const badAccount = new AccountTypeUnrecognizedException('BAD_ACC')
  expect(badAccount).toBeInstanceOf(Error)
  expect(badAccount.account).toBe('BAD_ACC')
  expect(badAccount.message).toContain('BAD_ACC')
})
