import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRealName } from './validation';

test('accepts valid Arabic and English real names including double letters', () => {
  assert.equal(validateRealName('محمد').valid, true);
  assert.equal(validateRealName('عمار العلي').valid, true);
  assert.equal(validateRealName('عبدالله').valid, true);
  assert.equal(validateRealName('Sara').valid, true);
});

test('rejects numbers, symbols, short names, repeated chars, and placeholders', () => {
  assert.equal(validateRealName('محمد123').valid, false);
  assert.equal(validateRealName('أحمد@').valid, false);
  assert.equal(validateRealName('أ').valid, false);
  assert.equal(validateRealName('مممحمد').valid, false);
  assert.equal(validateRealName('aaaa').valid, false);
  assert.equal(validateRealName('test').valid, false);
  assert.equal(validateRealName('تجربة').valid, false);
  assert.equal(validateRealName('   ').valid, false);
});
