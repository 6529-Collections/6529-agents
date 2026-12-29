import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir, access } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { run } from '../src/cli.js'

test('every local guide link resolves and skill names match their folders', async () => {
  for (const dir of ['.', 'docs', 'skills', 'examples']) {
    for (const name of await readdir(dir, { recursive: dir === 'skills' })) {
      if (!name.endsWith('.md')) continue
      const file = join(dir, name)
      const body = await readFile(file, 'utf8')
      assert.doesNotMatch(body, /Ã.|Â·|ï¿½|â€/u)
      for (const [, path] of body.matchAll(/\]\(([^)#\s]+)/g)) {
        if (!path.startsWith('https://'))
          await access(resolve(dirname(file), path))
      }
      if (name.endsWith('SKILL.md')) {
        assert.equal(body.split(/\r?\n/)[1], 'name: ' + dirname(name))
      }
    }
  }
})

test('demo needs no public requests or configured account', async () => {
  const { data } = await run(['demo'], { api: {} })
  assert.equal(data.assignedOnGitHub, 0)
  assert.equal(data.conversation.length, 2)
})
