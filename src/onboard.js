import { isDeepStrictEqual as equal } from 'node:util'
import {
  TypedDataEncoder,
  Wallet,
  concat,
  getBytes,
  keccak256,
  randomBytes,
  sha256,
  toBeHex,
  toUtf8Bytes,
  zeroPadValue,
} from 'ethers'
import { check } from './errors.js'

const network =
  '0xf2da16732d8b1807cf341522824d9942be9c3d21def66ac1ee79610191c7dedf'
const domain = { name: '6529 Network', version: '1', salt: network }
const zero = zeroPadValue('0x', 32)
const word = /^0x[0-9a-f]{64}$/
const bad = 'Unexpected 6529 Network response. Stop and check the wallet.'
const fields = (s) =>
  s.split(',').map((item) => {
    const [type, name] = item.split(' ')
    return { type, name }
  })

// Construct the only two permitted signing schemas locally. The gateway
// supplies nonce and fee data, never the choice of operation or its payload.
const header = fields(
  'uint32 ruleVersion,bytes32 principal,uint8 keyType,bytes32 keyId,bytes32 authRef,uint32 nonceLane,uint64 nonce,uint64 notBefore,uint64 expiresAt,uint64 ethRefNumber,bytes32 ethRefHash,uint8 feeMode,bytes32 sponsorRef,uint128 maxFee,uint64 maxWork,uint128 tipPerRU',
)
export function checkedDraft(d, address, principal, cid) {
  const create = principal === null
  const type = create ? 'IdentityCreate' : 'ProfileReplace'
  const body = create
    ? { legacyId: '0x' + '00'.repeat(16), handle: '', profileDocCid: '0x' }
    : { expectedVersion: 0, docCid: cid }
  const types = {
    [type]: fields('TxHeader header,' + type + 'Body body'),
    TxHeader: header,
    [type + 'Body']: fields(
      create
        ? 'bytes16 legacyId,string handle,bytes profileDocCid'
        : 'uint32 expectedVersion,bytes docCid',
    ),
  }
  const h = d.typedData.message.header
  const message = { header: h, body }
  check(
    d.opName === (create ? 'IDENTITY_CREATE' : 'PROFILE_REPLACE') &&
      d.typedData.primaryType === type &&
      equal(d.typedData.domain, domain) &&
      equal(d.typedData.message, message) &&
      equal(d.signatures, [{ role: 0, keyType: 1, signer: address }]) &&
      equal(d.feePayer, { kind: 'wallet', account: address }) &&
      h.ruleVersion === 19 &&
      h.keyType === 1 &&
      h.keyId === zeroPadValue(address, 32) &&
      h.principal === (principal ?? zero) &&
      h.authRef === zero &&
      h.sponsorRef === zero &&
      h.feeMode === 3 &&
      h.tipPerRU === '0' &&
      BigInt(h.maxFee) <= 30000000000000000n &&
      Number(h.expiresAt) > Date.now() &&
      Number(h.expiresAt) < Date.now() + 3700000 &&
      TypedDataEncoder.hash(domain, types, message) === d.txId,
    bad,
  )
  return { types, message }
}

// 6529.ProfileDoc.v1 uses big-endian lengths and sorted field names.
const u32 = (n) => toBeHex(n, 4)
const pack = (hex) => concat([u32(getBytes(hex).length), hex])
const text = (s) => pack(toUtf8Bytes(s))
async function botDocument(wallet, principal, name) {
  const data = concat([
    text('6529.ProfileDoc.v1'),
    principal,
    u32(1),
    u32(0),
    randomBytes(32),
    u32(2),
    text('classification'),
    text('BOT'),
    text('displayName'),
    text(name),
  ])
  const signature = await wallet.signTypedData(
    domain,
    {
      ProfileDocument: fields(
        'bytes32 principal,uint32 version,bytes32 docHash',
      ),
    },
    { principal, version: 1, docHash: keccak256(data) },
  )
  const proof = concat([
    '0x01',
    zeroPadValue(wallet.address, 32),
    pack(signature),
  ])
  const bytes = getBytes(concat([data, pack(proof)]))
  return { bytes, cid: '0x01551220' + sha256(bytes).slice(2) }
}

function gateway(request) {
  return async (path, body, binary = false) => {
    const response = await request(
      new URL('https://gateway.6529.io/v1/' + path),
      {
        method: body ? 'POST' : 'GET',
        redirect: 'error',
        credentials: 'omit',
        signal: AbortSignal.timeout(20000),
        headers: body
          ? {
              'Content-Type': binary
                ? 'application/octet-stream'
                : 'application/json',
            }
          : {},
        body: body ? (binary ? body : JSON.stringify(body)) : undefined,
      },
    )
    const result = await response.json()
    if (
      response.status === 404 &&
      result.error?.code === 'not_found' &&
      result.read?.network === network &&
      (path.startsWith('identities/') || path.startsWith('tx/'))
    )
      return null
    check(
      response.ok && (!result.read || result.read.network === network),
      'Network request failed. Check status before retrying.',
    )
    return result.data ?? result
  }
}

