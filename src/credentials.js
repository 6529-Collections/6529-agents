import { randomUUID } from 'node:crypto'
import { Entry } from '@napi-rs/keyring'

// Use a persistent collection. Linux's kernel keyring can disappear on logout.
export function credential(ref) {
  try {
    const entry = new Entry('6529-agents', ref, {
      linux: { store: 'secret-service' },
    })
    return {
      get: () => entry.getPassword(),
      put: (value) => entry.setPassword(value),
      remove: () => entry.deleteCredential(),
    }
  } catch {
    throw new Error('Credential store unavailable. See docs/setup.md.')
  }
}

export function probe(store = credential) {
  const entry = store('probe-' + randomUUID())
  const marker = randomUUID()
  if (entry.get() !== null) throw new Error('Unexpected credential collision.')
  entry.put(marker)
  try {
    if (entry.get() !== marker) throw new Error('Credential read failed.')
  } finally {
    entry.remove()
  }
  if (entry.get() !== null) throw new Error('Credential cleanup failed.')
  return {
    credentials: 'Temporary entry written, read and removed',
    platform: process.platform,
  }
}
