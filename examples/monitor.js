// A bounded polling pass. A scheduler can supply the last acknowledged serial.
import { network, coordination, count } from '../src/network.js'

const api = network()
let after = process.argv[2]
  ? count(process.argv[2], Number.MAX_SAFE_INTEGER)
  : undefined
for (let page = 0; page < 5; page++) {
  const result = await api.read({ wave: coordination, after, limit: 50 })
  for (const { id, serial, url, authorId } of result.drops) {
    console.log(JSON.stringify({ id, serial, url, authorId }))
  }
  console.error('Last serial in this page', result.next)
  if (!after || !result.fullPage) break
  after = result.next
}
