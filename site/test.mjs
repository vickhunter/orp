import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const build = spawnSync('npm', ['run', 'build'], { encoding: 'utf8' })
assert.equal(build.status, 0, build.stderr + build.stdout)
const dist = new URL('./dist/', import.meta.url).pathname
for (const file of ['index.html', 'spec/index.html', 'schemas/index.html', 'conformance/index.html', 'sdk/index.html', 'governance/index.html', 'security/index.html', 'assets/style.css']) {
  assert.equal(existsSync(join(dist, file)), true, file)
}
const home = readFileSync(join(dist, 'index.html'), 'utf8')
assert.match(home, /neutral wire format/)
assert.match(home, /Allagio is the first implementation/)
const spec = readFileSync(join(dist, 'spec/index.html'), 'utf8')
assert.match(spec, /id="1-what-orp-is"/)
assert.match(spec, /Open Rails Protocol/)
const schema = readFileSync(join(dist, 'schemas/0.3/envelope.schema.json'), 'utf8')
assert.match(schema, /envelope/)
console.log('site test passed')
