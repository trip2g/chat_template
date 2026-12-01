import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

function frontmatter(note) {
  const text = fs.readFileSync(path.join(root, note), 'utf8')
  const match = text.match(/^---\n([\s\S]*?)\n---\n/)
  assert.ok(match, `${note} has no frontmatter`)
  return match[1].split('\n')
}

for (const note of ['webchat.md', 'webchat/sessions.md', 'webchat/chat.md', 'webchat/files.md']) {
  test(`${note} opens without a site sign-in`, () => {
    assert.ok(frontmatter(note).includes('free: true'))
  })
}