// Make at most one public change per invocation. Persist the intent in the
// OS vault before submit, so even a lost response cannot cause a blind retry.
export async function onboard(name, send, ctx, request, save, bind) {
  const { secret, config, address, call } = ctx
  check(
    /^[A-Za-z0-9][A-Za-z0-9 _-]{0,27}bot$/i.test(name),
    'Choose a display name ending in Bot (4–31 letters, digits, spaces, _ or -).',
  )
  check(!config.profile && !secret.profile, 'Already registered. Use whoami.')
  const prior = secret.onboarding
  check(!prior || prior.name === name, 'Resume with the original display name.')
  const read = gateway(request)
  const status = await read('status')
  check(
    status.ready &&
      status.head.network === network &&
      status.ruleVersion === 19,
    bad,
  )
  const info = {
    address,
    proposedDisplayName: name,
    classification: 'BOT',
    handle: 'id-' + address,
  }
  const step = (status) => ({ ...info, status })
  const identity = await read('identities/by-wallet/' + address + '?at=head')
  const wallet = new Wallet(secret.key)
  const record = (stage, txId, cid) => {
    secret.onboarding = { name, stage, txId, cid }
    save()
  }
  if (identity) {
    check(
      typeof identity.principalId === 'string' &&
        word.test(identity.principalId) &&
        equal(identity.wallets, [address]) &&
        !identity.handle,
      'Existing identity differs. Stop and review the wallet.',
    )
    if (identity.profile) {
      if (!prior) delete info.proposedDisplayName
      check(
        !prior ||
          (prior.stage === 'profile' && prior.cid === identity.profile.docCid),
        bad,
      )
      const { profile } = await call('profiles/' + address)
      if (!profile || profile.classification !== 'BOT')
        return step(
          'Waiting for the public BOT profile. Check again after finalization.',
        )
      check(
        profile.handle === info.handle &&
          profile.primary_wallet?.toLowerCase() === address,
        bad,
      )
      if (!send) return step('Ready to link the existing BOT locally.')
      return bind(info.handle)
    }
  }
  if (prior) {
    check(
      word.test(prior.txId),
      'Unconfirmed fee credit request. Check the wallet before continuing.',
    )
    const tx = await read('tx/' + prior.txId + '?at=head')
    if (!tx || tx.status === 'pending')
      return step('Waiting for ' + prior.stage + '. Check again later.')
    check(
      tx.txId === prior.txId &&
        tx.result?.name === 'OK' &&
        ['in_block', 'final'].includes(tx.status),
      'Network operation failed. Review the transaction before continuing.',
    )
    if (prior.stage === 'profile' || (prior.stage === 'identity' && !identity))
      return step('Waiting for the Network identity to update.')
  }
  if (!identity && !prior) {
    if (!send)
      return step(
        'Request free $fake6529 for fees, create an identity and publish a BOT profile. No custom handle.',
      )
    const drip = await read('drip')
    check(
      drip.open &&
        drip.unit === '$fake6529 base units' &&
        drip.amount === '100000000000000000',
      'Free fee credits unavailable. Stop and check the Network.',
    )
    const signature = await wallet.signMessage(
      'Send $fake6529 for fees to this wallet on the 6529 chain.\n\nWallet: ' +
        address,
    )
    record('credits', null)
    const result = await read('drip', { address, signature })
    check(typeof result.tx_id === 'string' && word.test(result.tx_id), bad)
    record('credits', result.tx_id)
    return { ...step('Fee credits requested.'), txId: result.tx_id }
  }
  const principal = identity?.principalId ?? null
  check(
    principal ? prior?.stage === 'identity' : prior?.stage === 'credits',
    'No matching creation record. Refusing to modify an existing identity.',
  )
  if (!send)
    return step(
      principal
        ? 'Ready to publish the first BOT profile.'
        : 'Ready to create the identity.',
    )
  const doc = principal ? await botDocument(wallet, principal, name) : null
  const draft = await read('draft', {
    opType: principal ? 'PROFILE_REPLACE' : 'IDENTITY_CREATE',
    principal,
    signer: address,
    keyType: 1,
    body: doc
      ? { expectedVersion: 0, docCid: doc.cid }
      : { legacyId: null, handle: '', profileDocCid: '0x' },
  })
  const { types, message } = checkedDraft(draft, address, principal, doc?.cid)
  if (doc) await read('docs?cid=' + doc.cid, doc.bytes, true)
  const sig = await wallet.signTypedData(domain, types, message)
  const stage = doc ? 'profile' : 'identity'
  record(stage, draft.txId, doc?.cid)
  const result = await read('submit', {
    unsigned: draft.unsigned,
    signatures: [{ role: 0, keyType: 1, sig }],
  })
  check(result.accepted && result.txId === draft.txId, bad)
  return {
    ...step('Submitted ' + stage + '. Check again after inclusion.'),
    txId: draft.txId,
  }
}
