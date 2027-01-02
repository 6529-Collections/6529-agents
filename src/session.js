import { Wallet } from 'ethers'

import { AgentError, check } from './errors.js'
export function service(request) {
  return async (path, { body, token, query } = {}) => {
    const url = new URL('https://api.6529.io/api/' + path)
    if (query) url.search = new URLSearchParams(query)
    const headers = { Accept: 'application/json', 'User-Agent': '6529-agents' }
    if (token) headers.Authorization = 'Bearer ' + token
    if (body) headers['Content-Type'] = 'application/json'
    const response = await request(url, {
      method: body ? 'POST' : 'GET',
      headers,
      redirect: 'error',
      credentials: 'omit',
      signal: AbortSignal.timeout(20000),
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok)
      throw Object.assign(
        new AgentError(
          '6529 API returned HTTP ' +
            response.status +
            '. Check the account and permissions before trying again.',
        ),
        { status: response.status },
      )
    return response.json()
  }
}

export function validateLogin(message, address, now) {
  const lines = typeof message === 'string' ? message.split('\n') : []
  const issued = Date.parse(lines[7]?.slice('Issued At: '.length))
  const expiry = Date.parse(lines[8]?.slice('Expiration Time: '.length))
  const invalid = 'Unexpected or expired 6529 login challenge. Nothing signed.'
  check(
    Number.isFinite(issued) &&
      Number.isFinite(expiry) &&
      issued <= now + 30000 &&
      expiry > now &&
      expiry - issued === 300000 &&
      /^Nonce: [0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(lines[9]),
    invalid,
  )
  const expected = [
    '6529 Authentication',
    'Version: 2',
    'Audience: api.6529.io',
    'Domain: native',
    'Session Type: native',
    'Wallet: ' + address,
    'Chain ID: 1',
    'Issued At: ' + new Date(issued).toISOString(),
    'Expiration Time: ' + new Date(expiry).toISOString(),
    lines[9],
    'Action: login',
    'Purpose: Sign this message to authenticate with 6529. 6529.io never asks for this message in a web browser, only the 6529 Mobile app and API clients do.',
  ]
  check(expected.join('\n') === message, invalid)
}

// A new access token lives only for this operation. The API verifies the
// token on every write. We also compare its subject and acting profile.
export async function login(call, secret) {
  const wallet = new Wallet(secret.key)
  const address = wallet.address.toLowerCase()
  const challenge = await call('auth/session-nonce', {
    query: { signer_address: address, client_type: 'native' },
  })
  validateLogin(challenge.signable_message, address, Date.now())
  check(
    typeof challenge.server_signature === 'string' &&
      challenge.server_signature.length,
    'No server signature.',
  )
  const { token } = await call('auth/login', {
    query: { signer_address: address },
    body: {
      client_address: address,
      client_signature: await wallet.signMessage(challenge.signable_message),
      server_signature: challenge.server_signature,
      is_safe_wallet: false,
    },
  })
  const claims = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64url').toString('utf8'),
  )
  check(
    claims.sub === address &&
      Number.isFinite(claims.exp) &&
      claims.exp * 1000 > Date.now(),
    'Wrong or expired wallet session.',
  )
  return { wallet, address, token, role: claims.role ?? null }
}
