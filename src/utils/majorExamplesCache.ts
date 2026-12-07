import type { LessonData, NotationMode } from '../types';
import {
  getLesson1ExamplesForMajor,
  LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES,
  type ExampleVisualSpec,
  type Lesson1MajorExample,
} from '../data/lesson1MajorExamples';
import { matchExampleRealPhoto } from './examplePhotoMatcher';
import { buildExampleSvgDataUrl } from './exampleVisualImage';

export type DomainTileId = 'specialty' | 'daily' | 'tech' | 'business';
export type LifeCategory = 'الحياة اليومية' | 'التكنولوجيا' | 'الأعمال والتجارة';

export interface DeckExampleItem extends Lesson1MajorExample {
  isAiGenerated?: boolean;
}

export const TILE_TO_LIFE_CATEGORY: Record<Exclude<DomainTileId, 'specialty'>, LifeCategory> = {
  daily: 'الحياة اليومية',
  tech: 'التكنولوجيا',
  business: 'الأعمال والتجارة',
};

const CACHE_STORAGE_KEY = 'math_bridge_examples_cache_v1';

const decksStore = new Map<string, Record<DomainTileId, DeckExampleItem[]>>();
const imagesStore = new Map<string, Record<string, string>>();
const prewarmedBrowserUrls = new Set<string>();

function getStoreKey(lessonId: number, major: string): string {
  return `${lessonId}::${major.trim() || 'عام'}`;
}

export function getExampleImageCacheKey(
  tileId: DomainTileId,
  example: Lesson1MajorExample
): string {
  return `${tileId}::${example.title.trim()}::${example.numericalCue.trim()}`;
}

function prewarmBrowserImage(url: string | undefined) {
  if (!url || typeof window === 'undefined' || prewarmedBrowserUrls.has(url)) return;
  prewarmedBrowserUrls.add(url);
  try {
    const img = new Image();
    img.src = url;
  } catch {
    // Ignore image preload issues in headless/non-DOM environments
  }
}

function saveDecksToSessionStorage(
  key: string,
  decks: Record<DomainTileId, DeckExampleItem[]>
) {
  if (typeof window === 'undefined') return;
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as Record<string, Record<DomainTileId, DeckExampleItem[]>>)
      : {};
    parsed[key] = decks;
    sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota errors
  }
}

function loadDecksFromSessionStorage(
  key: string
): Record<DomainTileId, DeckExampleItem[]> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, Record<DomainTileId, DeckExampleItem[]>>;
    const entry = parsed[key];
    if (
      entry &&
      Array.isArray(entry.specialty) &&
      Array.isArray(entry.daily) &&
      Array.isArray(entry.tech) &&
      Array.isArray(entry.business)
    ) {
      return entry;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function buildStarterDecks(major: string): Record<DomainTileId, DeckExampleItem[]> {
  const majorPool = getLesson1ExamplesForMajor(major);
  const dailyStarter = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
    (x) => x.category === 'الحياة اليومية'
  );
  const techStarter = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
    (x) => x.category === 'التكنولوجيا'
  );
  const businessStarter = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
    (x) => x.category === 'الأعمال والتجارة'
  );

  return {
    specialty: majorPool[0] ? [{ ...majorPool[0] }] : [],
    daily: dailyStarter ? [{ ...dailyStarter }] : [],
    tech: techStarter ? [{ ...techStarter }] : [],
    business: businessStarter ? [{ ...businessStarter }] : [],
  };
}

function ensureImagesForDecks(
  key: string,
  decks: Record<DomainTileId, DeckExampleItem[]>,
  major: string,
  notation: NotationMode
): Record<string, string> {
  const existing = { ...(imagesStore.get(key) ?? {}) };
  const tileIds: DomainTileId[] = ['specialty', 'daily', 'tech', 'business'];

  for (const tileId of tileIds) {
    const mode: 'specialty' | 'life' = tileId === 'specialty' ? 'specialty' : 'life';
    for (const item of decks[tileId]) {
      const imgKey = getExampleImageCacheKey(tileId, item);
      if (!existing[imgKey]) {
        const matched = matchExampleRealPhoto(item, mode, major, !item.isAiGenerated);
        if (matched) {
          existing[imgKey] = matched;
          prewarmBrowserImage(matched);
        } else if (!item.isAiGenerated) {
          existing[imgKey] = buildExampleSvgDataUrl(
            item.visual,
            item.topicBadge,
            item.numericalCue,
            notation
          );
        }
      } else {
        prewarmBrowserImage(existing[imgKey]);
      }
    }
  }

  imagesStore.set(key, existing);
  return existing;
}

