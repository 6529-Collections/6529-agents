import test from 'node:test'
import assert from 'node:assert/strict'
import { TypedDataEncoder, zeroPadValue } from 'ethers'
import { checkedDraft } from '../src/onboard.js'

// Synthetic wallet and identity. The header has the types of a live gateway
// draft: large numbers are strings.
const address = '0x' + 'a1'.repeat(20)
const other = '0x' + 'b2'.repeat(20)
const principal = '0x' + 'c3'.repeat(32)
const cid = '0x01551220' + 'd4'.repeat(32)
const zero = '0x' + '00'.repeat(32)
const network =
  '0xf2da16732d8b1807cf341522824d9942be9c3d21def66ac1ee79610191c7dedf'
const fields = (s) =>
  s.split(',').map((item) => {
    const [type, name] = item.split(' ')
    return { type, name }
  })
const header = fields(
  'uint32 ruleVersion,bytes32 principal,uint8 keyType,bytes32 keyId,bytes32 authRef,uint32 nonceLane,uint64 nonce,uint64 notBefore,uint64 expiresAt,uint64 ethRefNumber,bytes32 ethRefHash,uint8 feeMode,bytes32 sponsorRef,uint128 maxFee,uint64 maxWork,uint128 tipPerRU',
)
const kinds = {
  IdentityCreate: [
    'IDENTITY_CREATE',
    'bytes16 legacyId,string handle,bytes profileDocCid',
    { legacyId: '0x' + '00'.repeat(16), handle: '', profileDocCid: '0x' },
    null,
    undefined,
  ],
  ProfileReplace: [
    'PROFILE_REPLACE',
    'uint32 expectedVersion,bytes docCid',
    { expectedVersion: 0, docCid: cid },
    principal,
    cid,
  ],
}

// Give the draft the ID that belongs to its content, as a gateway would that
// asks for something else in a consistent way.
function reseal(d) {
  const type = d.typedData.primaryType
  d.txId = TypedDataEncoder.hash(
    d.typedData.domain,
    {
      [type]: fields('TxHeader header,' + type + 'Body body'),
      TxHeader: header,
      [type + 'Body']: fields(kinds[type][1]),
    },
    d.typedData.message,
  )
  return d
}

const rules = [19, 20, 21]
const rule = 21
function draft(type) {
  const [opName, , body, who] = kinds[type]
  return reseal({
    opName,
    txId: null,
    typedData: {
      domain: { name: '6529 Network', version: '1', salt: network },
      primaryType: type,
      message: {
        header: {
          ruleVersion: rule,
          principal: who ?? zero,
          keyType: 1,
          keyId: zeroPadValue(address, 32),
          authRef: zero,
          nonceLane: 0,
          nonce: '0',
          notBefore: String(Date.now() - 60000),
          expiresAt: String(Date.now() + 3600000),
          ethRefNumber: '0',
          ethRefHash: zero,
          feeMode: 3,
          sponsorRef: zero,
          maxFee: '12672000000000000',
          maxWork: '325100',
          tipPerRU: '0',
        },
        body: { ...body },
      },
    },
    signatures: [{ role: 0, keyType: 1, signer: address }],
    feePayer: { kind: 'wallet', account: address },
  })
}

const set = (key, value) => (d) => (d.typedData.message.header[key] = value)
const changes = {
  'another rule version': set('ruleVersion', 20),
  'another identity': set('principal', '0x' + 'e5'.repeat(32)),
  'another key type': set('keyType', 2),
  'another signing wallet': set('keyId', zeroPadValue(other, 32)),
  'a delegated authorization': set('authRef', principal),
  'another fee mode': set('feeMode', 1),
  'a sponsor': set('sponsorRef', principal),
  'a tip': set('tipPerRU', '1'),
  'a fee above the cap': set('maxFee', '30000000000000001'),
  'an expired draft': set('expiresAt', String(Date.now() - 1)),
  'a draft that lives too long': set('expiresAt', String(Date.now() + 7200000)),
  'another network': (d) => (d.typedData.domain.salt = principal),
  'another operation name': (d) => (d.opName = 'HANDLE_CLAIM'),
  'another signer in the request': (d) => (d.signatures[0].signer = other),
  'a second signature': (d) =>
    d.signatures.push({ role: 1, keyType: 1, signer: other }),
  'another fee payer': (d) => (d.feePayer.account = other),
}

for (const [type, [, , , who, doc]] of Object.entries(kinds)) {
  test(type + ' signs only the draft that was asked for', () => {
    checkedDraft(draft(type), address, who, doc, rule)
    const refused = (what, d) =>
      assert.throws(
        () => checkedDraft(d, address, who, doc, rule),
        /Unexpected/,
        what,
      )
    for (const [what, change] of Object.entries(changes)) {
      const d = draft(type)
      change(d)
      refused(what, reseal(d))
    }
    const body = draft(type)
    const [first] = Object.keys(body.typedData.message.body)
    body.typedData.message.body[first] =
      type === 'IdentityCreate' ? '0x' + '01'.repeat(16) : 1
    refused('another body', reseal(body))
    refused('an ID of other content', { ...draft(type), txId: principal })
  })

  test(type + ' needs a supported rule that matches the draft', () => {
    const at = (version) => {
      const d = draft(type)
      set('ruleVersion', version)(d)
      return reseal(d)
    }
    for (const active of rules) {
      checkedDraft(at(active), address, who, doc, active)
      for (const version of rules.filter((v) => v !== active))
        assert.throws(
          () => checkedDraft(at(version), address, who, doc, active),
          /Unexpected/,
          `a Rule ${version} draft under Rule ${active}`,
        )
    }
    for (const version of [18, 22, '21', null, undefined])
      assert.throws(
        () => checkedDraft(at(21), address, who, doc, version),
        /Unsupported Network rules/,
        `Rule ${version}`,
      )
  })
}

// Rule 21 opens T- names at any level. Onboarding must never claim one.
test('IdentityCreate refuses a draft that adds a T- name', () => {
  const [, , , who, doc] = kinds.IdentityCreate
  const d = draft('IdentityCreate')
  d.typedData.message.body.handle = 't-riverboat'
  assert.throws(
    () => checkedDraft(reseal(d), address, who, doc, rule),
    /Unexpected/,
  )
})
