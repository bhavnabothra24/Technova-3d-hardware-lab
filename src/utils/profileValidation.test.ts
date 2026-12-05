import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProfileInput } from './profileValidation';

test('accepts valid trimmed profile name and email', () => {
  const res = validateProfileInput('  Bhavna Bothra  ', ' bhavna@technova.edu ');
  assert.equal(res.valid, true);
  assert.equal(res.name, 'Bhavna Bothra');
  assert.equal(res.email, 'bhavna@technova.edu');
  assert.deepEqual(res.errors, {});
});

test('rejects empty or too-short name', () => {
  assert.equal(validateProfileInput('', 'user@example.com').valid, false);
  assert.equal(validateProfileInput('A', 'user@example.com').valid, false);
});

test('rejects missing or malformed email addresses', () => {
  assert.equal(validateProfileInput('Student', '').valid, false);
  assert.equal(validateProfileInput('Student', 'not-an-email').valid, false);
  assert.equal(validateProfileInput('Student', 'a@b').valid, false);
});
