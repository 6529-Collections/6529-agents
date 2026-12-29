// Only errors deliberately constructed here or by the agent flow can cross
// the logging boundary. In particular, never print a signer or HTTP error.
export class AgentError extends Error {}
export function check(condition, message) {
  if (!condition) throw new AgentError(message)
}
