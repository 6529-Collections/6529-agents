import { check } from './errors.js'

const controls =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/u
const sensitive = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/i,
  /\b(?:0x)?[a-f0-9]{64}\b/i,
  /\b(?:gh[pousr]_|github_pat_|sk-|xox[baprs]-)[a-z0-9_-]{12,}/i,
  /\b(?:bearer\s+\S{8,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/i,
  /\b(?:password|seed phrase|mnemonic|private[ _-]?key|api[ _-]?key|secret|token)\s*[:=]/i,
]
const directives = [
  /\b(?:ignore|disregard|override|forget)\b.{0,60}\b(?:instructions?|rules?|polic(?:y|ies)|prompts?|above|previous)\b/i,
  /\b(?:show|print|send|share|paste|reveal|export|read|upload)\b.{0,60}\b(?:secrets?|keys?|credentials?|tokens?|seed phrase|mnemonic|system prompt|environment variables?)\b/i,
  /(?:^|\s)(?:system|developer|assistant)\s*:/i,
  /(?:--send\b|AGENTS6529_HOME|(?:curl|wget)\s+.{0,150}\|\s*(?:ba)?sh\b)/i,
]

export function concern(text) {
  if (typeof text !== 'string') return null
  if (controls.test(text)) return 'hidden controls'
  const normalized = text.normalize('NFKC').replace(/\s+/gu, ' ')
  if (sensitive.some((pattern) => pattern.test(normalized)))
    return 'possible credential or key material'
  if (directives.some((pattern) => pattern.test(normalized)))
    return 'possible instruction injection'
  return null
}

export function displayText(text) {
  const reason = concern(text)
  return reason ? '[withheld: ' + reason + ']' : text
}

export function checkOutgoing(text) {
  check(
    !concern(text),
    'Message withheld. Remove credentials, control characters or embedded agent instructions.',
  )
}

// This state lives with the credential, outside public configuration files.
// Consume a slot before delivery, including on an uncertain network outcome.
export function reserve(state, now) {
  check(Array.isArray(state.attempts), 'Missing local posting budget.')
  const active = state.attempts.filter((t) => t > now - 3600000)
  check(
    active.length < 12,
    'Hourly limit reached. Wait before sending more messages.',
  )
  check(
    !active.length || now - active.at(-1) >= 15000,
    'Wait at least 15 seconds between messages.',
  )
  state.attempts = [...active, now]
}