export function getPreloadedDomainDecks(
  lessonId: number,
  major: string,
  notation: NotationMode = 'EN'
): Record<DomainTileId, DeckExampleItem[]> {
  const key = getStoreKey(lessonId, major);
  let decks = decksStore.get(key);
  if (!decks) {
    const restored = loadDecksFromSessionStorage(key);
    decks = restored ?? buildStarterDecks(major);
    const starters = buildStarterDecks(major);
    decks = {
      specialty: decks.specialty.length > 0 ? decks.specialty : starters.specialty,
      daily: decks.daily.length > 0 ? decks.daily : starters.daily,
      tech: decks.tech.length > 0 ? decks.tech : starters.tech,
      business: decks.business.length > 0 ? decks.business : starters.business,
    };
    decksStore.set(key, decks);
    saveDecksToSessionStorage(key, decks);
  }
  ensureImagesForDecks(key, decks, major, notation);
  return decks;
}

export function getPreloadedImageCache(
  lessonId: number,
  major: string,
  notation: NotationMode = 'EN'
): Record<string, string> {
  const key = getStoreKey(lessonId, major);
  const decks = getPreloadedDomainDecks(lessonId, major, notation);
  return ensureImagesForDecks(key, decks, major, notation);
}

export function updateCachedDomainDecks(
  lessonId: number,
  major: string,
  decks: Record<DomainTileId, DeckExampleItem[]>,
  notation: NotationMode = 'EN'
) {
  const key = getStoreKey(lessonId, major);
  decksStore.set(key, decks);
  saveDecksToSessionStorage(key, decks);
  ensureImagesForDecks(key, decks, major, notation);
}

export function updateCachedExampleImage(
  lessonId: number,
  major: string,
  imageKey: string,
  imageUrl: string
) {
  const key = getStoreKey(lessonId, major);
  const existing = { ...(imagesStore.get(key) ?? {}), [imageKey]: imageUrl };
  imagesStore.set(key, existing);
  prewarmBrowserImage(imageUrl);
}

export function preloadMajorExamplesForLesson(
  lesson: LessonData,
  major: string,
  notation: NotationMode
) {
  if (!lesson || !major) return;
  const decks = getPreloadedDomainDecks(lesson.id, major, notation);
  ensureImagesForDecks(getStoreKey(lesson.id, major), decks, major, notation);
}

// ---------- Strict Deduplication & Exclusion Helpers ----------

const ARABIC_STOPWORDS = new Set([
  'في',
  'من',
  'إلى',
  'على',
  'عن',
  'مع',
  'بين',
  'عند',
  'أو',
  'و',
  'ثم',
  'هذا',
  'هذه',
  'التي',
  'الذي',
  'كل',
  'بعد',
  'قبل',
  'دون',
  'لكي',
  'كي',
  'لأن',
  'أثناء',
  'العدد',
  'الرقم',
  'سجل',
  'قراءة',
]);

