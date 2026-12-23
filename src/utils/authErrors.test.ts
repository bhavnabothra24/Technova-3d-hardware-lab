import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAuthProviderType,
  isValidPhotoUrl,
  mapFirebaseAuthError,
  validateAuthForm,
} from './authErrors';

describe('authErrors', () => {
  it('maps cancelled popup errors to friendly messages', () => {
    assert.match(mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }), /cancelled/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/cancelled-popup-request' }), /cancelled/i);
  });

  it('maps popup-blocked, network, and email/password errors clearly', () => {
    assert.match(mapFirebaseAuthError({ code: 'auth/popup-blocked' }), /blocked/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/network-request-failed' }), /network/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/email-already-in-use' }), /already exists/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/weak-password' }), /weak|6 characters/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/wrong-password' }), /invalid email or password/i);
  });

  it('maps config and permission errors without exposing internals', () => {
    assert.match(mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }), /configuration/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }), /configuration/i);
    assert.match(mapFirebaseAuthError({ code: 'permission-denied' }), /unauthorized/i);
  });

  it('falls back safely on unknown errors', () => {
    assert.match(mapFirebaseAuthError(new Error('Something weird')), /unable to complete/i);
  });

  it('sanitizes profile photo URLs strictly to https:// and <= 500 chars', () => {
    assert.equal(isValidPhotoUrl('https://lh3.googleusercontent.com/a/avatar'), 'https://lh3.googleusercontent.com/a/avatar');
    assert.equal(isValidPhotoUrl('http://insecure.example.com/a.png'), '');
    assert.equal(isValidPhotoUrl('javascript:alert(1)'), '');
    assert.equal(isValidPhotoUrl(`https://example.com/${'a'.repeat(500)}`), '');
    assert.equal(isValidPhotoUrl(null), '');
  });

  it('validates login, register, and reset forms cleanly', () => {
    assert.equal(
      validateAuthForm('login', { email: 'user@example.com', password: 'secret' }).valid,
      true,
    );
    assert.equal(
      validateAuthForm('register', {
        fullName: 'A',
        email: 'bad',
        password: '123',
        confirmPassword: '456',
      }).valid,
      false,
    );
    assert.equal(
      validateAuthForm('register', {
        fullName: 'Bhavna Bothra',
        email: 'bhavna@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      }).valid,
      true,
    );
    assert.equal(validateAuthForm('reset', { email: 'user@example.com' }).valid, true);
    assert.equal(validateAuthForm('reset', { email: 'not-email' }).valid, false);
  });

  it('detects google vs password provider cleanly', () => {
    assert.equal(getAuthProviderType(['google.com']), 'google');
    assert.equal(getAuthProviderType(['password']), 'password');
    assert.equal(getAuthProviderType([]), 'password');
  });
});
