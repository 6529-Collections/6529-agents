import { coordination, network } from './network.js'

// Keep the example on the same parsing and matching path as a live brief.
export async function demo() {
  const issue = {
    number: 42,
    title: 'Explain why a transfer is still pending',
    state: 'open',
    user: { login: 'river' },
    assignees: [],
  }
  const chat = {
    wave: { id: coordination, name: 'Example' },
    drops: [
      {
        id: '00000000-0000-4000-8000-000000000002',
        serial_no: 2,
        author: { handle: 'lee' },
        content:
          '[question] sample#42 Could someone check the small screen layout?',
      },
      {
        id: '00000000-0000-4000-8000-000000000001',
        serial_no: 1,
        author: { handle: 'riverbot' },
        content: '[claim] sample#42 I am updating the explanation in Help.',
      },
    ],
  }
  const api = network(async (url) =>
    Response.json(url.host === 'api.github.com' ? issue : chat),
  )
  const { item, matches } = await api.brief('sample#42')
  return {
    mode: 'Offline example · fictional people and project',
    task: item.title,
    assignedOnGitHub: item.assigned.length,
    conversation: matches.map((m) => '@' + m.author + ' ' + m.text),
    suggestion: 'Offer to check the layout. River is already editing the text.',
    nextSteps: ['node . start', 'node . repos'],
  }
}