function toWesternDigits(input: string): string {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const easternArabic = '۰۱۲۳۴۵۶۷۸۹';
  return input
    .replace(/[٠-٩]/g, (d) => String(arabicIndic.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(easternArabic.indexOf(d)));
}

export function extractSignificantNumbers(text: string): string[] {
  const western = toWesternDigits(text).replace(/(\d)[,،](?=\d{3}\b)/g, '$1');
  const matches = western.match(/\d+/g) ?? [];
  const filtered = matches.filter((n) => n !== '0' && n !== '1' && n !== '10');
  return Array.from(new Set(filtered)).sort();
}

function normalizeArabicTokens(text: string): string[] {
  const normalized = toWesternDigits(text)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\d+/g, ' ')
    .replace(/[^\p{L}\s]/gu, ' ')
    .toLowerCase();

  return Array.from(
    new Set(
      normalized
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length > 2 && !ARABIC_STOPWORDS.has(w))
    )
  );
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function isDuplicateOrNearDuplicate(
  candidate: Lesson1MajorExample,
  existingItems: Lesson1MajorExample[]
): boolean {
  const candTitleNorm = toWesternDigits(candidate.title).trim().toLowerCase();
  const candCueNorm = toWesternDigits(candidate.numericalCue).trim().toLowerCase();
  const candTitleTokens = normalizeArabicTokens(candidate.title);
  const candScenarioTokens = normalizeArabicTokens(candidate.scenario);
  const candNumbers = extractSignificantNumbers(
    `${candidate.title} ${candidate.numericalCue} ${candidate.scenario}`
  );

  for (const item of existingItems) {
    const itemTitleNorm = toWesternDigits(item.title).trim().toLowerCase();
    const itemCueNorm = toWesternDigits(item.numericalCue).trim().toLowerCase();

    if (candTitleNorm === itemTitleNorm) {
      return true;
    }

    if (candCueNorm && candCueNorm === itemCueNorm) {
      return true;
    }

    const itemNumbers = extractSignificantNumbers(
      `${item.title} ${item.numericalCue} ${item.scenario}`
    );
    if (
      candNumbers.length > 0 &&
      candNumbers.length === itemNumbers.length &&
      candNumbers.every((n, i) => n === itemNumbers[i])
    ) {
      return true;
    }

    const titleSim = jaccardSimilarity(candTitleTokens, normalizeArabicTokens(item.title));
    if (titleSim >= 0.78) {
      return true;
    }

    const scenarioSim = jaccardSimilarity(
      candScenarioTokens,
      normalizeArabicTokens(item.scenario)
    );
    if (scenarioSim >= 0.8 && titleSim >= 0.45) {
      return true;
    }
  }

  return false;
}

export function getExclusionLists(items: Lesson1MajorExample[]) {
  const existingTitles = items.map((x) => x.title.trim()).filter(Boolean);
  const existingScenarios = items
    .map((x) => x.situationText?.trim() || x.scenario.trim())
    .filter(Boolean);
  const existingNumbers = Array.from(
    new Set(items.flatMap((x) => extractSignificantNumbers(`${x.title} ${x.numericalCue} ${x.scenario}`)))
  );
  return { existingTitles, existingScenarios, existingNumbers };
}

// ---------- Unlimited Syllabus-Grounded Parametric Generator (Offline / Post-Curated) ----------

function toArabicThousandsText(thousands: number, remainder: number): string {
  const thWords: Record<number, string> = {
    1: 'ألف',
    2: 'ألفان',
    3: 'ثلاثة آلاف',
    4: 'أربعة آلاف',
    5: 'خمسة آلاف',
    6: 'ستة آلاف',
    7: 'سبعة آلاف',
    8: 'ثمانية آلاف',
    9: 'تسعة آلاف',
  };
  const onesWords: Record<number, string> = {
    1: 'واحد',
    2: 'اثنان',
    3: 'ثلاثة',
    4: 'أربعة',
    5: 'خمسة',
    6: 'ستة',
    7: 'سبعة',
    8: 'ثمانية',
    9: 'تسعة',
  };
  const tensWords: Record<number, string> = {
    10: 'عشرة',
    20: 'عشرون',
    30: 'ثلاثون',
    40: 'أربعون',
    50: 'خمسون',
    60: 'ستون',
    70: 'سبعون',
    80: 'ثمانون',
    90: 'تسعون',
  };
  const th = thWords[thousands] ?? `${thousands} آلاف`;
  if (remainder === 0) return th;
  if (remainder < 10) return `${th} و${onesWords[remainder]}`;
  return `${th} و${tensWords[remainder] ?? remainder}`;
}

