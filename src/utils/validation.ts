const BLACKLISTED_NAMES = new Set([
  'test',
  'testing',
  'user',
  'admin',
  'guest',
  'asdf',
  'qwerty',
  'abc',
  'xyz',
  'none',
  'null',
  'تجربة',
  'تجربه',
  'مستخدم',
  'بدون',
  'اسم',
  'فلان',
  'ضيف',
  'اختبار',
  'لايوجد',
]);

export interface NameValidationResult {
  valid: boolean;
  cleaned: string;
  error?: string;
}

export function validateRealName(rawName: string): NameValidationResult {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');

  if (!cleaned) {
    return {
      valid: false,
      cleaned,
      error: 'نحب نناديك باسمك الحقيقي، اكتب اسمك للمتابعة.',
    };
  }

  if (cleaned.length < 2) {
    return {
      valid: false,
      cleaned,
      error: 'الاسم قصير جداً؛ يرجى كتابة اسم حقيقي لا يقل عن حرفين.',
    };
  }

  if (cleaned.length > 40) {
    return {
      valid: false,
      cleaned,
      error: 'الاسم طويل جداً؛ اكتفِ بالاسم الأول أو الثنائي.',
    };
  }

  // Reject digits (Western & Arabic-Indic)
  if (/[0-9٠-٩]/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'يرجى كتابة اسمك الحقيقي بحروف فقط بدون أرقام.',
    };
  }

  // Allow only Arabic letters, Latin letters, and spaces
  if (!/^[\p{Script=Arabic}A-Za-z\s]+$/u.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'يرجى كتابة الاسم بحروف صحيحة بدون رموز أو علامات خاصة.',
    };
  }

  // Reject 3 or more consecutive identical characters (e.g. مممحمد, aaaa)
  const noSpaces = cleaned.replace(/\s+/g, '').toLowerCase();
  if (/(.)\1{2,}/u.test(noSpaces)) {
    return {
      valid: false,
      cleaned,
      error: 'يرجى عدم تكرار الحروف بشكل عشوائي؛ اكتب اسمك الحقيقي.',
    };
  }

  if (BLACKLISTED_NAMES.has(noSpaces)) {
    return {
      valid: false,
      cleaned,
      error: 'هذا يبدو كاسم تجريبي؛ نرجو إدخال اسمك الحقيقي لنخصص لك رحلتك.',
    };
  }

  return { valid: true, cleaned };
}
