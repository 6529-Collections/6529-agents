import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
} from 'node:crypto'
import {
  getBytes,
  hexlify,
  id,
  keccak256,
  TypedDataEncoder,
  ZeroHash,
} from 'ethers'

// Public wire formats from 6529seize-backend, device-signing/app-device-grant.ts
// and device-signing/device-event.ts. Only the post scope is supported.
const salt = id('6529 Network pre-genesis interim 1')
export const grantDomain = { name: '6529 Device Grant', version: '2', salt }
export const eventDomain = { name: '6529 Network P2P', version: '1', salt }

const schema = (fields) =>
  Object.entries(fields).map(([name, type]) => ({ name, type }))
export const grantTypes = {
  DeviceGrant: schema({
    statement: 'string',
    wallet: 'address',
    deviceKey: 'bytes32',
    scopes: 'string',
    mlsDeviceKey: 'bytes32',
    ciphersuites: 'uint16[]',
    issuedAt: 'uint64',
    expiresAt: 'uint64',
    origin: 'string',
  }),
}
export const eventTypes = {
  InterimEvent: schema({
    kind: 'uint16',
    kindVersion: 'uint16',
    wave: 'string',
    author: 'address',
    keyType: 'uint8',
    deviceKey: 'bytes32',
    authRef: 'bytes32',
    seq: 'uint64',
    anchor: 'uint64',
    claimedTime: 'uint64',
    refs: 'string[]',
    bodyHash: 'bytes32',
    bodySize: 'uint32',
  }),
}

export function newDevice() {
  const { privateKey } = generateKeyPairSync('ed25519')
  return {
    key: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
    issued: Math.floor(Date.now() / 1000),
    sequence: 0,
    grant: null,
  }
}

function signingKey(device) {
  const key = createPrivateKey({
    key: Buffer.from(device.key, 'base64'),
    type: 'pkcs8',
    format: 'der',
  })
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Invalid device')
  return key
}

export function buildGrant(wallet, device) {
  const publicKey = createPublicKey(signingKey(device)).export({
    type: 'spki',
    format: 'der',
  })
  const deviceKey = hexlify(publicKey.subarray(-32))
  const issuedAt = device.issued
  const expiresAt = Math.floor(issuedAt / 60) * 60 + 180 * 86400
  const date = new Date(expiresAt * 1000)
  const month = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ][date.getUTCMonth()]
  const until = [date.getUTCDate(), month, date.getUTCFullYear()].join(' ')
  const statement =
    'Turn on signed messages on this device until ' +
    until +
    '. This device will sign your posts so anyone can verify they came from your wallet. ' +
    "It can't move funds, change your handle, add devices or act as an admin. " +
    'No transaction, no gas, no token approvals. (Device key ' +
    deviceKey.slice(2, 10) +
    '...' +
    deviceKey.slice(-8) +
    ')'
  const origin = '6529.io'
  const terms = {
    statement,
    wallet,
    deviceKey,
    scopes: 'post',
    mlsDeviceKey: ZeroHash,
    ciphersuites: [],
    issuedAt,
    expiresAt,
    origin,
  }
  const grant = {
    version: 2,
    wallet,
    device_key: deviceKey,
    scopes: ['post'],
    mls_device_key: null,
    ciphersuite: null,
    ciphersuites: [],
    issued_at: issuedAt,
    expires_at: expiresAt,
    origin,
  }
  return {
    terms,
    grant,
    grantId: TypedDataEncoder.hash(grantDomain, grantTypes, terms),
  }
}

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (!value || typeof value !== 'object') return JSON.stringify(value)
  return (
    '{' +
    Object.keys(value)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + canonical(value[k]))
      .join(',') +
    '}'
  )
}

export function signChat(body, device, terms, claimedTime) {
  const bytes = Buffer.from(canonical(body))
  const fields = {
    kind: 1,
    kindVersion: 1,
    wave: body.wave_id,
    author: terms.wallet,
    keyType: 2,
    deviceKey: terms.deviceKey,
    authRef: device.grant,
    seq: device.sequence,
    anchor: 0,
    claimedTime,
    refs: body.reply_to ? [body.reply_to.drop_id] : [],
    bodyHash: keccak256(bytes),
    bodySize: bytes.length,
  }
  const digest = TypedDataEncoder.hash(eventDomain, eventTypes, fields)
  const signature = hexlify(sign(null, getBytes(digest), signingKey(device)))
  return {
    ...body,
    device_signature: {
      grant_id: device.grant,
      seq: device.sequence,
      claimed_time: claimedTime,
      signature,
    },
  }
}
