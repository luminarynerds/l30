// SPDX-FileCopyrightText: 2026 Luminary Nerds
// SPDX-License-Identifier: AGPL-3.0-or-later
// Only run against the empty distribution stack created for this job.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'

const origin = new URL(process.env.BASE_URL)
assert.equal(origin.hostname, 'localhost')
assert.equal(origin.protocol, 'http:')
assert.ok(origin.port)
const credentials = {
  email: 'admin@yourlibrary.example',
  password: randomBytes(24).toString('hex') + 'Aa1!',
}

async function request(path, status, body, token) {
  const response = await fetch(new URL('/api/v1/' + path, origin), {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify(body),
  })
  assert.equal(response.status, status, path + ' returned ' + response.status)
  return response.json()
}

await request('setup/admin', 201, { ...credentials, first_name: 'Journey', last_name: 'Test' })
const { access_token } = await request('auth/login', 200, credentials)
assert.ok(access_token)
await request('setup/demo/load', 200, {}, access_token)
await request('setup/complete', 200, {}, access_token)
const status = await request('branding/setup-status', 200)
assert.equal(status.setup_complete, true, 'Home would redirect to the setup wizard')
const { total } = await request('catalog/?per_page=1', 200)
assert.ok(total >= 2000, 'Demo catalog did not load')
console.log('Demo catalog ready with %d titles', total)
