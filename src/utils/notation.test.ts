import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMathText, isMathAnswerCorrect, normalizeMathAnswer } from './notation';

test('formats templated math expressions in EN and AR notation', () => {
  const tpl = '{log}_2(8) = 3, {f}({x}) = {sin}({x})';
  assert.equal(formatMathText(tpl, 'EN'), 'log_2(8) = 3, f(x) = sin(x)');
  assert.equal(formatMathText(tpl, 'AR'), 'لو_٢(٨) = ٣, ق(س) = جا(س)');
  assert.equal(formatMathText('30°', 'EN'), '\u206630°\u2069');
  assert.equal(formatMathText('30°', 'AR'), '\u2066٣٠°\u2069');
  assert.equal(formatMathText('{g}({t}) = {c} + {h} + {u} + ١٤', 'EN'), 'g(t) = c + h + u + 14');
  assert.equal(formatMathText('{g}({t}) = {c} + {h} + {u} + 14', 'AR'), 'ل(ز) = جـ + ه + ع + ١٤');
});

test('normalizes Arabic and English answers equitably', () => {
  assert.equal(normalizeMathAnswer(' ٦ '), '6');
  assert.equal(normalizeMathAnswer('س^-2'), 'x^-2');
  assert.equal(isMathAnswerCorrect('٦', ['6', '+6']), true);
  assert.equal(isMathAnswerCorrect('1/2', ['0.5', '1/2']), true);
  assert.equal(isMathAnswerCorrect('س^(-1/2)', ['x^(-1/2)', 'x^-1/2']), true);
  assert.equal(isMathAnswerCorrect('7', ['5']), false);
});
