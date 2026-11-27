import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCreateAccountInput,
  validateSignInInput,
} from './accountValidation';

test('validateCreateAccountInput rejects missing name, invalid email, and short password', () => {
  const noName = validateCreateAccountInput({
    fullName: 'A',
    email: 'alex@example.com',
    password: 'password123',
  });
  assert.equal(noName.valid, false);
  assert.match(noName.error ?? '', /full name/i);

  const badEmail = validateCreateAccountInput({
    fullName: 'Alex Morgan',
    email: 'not-an-email',
    password: 'password123',
  });
  assert.equal(badEmail.valid, false);
  assert.match(badEmail.error ?? '', /valid email/i);

  const shortPass = validateCreateAccountInput({
    fullName: 'Alex Morgan',
    email: 'alex@example.com',
    password: '123',
  });
  assert.equal(shortPass.valid, false);
  assert.match(shortPass.error ?? '', /at least 6 characters/i);
});

test('validateCreateAccountInput accepts valid registration details', () => {
  const ok = validateCreateAccountInput({
    fullName: 'Alex Morgan',
    email: 'alex.morgan@company.io',
    password: 'securePassword',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.error, undefined);
});

test('validateSignInInput validates email and password presence', () => {
  assert.equal(
    validateSignInInput({ email: 'bad', password: 'password123' }).valid,
    false
  );
  assert.equal(
    validateSignInInput({ email: 'alex@company.io', password: '123' }).valid,
    false
  );
  assert.equal(
    validateSignInInput({ email: 'alex@company.io', password: 'password123' }).valid,
    true
  );
});