function formatComma(num: number): string {
  return num.toLocaleString('en-US');
}

export function generateOfflineParametricExample(
  tileId: DomainTileId,
  major: string,
  existingItems: Lesson1MajorExample[],
  seedOffset: number
): DeckExampleItem {
  const domainCategory =
    tileId === 'specialty' ? undefined : TILE_TO_LIFE_CATEGORY[tileId];

  const domainSubScenes: Record<
    DomainTileId,
    {
      place: string;
      itemPlural: string;
      unit: string;
      whyNeeded: string;
    }[]
  > = {
    specialty: [
      {
        place: `أجهزة القياس في ${major || 'التخصص'}`,
        itemPlural: 'وحدات',
        unit: 'وحدة',
        whyNeeded: `لتوثيق القراءات في مجال ${major || 'التخصص'} بدقة ومنع الخلط بين الأعداد المتشابهة.`,
      },
      {
        place: `قوائم الفحص الميداني في ${major || 'التخصص'}`,
        itemPlural: 'قطع',
        unit: 'قطعة',
        whyNeeded: `لضمان مطابقة القيم المسجّلة مع المعايير العملية في ${major || 'التخصص'}.`,
      },
      {
        place: `جدول بيانات ${major || 'التخصص'}`,
        itemPlural: 'عينات',
        unit: 'عينة',
        whyNeeded: `لمنع أخطاء النقل والكتابة عند مراجعة التقارير الفنية في ${major || 'التخصص'}.`,
      },
    ],
    daily: [
      {
        place: 'المطبخ وترتيب المشتريات',
        itemPlural: 'حبات',
        unit: 'حبة',
        whyNeeded: 'لتسهيل العدّ والمقارنة اليومية في المنزل دون التباس في الكميات.',
      },
      {
        place: 'عداد خطوات المشي اليومي',
        itemPlural: 'خطوات',
        unit: 'خطوة',
        whyNeeded: 'لمتابعة النشاط اليومي والمقارنة بين الأيام بسرعة ووضوح.',
      },
      {
        place: 'عداد المسافة في لوحة السيارة',
        itemPlural: 'كيلومترات',
        unit: 'كيلومتر',
        whyNeeded: 'لمعرفة المسافة المقطوعة بدقة ومتابعة مواعيد الصيانة.',
      },
      {
        place: 'بطاقة السعرات الغذائية عند التسوق',
        itemPlural: 'سعرات',
        unit: 'سعرة',
        whyNeeded: 'لاتخاذ قرار غذائي سريع وواضح أثناء التسوق اليومي.',
      },
      {
        place: 'أرقام المباني والشقق في العنوان البريدي',
        itemPlural: 'صناديق',
        unit: 'صندوق',
        whyNeeded: 'لتحديد العنوان الصحيح بدقة وتفادي وصول الطرود لمبنى آخر.',
      },
    ],
    tech: [
      {
        place: 'شاشة إشعارات الهاتف والتطبيق',
        itemPlural: 'رسائل',
        unit: 'رسالة',
        whyNeeded: 'لتمييز حالة البريد الفارغ عن وجود رسائل غير مقروءة.',
      },
      {
        place: 'لوحة مراقبة الخوادم والطلبات',
        itemPlural: 'طلبات',
        unit: 'طلب',
        whyNeeded: 'لضمان دقة الأرقام داخل الشاشات وتحديد الأنظمة الأعلى ضغطاً.',
      },
      {
        place: 'بطاقة رمز التحقق المؤقت',
        itemPlural: 'رموز',
        unit: 'رمز',
        whyNeeded: 'لحماية ترتيب الخانات عند إدخال رمز الدخول المؤقت.',
      },
      {
        place: 'إحصاءات المشاهدات والتنزيلات البرمجية',
        itemPlural: 'تنزيلات',
        unit: 'تنزيل',
        whyNeeded: 'لتلخيص أرقام التفاعل ومقارنة أداء الإصدارات بدقة.',
      },
    ],
    business: [
      {
        place: 'فاتورة مبيعات المتجر',
        itemPlural: 'فواتير',
        unit: 'فاتورة',
        whyNeeded: 'لتفادي أخطاء كتابة المبالغ عند التحصيل والتدقيق المالي.',
      },
      {
        place: 'جرد المخزون في المستودع التجاري',
        itemPlural: 'صناديق',
        unit: 'صندوق',
        whyNeeded: 'لضمان مطابقة البضائع الفعلية على الرفوف مع سجل المستودع.',
      },
      {
        place: 'مقارنة عروض أسعار الموردين',
        itemPlural: 'عروض',
        unit: 'عرض',
        whyNeeded: 'لاختيار العرض الأنسب ومراجعة الفروقات المالية بدقة.',
      },
      {
        place: 'تقرير الطلبات الشهرية للشحن',
        itemPlural: 'شحنات',
        unit: 'شحنة',
        whyNeeded: 'لتقديم ملخص واضح للإدارة حول حجم الطلبات المنجزة.',
      },
    ],
  };

  const scenes = domainSubScenes[tileId];
  let attempt = 0;

  while (attempt < 160) {
    const idx = seedOffset + attempt;
    const topicKind = idx % 5;
    const ctx = scenes[(idx + Math.floor(idx / 5)) % scenes.length];
    const salt = attempt + seedOffset * 7;
    attempt++;

    let candidate: DeckExampleItem;

    if (topicKind === 0) {
      // القيمة المكانية
      const th = ((salt * 3 + 1) % 8) + 1;
      const nonZero = ((salt * 5 + 2) % 8) + 1;
      const ones = ((salt * 7 + 3) % 8) + 1;
      const swapHundreds = salt % 2 === 0;
      const numA = swapHundreds ? th * 1000 + nonZero * 10 + ones : th * 1000 + nonZero * 10;
      const numB = swapHundreds ? th * 1000 + nonZero * 100 + ones : th * 1000 + nonZero * 100;
      const aStr = formatComma(numA);
      const bStr = formatComma(numB);
      const title = `ضبط موقع الرقم ${nonZero} في ${ctx.place} (${aStr})`;

      const visual: ExampleVisualSpec = {
        kind: 'place-value-slots',
        digits: [String(th), '0', String(nonZero), swapHundreds ? String(ones) : '0'],
        highlightIndex: 2,
        caption: `الصفر يحفظ المئات في ${aStr}`,
      };
      candidate = {
        topicBadge: 'القيمة المكانية',
        title,
        scenario: `في ${ctx.place}، يعني العدد ${aStr} وجود ${nonZero} في خانة العشرات مع حفظ المئات بالصفر، بينما يعني ${bStr} انتقال ${nonZero} إلى خانة المئات.`,
        situationText: `ظهرت القيمتان ${aStr} و ${bStr} في ${ctx.place} بالأرقام نفسها تقريباً مع اختلاف موقع الرقم ${nonZero}.`,
        howApplied: `نحدّد وزن كل رقم بحسب خانته (آحاد، عشرات، مئات، ألوف) ونحفظ الخانة الخالية بالصفر (0) كي لا يتبدّل مقدار العدد (${aStr} ≠ ${bStr}).`,
        whyNeeded: ctx.whyNeeded,
        numericalCue: `${aStr} ≠ ${bStr}`,
        ...(domainCategory ? { category: domainCategory } : {}),
        visual,
      };
    } else if (topicKind === 1) {
      // المقارنة والترتيب
      const th = ((salt * 2 + 1) % 8) + 1;
      const hHigh = ((salt * 3 + 4) % 4) + 5;
      const hLow = ((salt * 5 + 1) % 4) + 1;
      const tens = ((salt * 7 + 2) % 8) + 1;
      const ones = ((salt * 3 + 5) % 8) + 1;
      const highVal = th * 1000 + hHigh * 100 + tens * 10 + ones;
      const lowVal = th * 1000 + hLow * 100 + tens * 10 + ((ones % 8) + 1);
      const hiStr = formatComma(highVal);
      const loStr = formatComma(lowVal);
      const title = `مقارنة قراءتي ${hiStr} و ${loStr} في ${ctx.place}`;

      candidate = {
        topicBadge: 'المقارنة والترتيب',
        title,
        scenario: `عند مقارنة ${hiStr} مع ${loStr} في ${ctx.place}، تتساوى خانة الألوف (${th})، فننتقل لخانة المئات حيث ${hHigh} أكبر من ${hLow}.`,
        situationText: `تحتاج لمقارنة قيمتين من أربع خانات في ${ctx.place}: ${hiStr} مقابل ${loStr}.`,
        howApplied: `نعدّ الخانات أولاً (كلاهما 4 خانات)، ثم نقارن من اليسار إلى اليمين فنجد المئات ${hHigh} > ${hLow}، إذن ${hiStr} > ${loStr}.`,
        whyNeeded: ctx.whyNeeded,
        numericalCue: `${hiStr} > ${loStr}`,
        ...(domainCategory ? { category: domainCategory } : {}),
        visual: {
          kind: 'compare-bars',
          items: [
            { label: 'القراءة الأعلى', valueText: hiStr, ratio: 1, highlight: true },
            { label: 'القراءة الثانية', valueText: loStr, ratio: 0.78 },
          ],
          relation: '>',
          note: `الألوف متساوية (${th})، والمئات ${hHigh} > ${hLow}`,
        },
      };
    } else if (topicKind === 2) {
      // التقريب
      const th = ((salt * 3 + 2) % 8) + 1;
      const h = ((salt * 5 + 1) % 8) + 1;
      const roundUp = salt % 2 === 0;
      const tens = roundUp ? ((salt % 4) + 6) : ((salt % 4) + 1);
      const ones = ((salt * 3) % 8) + 1;
      const exact = th * 1000 + h * 100 + tens * 10 + ones;
      const low = th * 1000 + h * 100;
      const high = low + 100;
      const rounded = roundUp ? high : low;
      const exactStr = formatComma(exact);
      const roundedStr = formatComma(rounded);
      const title = `تقريب العدد ${exactStr} لأقرب مئة في ${ctx.place}`;

      candidate = {
        topicBadge: 'التقريب',
        title,
        scenario: `بلغت القراءة الدقيقة ${exactStr} في ${ctx.place}؛ ننظر لخانة العشرات (${tens}) لتقريبها لأقرب مئة إلى ${roundedStr}.`,
        situationText: `يظهر العدد ${exactStr} في ${ctx.place} والمطلوب تقديره لأقرب مئة.`,
        howApplied: roundUp
          ? `ننظر لخانة العشرات (${tens}، من 5 إلى 9) فترتفع خانة المئات بمقدار 1 وتتحول العشرات والآحاد إلى أصفار: ${exactStr} ≈ ${roundedStr}.`
          : `ننظر لخانة العشرات (${tens}، من 0 إلى 4) فتثبت خانة المئات عند ${h} وتتحول الخانات يمينها إلى أصفار: ${exactStr} ≈ ${roundedStr}.`,
        whyNeeded: ctx.whyNeeded,
        numericalCue: `${exactStr} ≈ ${roundedStr}`,
        ...(domainCategory ? { category: domainCategory } : {}),
        visual: {
          kind: 'rounding-line',
          lowLabel: formatComma(low),
          exactLabel: exactStr,
          highLabel: formatComma(high),
          roundedTo: roundUp ? 'high' : 'low',
          checkDigitNote: roundUp
            ? `العشرات = ${tens} (من 5 إلى 9) ← ترفع المئات`
            : `العشرات = ${tens} (من 0 إلى 4) ← تثبت المئات عند ${h}`,
        },
      };
    } else if (topicKind === 3) {
      // قراءة الأعداد وكتابتها
      const th = ((salt * 3 + 1) % 8) + 2;
      const tail = ((salt * 4 + 2) % 8) + 1;
      const isTens = salt % 2 === 0;
      const rem = isTens ? tail * 10 : tail;
      const num = th * 1000 + rem;
      const numStr = formatComma(num);
      const spoken = toArabicThousandsText(th, rem);
      const rightGrp = String(rem).padStart(3, '0');
      const title = `كتابة «${spoken}» بالأرقام في ${ctx.place}`;

      candidate = {
        topicBadge: 'قراءة الأعداد وكتابتها',
        title,
        scenario: `عند سماع الكمية «${spoken}» في ${ctx.place}، نضع ${th} في الألوف ونحفظ الخانات غير المنطوقة بالصفر لنكتبها ${numStr}.`,
        situationText: `ورد في ${ctx.place} ذكر العدد لفظياً: «${spoken}» والمطلوب كتابته بالأرقام بدقة.`,
        howApplied: `نفصل الألوف (${th}) عن مجموعة الوحدات الثلاث (${rightGrp}) مع حفظ كل خانة لم تُنطق بالصفر (0) لتظهر الصيغة الصحيحة ${numStr}.`,
        whyNeeded: ctx.whyNeeded,
        numericalCue: `«${spoken}» ← ${numStr}`,
        ...(domainCategory ? { category: domainCategory } : {}),
        visual: {
          kind: 'reading-groups',
          leftGroup: String(th),
          leftLabel: 'ألوف',
          rightGroup: rightGrp,
          rightLabel: 'حفظ الخانات الخالية بالصفر',
          spoken,
        },
      };
    } else {
      // معنى العدد والكمية
      const bundles = ((salt * 2 + 1) % 8) + 1;
      const singles = ((salt * 3 + 2) % 8) + 1;
      const total = bundles * 10 + singles;
      const title = `عدّ ${total} ${ctx.unit} بحزم العشرات في ${ctx.place}`;

      candidate = {
        topicBadge: 'معنى العدد والكمية',
        title,
        scenario: `في ${ctx.place}، تُجمع كل 10 ${ctx.itemPlural} في حزمة واحدة مكتملة؛ وجود ${bundles} حزم عشرة و${singles} مفردة يساوي ${total}، بينما الحزمة الفارغة تُسجّل 0.`,
        situationText: `تحتاج لحصر ${total} ${ctx.unit} في ${ctx.place} مع تمييز الخانة الفارغة بالصفر.`,
        howApplied: `نرتّب العناصر في ${bundles} حزم من 10 مع بقاء ${singles} مفردة لنقرأ الكمية مباشرة (${total})، ونضع 0 عند خلوّ أي خانة.`,
        whyNeeded: ctx.whyNeeded,
        numericalCue: `${bundles} حزم عشرة و ${singles} مفردة = ${total}`,
        ...(domainCategory ? { category: domainCategory } : {}),
        visual: {
          kind: 'quantity-bundle',
          bundlesOf10: Math.min(4, bundles),
          singles,
          emptySlot: true,
          leftLabel: `${bundles} حزم عشرة و ${singles} = ${total}`,
          rightLabel: 'خانة خالية = 0',
          summary: 'التجميع بالعشرات يختصر العدّ ويمنع الخطأ',
        },
      };
    }

    if (!isDuplicateOrNearDuplicate(candidate, existingItems)) {
      return candidate;
    }
  }

  // Guaranteed-unique final safety fallback
  const fallbackNum = 1105 + seedOffset * 17 + existingItems.length * 13;
  const uniqueStr = formatComma(fallbackNum);
  const digits = String(fallbackNum).padStart(4, '0').slice(-4).split('') as [
    string,
    string,
    string,
    string,
  ];
  const ctx = scenes[existingItems.length % scenes.length];
  return {
    topicBadge: 'القيمة المكانية',
    title: `قراءة وتوثيق العدد ${uniqueStr} في ${ctx.place}`,
    scenario: `في ${ctx.place}، يوضح العدد ${uniqueStr} وزن كل خانة من الألوف إلى الآحاد بدقة دون تبديل الخانات.`,
    numericalCue: `${uniqueStr} (ألوف ومئات وعشرات وآحاد)`,
    ...(domainCategory ? { category: domainCategory } : {}),
    visual: {
      kind: 'place-value-slots',
      digits,
      highlightIndex: 0,
      caption: `توزيع الخانات في العدد ${uniqueStr}`,
    },
  };
}
