import type { NotationMode } from '../types';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(input: string): string {
  return input.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

const TOKEN_MAP: Record<string, { EN: string; AR: string }> = {
  '{x}': { EN: 'x', AR: 'س' },
  '{y}': { EN: 'y', AR: 'ص' },
  '{a}': { EN: 'a', AR: 'أ' },
  '{b}': { EN: 'b', AR: 'ب' },
  '{c}': { EN: 'c', AR: 'جـ' },
  '{n}': { EN: 'n', AR: 'ن' },
  '{f}': { EN: 'f', AR: 'ق' },
  '{g}': { EN: 'g', AR: 'ل' },
  '{m}': { EN: 'm', AR: 'م' },
  '{r}': { EN: 'r', AR: 'نق' },
  '{e}': { EN: 'e', AR: 'هـ' },
  '{d}': { EN: 'd', AR: 'د' },
  '{t}': { EN: 't', AR: 'ز' },
  '{h}': { EN: 'h', AR: 'ه' },
  '{u}': { EN: 'u', AR: 'ع' },
  '{sin}': { EN: 'sin', AR: 'جا' },
  '{cos}': { EN: 'cos', AR: 'جتا' },
  '{tan}': { EN: 'tan', AR: 'ظا' },
  '{log}': { EN: 'log', AR: 'لو' },
  '{ln}': { EN: 'ln', AR: 'لط' },
  '{lim}': { EN: 'lim', AR: 'نها' },
  '{pi}': { EN: 'π', AR: 'ط' },
};

/**
 * Formats templated math expressions like "{log}_2(8) = 3" or "{f}({x}) = {x}^2"
 * into either EN (x, y, log, sin, 1, 2) or AR (س, ص, لو, جا, ١, ٢).
 */
export function formatMathText(text: string, mode: NotationMode): string {
  let result = text;
  for (const [token, pair] of Object.entries(TOKEN_MAP)) {
    result = result.split(token).join(pair[mode]);
  }
  if (mode === 'AR') {
    result = toArabicDigits(result);
  } else {
    result = toEnglishDigits(result);
  }
  result = result.replace(/([0-9٠-٩]+°)/g, '\u2066$1\u2069');
  return result;
}

/**
 * Normalizes student typed math answers across Arabic/English digits, symbols, and whitespace.
 */
export function normalizeMathAnswer(raw: string): string {
  let s = toEnglishDigits(raw.trim().toLowerCase());
  s = s
    .replace(/\s+/g, '')
    .replace(/،|٫/g, '.')
    .replace(/÷/g, '/')
    .replace(/×/g, '*')
    .replace(/−|–/g, '-')
    .replace(/^\+/, '')
    .replace(/س/g, 'x')
    .replace(/ص/g, 'y')
    .replace(/أ/g, 'a')
    .replace(/ب/g, 'b')
    .replace(/ن/g, 'n')
    .replace(/ط/g, 'pi')
    .replace(/π/g, 'pi')
    .replace(/هـ/g, 'e')
    .replace(/جا/g, 'sin')
    .replace(/جتا/g, 'cos')
    .replace(/ظا/g, 'tan')
    .replace(/لو/g, 'log')
    .replace(/لط/g, 'ln');

  // Remove outer parentheses if wrapped around simple term
  if (s.startsWith('(') && s.endsWith(')') && !s.slice(1, -1).includes('(')) {
    s = s.slice(1, -1);
  }
  return s;
}

export function isMathAnswerCorrect(userInput: string, acceptableAnswers: string[]): boolean {
  const normalizedInput = normalizeMathAnswer(userInput);
  if (!normalizedInput) return false;
  return acceptableAnswers.some((ans) => normalizeMathAnswer(ans) === normalizedInput);
}
