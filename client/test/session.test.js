import test from 'node:test'
import assert from 'node:assert/strict'
import { safeReturnPath, tokenExpiresAt, validateSignup } from '../src/auth/session.js'

const signup = { username: 'bruin_test', email: 'bruin_test@ucla.edu', password: 'DemoOnly123!', confirmation: 'DemoOnly123!' }

test('UCLA email validation accepts both campus domains and trims whitespace', () => {
  for (const email of ['bruin_test@ucla.edu', 'bruin_test@g.ucla.edu', ' BRUIN_TEST@UCLA.EDU ']) {
    assert.equal(validateSignup({ ...signup, email }), '')
  }
})

test('lookalike email domains and malformed emails are rejected', () => {
  for (const email of ['user@gmail.com', 'user@ucla.edu.example.com', 'user@evilucla.edu', 'user@@ucla.edu', 'user name@ucla.edu']) {
    assert.ok(validateSignup({ ...signup, email }))
  }
})

test('username and password boundaries match signup requirements', () => {
  for (const username of [' ', 'ab', 'x'.repeat(31)]) assert.ok(validateSignup({ ...signup, username }))
  assert.ok(validateSignup({ ...signup, password: 'short', confirmation: 'short' }))
  assert.ok(validateSignup({ ...signup, password: 'a'.repeat(73), confirmation: 'a'.repeat(73) }))
  assert.ok(validateSignup({ ...signup, password: '😀'.repeat(19), confirmation: '😀'.repeat(19) }))
  assert.equal(validateSignup({ ...signup, password: 'a'.repeat(72), confirmation: 'a'.repeat(72) }), '')
  assert.ok(validateSignup({ ...signup, confirmation: 'different' }))
})

test('return destinations stay inside the app and avoid auth-page loops', () => {
  for (const path of [undefined, 'https://example.com', '//example.com', '/\\example.com', '/login', '/signup?next=/']) {
    assert.equal(safeReturnPath(path), '/account')
  }
  assert.equal(safeReturnPath('/portfolio?result=won'), '/portfolio?result=won')
  assert.equal(safeReturnPath('/'), '/')
})

test('expiry timer rejects malformed tokens and missing or nonnumeric expiry', () => {
  const token = (payload) => 'header.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.signature'
  assert.equal(tokenExpiresAt(token({ exp: 1234 })), 1234000)
  for (const value of ['', 'broken', token({}), token({ exp: '1234' })]) assert.equal(tokenExpiresAt(value), 0)
})
