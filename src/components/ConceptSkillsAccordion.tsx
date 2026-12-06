import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import type { LessonData, NotationMode } from '../types';
import { formatMathText } from '../utils/notation';
import {
  LESSON_1_BLOCK_CLARIFICATIONS,
  MAX_CLARIFY_ATTEMPTS,
  type ClarifyExplanationItem,
  type ConceptBlockId,
} from '../data/lesson1Clarifications';

type VisualAidKind =
  | 'quantity-dots'
  | 'compare-steps'
  | 'place-value-chart'
  | 'reading-groups'
  | 'rounding-line';

interface IllustrativeExample {
  label: string;
  detail: string;
}

interface ConceptSymbolEntry {
  symbol: string;
  isLtr?: boolean;
  title: string;
  meaning: string;
  example?: string;
}

interface ConceptTopicContent {
  title: string;
  understandIdea: {
    explanation: string;
    visualKind?: VisualAidKind;
  };
  symbols: ConceptSymbolEntry[];
  learnUsage: {
    steps: string[];
    examples: IllustrativeExample[];
  };
  benefit: string;
}

const LESSON_1_TOPICS: ConceptTopicContent[] = [
  {
    title: 'معنى العدد والكمية',
    understandIdea: {
      explanation:
        'العدد رمزٌ يدلّ على كمية محددة باستخدام الأرقام العشرة (0 إلى 9)، ويمثّل الصفر (0) خلوّ الخانة من أي عنصر.',
      visualKind: 'quantity-dots',
    },
    symbols: [
      {
        symbol: '0',
        isLtr: true,
        title: 'الصفر (خانة خالية)',
        meaning: 'يدلّ على عدم وجود أي عنصر في المكان أو الخانة.',
        example: 'طبق فارغ لا يحتوي أي شيء ← 0',
      },
      {
        symbol: '1–9',
        isLtr: true,
        title: 'الأرقام المفردة (1 إلى 9)',
        meaning: 'رموز نعدّ بها الكميات المفردة الموجودة من عنصر واحد حتى تسعة عناصر.',
        example: '4 أقلام على الطاولة ← 4',
      },
      {
        symbol: '10',
        isLtr: true,
        title: 'العشرة (حزمة كاملة)',
        meaning: 'يعبّر عن اكتمال عشر وحدات مجتمعة معاً في حزمة عشرة واحدة.',
        example: '10 حبات متجمعة معاً ← 10',
      },
    ],
    learnUsage: {
      steps: [
        'ابدأ من 1 واربط كل عنصر برقم متتالٍ؛ فالرقم الأخير يمثّل الكمية كلها.',
        'إذا خلت الخانة من أي عنصر فاكتب 0.',
        'اجمع كل 10 وحدات متجاورة معاً في حزمة عشرة واحدة (10).',
      ],
      examples: [
        {
          label: '١) كمية مفردة:',
          detail: 'أمامنا 4 أقلام ← نعدّ بالترتيب (1، 2، 3، 4)، آخر رقم هو 4، إذن العدد = 4.',
        },
        {
          label: '٢) خانة خالية:',
          detail: 'صندوق لا يحتوي أي قطعة ← لم نجد عناصر لنعدّها، إذن نكتب العدد = 0.',
        },
        {
          label: '٣) تجميع حزمة عشرة:',
          detail: '10 حبات متجمعة ← نعدّ من 1 إلى 10 ثم نضمّها في حزمة واحدة، إذن تُكتب = 10.',
        },
      ],
    },
    benefit: 'تميّز أي كمية أمامك وتعبّر عنها برقم واضح ومختصر خلال ثوانٍ.',
  },
  {
    title: 'العد والمقارنة والترتيب',
    understandIdea: {
      explanation:
        'العدّ متابعة بالترتيب، والمقارنة تحدد الأكبر (>) أو الأصغر (<) أو المتساوي (=)، والترتيب يصفّ الأعداد تصاعدياً أو تنازلياً.',
      visualKind: 'compare-steps',
    },
    symbols: [
      {
        symbol: '>',
        isLtr: true,
        title: 'أكبر من (>)',
        meaning: 'تنفتح فتحتها دائماً نحو العدد الأكبر في القيمة.',
        example: '4,509 > 4,095 (المئات 5 أكبر من 0)',
      },
      {
        symbol: '<',
        isLtr: true,
        title: 'أصغر من (<)',
        meaning: 'يشير طرفها المدبب دائماً نحو العدد الأصغر في القيمة.',
        example: '999 < 1,000 (3 خانات أصغر من 4 خانات)',
      },
      {
        symbol: '=',
        isLtr: true,
        title: 'يساوي (=)',
        meaning: 'تدلّ على تطابق القيمتين تماماً في المقدار والكمية.',
        example: '4 = 4 أو 300 = 300',
      },
    ],
    learnUsage: {
      steps: [
        'عدّ خانات كل عدد أولاً؛ فالعدد الأكثر خانات هو الأكبر دائماً.',
        'عند تساوي الخانات، قارن من اليسار خانةً بخانة حتى تجد أول رقمين مختلفين فتتجه الفتحة نحو الأكبر (>).',
        'رتّب الأعداد وفق النتيجة من الأصغر للأكبر (تصاعدياً) أو من الأكبر للأصغر (تنازلياً).',
      ],
      examples: [
        {
          label: '١) اختلاف عدد الخانات:',
          detail: 'نقارن 1,000 و 999 ← الأول 4 خانات والثاني 3 خانات، إذن 1,000 > 999.',
        },
        {
          label: '٢) تساوي الخانات:',
          detail: 'نقارن 4,509 و 4,095 ← الألوف متساوية (4)، وفي المئات 5 > 0، إذن 4,509 > 4,095.',
        },
        {
          label: '٣) الترتيب التصاعدي:',
          detail: 'لترتيب 320 و 295 و 308 ← المئات 2 أصغر من 3، ثم 0 أصغر من 2 في العشرات، إذن 295 < 308 < 320.',
        },
      ],
    },
    benefit: 'تقارن الأسعار والدرجات وترتّب الأعداد بنظرة سريعة دون إعادة عدّ.',
  },
  {
    title: 'القيمة المكانية',
    understandIdea: {
      explanation:
        'قيمة الرقم تتحدد بموقعه في العدد (آحاد، عشرات، مئات، ألوف)، وتكبر قيمته 10 مرات كلما انتقل خانةً نحو اليسار.',
      visualKind: 'place-value-chart',
    },
    symbols: [
      {
        symbol: 'الآحاد',
        title: 'خانة الآحاد (الخانة 1 يميناً)',
        meaning: 'أول خانة من اليمين، ويحتفظ فيها الرقم بقيمته نفسها دون زيادة.',
        example: 'في 3,648 ← الرقم 8 يساوي 8',
      },
      {
        symbol: 'العشرات',
        title: 'خانة العشرات (الخانة 2)',
        meaning: 'ثاني خانة من اليمين، وكل وحدة فيها تعادل 10 وحدات من الآحاد.',
        example: 'في 3,648 ← الرقم 4 يساوي 40',
      },
      {
        symbol: 'المئات والألوف',
        title: 'خانتا المئات (3) والألوف (4)',
        meaning: 'الخانة الثالثة للمئات والرابعة للألوف؛ تكبر القيمة 10 مرات مع كل خطوة نحو اليسار.',
        example: 'في 3,648 ← 6 يساوي 600 و 3 يساوي 3,000',
      },
      {
        symbol: '0',
        isLtr: true,
        title: 'الصفر (حافظ الخانة)',
        meaning: 'يحجز الخانة الخالية في وسط العدد حتى تبقى بقية الأرقام في مواقعها الصحيحة.',
        example: 'في 205 يحفظ الصفر خانة العشرات الخالية',
      },
    ],
    learnUsage: {
      steps: [
        'سمِّ الخانات بدءاً من اليمين بالترتيب: آحاد، ثم عشرات، ثم مئات، ثم ألوف.',
        'حدّد وزن كل رقم بحسب موقع خانته (تكبر القيمة 10 مرات مع كل خطوة نحو اليسار).',
        'ضع 0 في أي خانة خالية ليحفظ مواقع الأرقام المجاورة.',
      ],
      examples: [
        {
          label: '١) تغيّر القيمة بالموقع:',
          detail: 'الرقم 5 في 15 يقع في الآحاد (= 5)، وفي 50 في العشرات (= 50)، وفي 500 في المئات (= 500).',
        },
        {
          label: '٢) تحديد وزن خانة:',
          detail: 'في 3,648 ← نعدّ من اليمين: 8 آحاد، 4 عشرات، و6 في الخانة الثالثة (المئات)، إذن قيمته = 600.',
        },
        {
          label: '٣) حفظ الخانة الخالية:',
          detail: 'في 205 ← الآحاد 5 والمئات 2 وخانة العشرات خالية، فنضع 0 في الوسط كي لا يلتبس بـ 25.',
        },
      ],
    },
    benefit: 'تفهم وزن كل رقم بدقة وتميّز فوراً بين أعداد متشابهة مثل 25 و205 و2,050.',
  },
  {
    title: 'قراءة الأعداد وكتابتها',
    understandIdea: {
      explanation:
        'قراءة العدد نطقُه من اليسار بذكر اسم كل منزلة، وكتابته وضعُ كل رقم في خانته الصحيحة مع حفظ الخانة غير المنطوقة بالصفر (0).',
      visualKind: 'reading-groups',
    },
    symbols: [
      {
        symbol: ',',
        isLtr: true,
        title: 'فاصلة الألوف (,)',
        meaning: 'تُوضع بعد كل ثلاث خانات من اليمين لتفصل مجموعة الألوف وتسهّل قراءة العدد.',
        example: '4,572 ← نفصل 4 (آلاف) عن 572',
      },
      {
        symbol: '0',
        isLtr: true,
        title: 'صفر الكتابة الحافظ',
        meaning: 'نكتبه في أي منزلة لم تُنطق عند سماع العدد حتى تحافظ بقية الأرقام على خاناتها.',
        example: '«ألفان وخمسة» ← المئات والعشرات 0، فيُكتب 2,005',
      },
      {
        symbol: 'من اليسار ← لليمين',
        title: 'اتجاه قراءة العدد وكتابته',
        meaning: 'نبدأ نطق العدد وكتابته من المنزلة الأكبر في اليسار (الألوف) وصولاً إلى اليمين.',
        example: '4,572 ← أربعة آلاف ثم خمسمائة واثنان وسبعون',
      },
    ],
    learnUsage: {
      steps: [
        'قسّم العدد من اليمين إلى مجموعات من ثلاث خانات بفاصلة الألوف (,).',
        'اقرأ من اليسار إلى اليمين: انطق مجموعة الألوف أولاً، ثم المئات، فالآحاد والعشرات.',
        'عند كتابة عدد مسموع، املأ الخانات من اليسار وضع 0 في كل خانة لم تُذكر.',
      ],
      examples: [
        {
          label: '١) قراءة عدد كامل:',
          detail: '4,572 ← نفصل 4 (ألوف) و 572، ونقرأ من اليسار: أربعة آلاف وخمسمائة واثنان وسبعون.',
        },
        {
          label: '٢) كتابة مع خانات خالية:',
          detail: '«ألفان وخمسة» ← الألوف 2، والمئات والعشرات لم تُذكرا فنضع 0، والآحاد 5: يُكتب 2,005.',
        },
        {
          label: '٣) قراءة عدد بصفر أوسط:',
          detail: '3,040 ← الألوف 3 والمئات 0 (لا تُنطق) والعشرات والآحاد 40: يُقرأ ثلاثة آلاف وأربعون.',
        },
      ],
    },
    benefit: 'تقرأ الأعداد الكبيرة وتكتبها بدقة في الفواتير والعدادات والبيانات اليومية.',
  },
  {
    title: 'التقريب',
    understandIdea: {
      explanation:
        'التقريب (≈) استبدال العدد بأقرب عدد بسيط ينتهي بأصفار (لأقرب عشرة أو مئة أو ألف) لتسهيل التقدير السريع.',
      visualKind: 'rounding-line',
    },
    symbols: [
      {
        symbol: '≈',
        isLtr: true,
        title: 'يساوي تقريباً (≈)',
        meaning: 'تعني أن الناتج قيمة قريبة ومبسّطة للعدد الأصلي وليست مطابقة له تماماً.',
        example: '248 لأقرب عشرة ≈ 250',
      },
      {
        symbol: '0–4',
        isLtr: true,
        title: 'أرقام التثبيت (من 0 إلى 4)',
        meaning: 'إذا كان الرقم على يمين منزلة التقريب بين 0 و 4، تبقى المنزلة كما هي وتتحوّل الخانات يمينها لأصفار.',
        example: '248 لأقرب مئة: أمام 2 يوجد 4 ← تبقى 2 فتصبح ≈ 200',
      },
      {
        symbol: '5–9',
        isLtr: true,
        title: 'أرقام الرفع (من 5 إلى 9)',
        meaning: 'إذا كان الرقم على يمين منزلة التقريب بين 5 و 9، نرفع المنزلة 1 ونحوّل ما يمينها لأصفار.',
        example: '248 لأقرب عشرة: أمام 4 يوجد 8 ← ترتفع إلى 5 فتصبح ≈ 250',
      },
    ],
    learnUsage: {
      steps: [
        'حدّد منزلة التقريب المطلوبة، ثم انظر إلى الرقم المجاور لها مباشرة على اليمين.',
        'إذا كان الرقم المجاور بين 0 و 4 تبقى منزلة التقريب كما هي، وإذا كان بين 5 و 9 نزيدها بمقدار 1.',
        'حوّل جميع الخانات الواقعة على يمين منزلة التقريب إلى أصفار واكتب الناتج مع (≈).',
      ],
      examples: [
        {
          label: '١) رفع المنزلة (5 فأكثر):',
          detail: '248 لأقرب عشرة ← العشرات 4 وعلى يمينها 8 (من 5–9)، فترتفع إلى 5 ونصفر الآحاد: ≈ 250.',
        },
        {
          label: '٢) تثبيت المنزلة (0 إلى 4):',
          detail: '248 لأقرب مئة ← المئات 2 وعلى يمينها 4 (من 0–4)، فتبقى 2 ونصفر الباقي: ≈ 200.',
        },
        {
          label: '٣) حالة المنتصف (5):',
          detail: '3,500 لأقرب ألف ← الألوف 3 وعلى يمينها 5 (من 5–9)، فترتفع إلى 4 ونصفر الباقي: ≈ 4,000.',
        },
      ],
    },
    benefit: 'تقدّر المبالغ والأعداد ذهنياً وتتحقق فوراً من معقولية أي رقم.',
  },
];

function buildFallbackTopics(lesson: LessonData): ConceptTopicContent[] {
  const titles = lesson.hookSummary
    .replace(/[.،؛]+$/g, '')
    .split('،')
    .map((part) => part.trim())
    .filter(Boolean);

  const fallbackSymbols: ConceptSymbolEntry[] = lesson.symbolGlossary.map((entry) => ({
    symbol: entry.symbol,
    title: entry.symbol,
    meaning: entry.humanMeaning,
  }));

  return titles.map((title, idx) => ({
    title,
    understandIdea: {
      explanation: lesson.simpleDefinition,
    },
    symbols: fallbackSymbols,
    learnUsage: {
      steps:
        lesson.workedExample.steps.length > 0
          ? lesson.workedExample.steps
          : [lesson.mechanismPoints[idx] ?? lesson.mechanismPoints[0] ?? lesson.simpleDefinition],
      examples: [
        {
          label: 'مثال:',
          detail: `${lesson.workedExample.problem} ← ${lesson.workedExample.finalAnswer}`,
        },
      ],
    },
    benefit:
      lesson.applications[idx % Math.max(1, lesson.applications.length)]?.explanation ??
      lesson.twoLineSolution,
  }));
}

function TopicEmblem({ index, isSelected }: { index: number; isSelected: boolean }) {
  const variant = index % 5;
  const badgePalette = [
    isSelected
      ? 'border-violet-500 bg-violet-100 text-violet-800'
      : 'border-violet-200 bg-violet-50 text-violet-700',
    isSelected
      ? 'border-amber-500 bg-amber-100 text-amber-800'
      : 'border-amber-200 bg-amber-50 text-amber-700',
    isSelected
      ? 'border-teal-600 bg-teal-100 text-teal-800'
      : 'border-teal-200 bg-teal-50 text-teal-700',
    isSelected
      ? 'border-sky-500 bg-sky-100 text-sky-800'
      : 'border-sky-200 bg-sky-50 text-sky-700',
    isSelected
      ? 'border-rose-500 bg-rose-100 text-rose-800'
      : 'border-rose-200 bg-rose-50 text-rose-700',
  ][variant];

  return (
    <span
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border p-1 transition-colors ${badgePalette}`}
      aria-hidden="true"
    >
      {variant === 0 && (
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        >
          <circle cx="8" cy="8" r="2.2" fill="currentColor" fillOpacity="0.22" />
          <circle cx="16" cy="8" r="2.2" fill="currentColor" fillOpacity="0.22" />
          <circle cx="8" cy="16" r="2.2" fill="currentColor" fillOpacity="0.22" />
          <circle cx="16" cy="16" r="2.2" fill="currentColor" fillOpacity="0.22" />
        </svg>
      )}
      {variant === 1 && (
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4.5" y="13" width="3.5" height="6" rx="0.8" fill="currentColor" fillOpacity="0.18" />
          <rect x="10.25" y="9" width="3.5" height="10" rx="0.8" fill="currentColor" fillOpacity="0.22" />
          <rect x="16" y="5" width="3.5" height="14" rx="0.8" fill="currentColor" fillOpacity="0.28" />
        </svg>
      )}
      {variant === 2 && (
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <rect x="3.5" y="6" width="9" height="9" rx="1" fill="currentColor" fillOpacity="0.16" />
          <line x1="8" y1="6" x2="8" y2="15" strokeOpacity="0.6" />
          <line x1="3.5" y1="10.5" x2="12.5" y2="10.5" strokeOpacity="0.6" />
          <rect x="14.5" y="6" width="2.8" height="12" rx="0.6" fill="currentColor" fillOpacity="0.22" />
          <rect x="19" y="14.5" width="2.8" height="3.5" rx="0.5" fill="currentColor" fillOpacity="0.3" />
        </svg>
      )}
      {variant === 3 && (
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="4.5" width="14" height="15" rx="2" fill="currentColor" fillOpacity="0.12" />
          <line x1="8.5" y1="9.5" x2="15.5" y2="9.5" />
          <line x1="8.5" y1="13" x2="15.5" y2="13" />
          <line x1="10.5" y1="16.5" x2="15.5" y2="16.5" />
        </svg>
      )}
      {variant === 4 && (
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="4" y1="16.5" x2="20" y2="16.5" />
          <path d="M6.5 14C8.5 8.5 14 7.5 17 12" />
          <polyline points="14.5,12.2 17.5,12.4 17.3,9.4" />
          <circle cx="6.5" cy="16.5" r="1.5" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}

function TopicVisualAid({
  kind,
  notation,
}: {
  kind: VisualAidKind;
  notation: NotationMode;
}) {
  if (kind === 'quantity-dots') {
    return (
      <div className="rounded-lg border border-violet-200/80 bg-violet-50/45 p-2">
        <svg
          viewBox="0 0 360 112"
          className="w-full h-auto max-h-[124px]"
          role="img"
          aria-label="رسم توضيحي لمعنى العدد والكمية من الصفر إلى حزمة العشرة"
        >
          {/* Left: Bundle of 10 */}
          <g>
            <rect
              x="14"
              y="12"
              width="104"
              height="68"
              rx="10"
              fill="#f5f3ff"
              stroke="#8b5cf6"
              strokeWidth="1.6"
            />
            {[0, 1, 2, 3, 4].map((col) => (
              <g key={`top-${col}`}>
                <rect
                  x={26 + col * 17}
                  y="24"
                  width="12"
                  height="12"
                  rx="2.5"
                  fill="#7c3aed"
                  fillOpacity="0.82"
                />
                <rect
                  x={26 + col * 17}
                  y="41"
                  width="12"
                  height="12"
                  rx="2.5"
                  fill="#7c3aed"
                  fillOpacity="0.82"
                />
              </g>
            ))}
            <text
              x="66"
              y="69"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#4c1d95"
            >
              {formatMathText('حزمة عشرة = 10', notation)}
            </text>
          </g>

          {/* Middle: 4 counted units */}
          <g>
            <rect
              x="130"
              y="12"
              width="104"
              height="68"
              rx="10"
              fill="#ffffff"
              stroke="#a78bfa"
              strokeWidth="1.5"
            />
            {[0, 1, 2, 3].map((idx) => (
              <g key={`unit-${idx}`}>
                <circle
                  cx={149 + idx * 22}
                  cy="37"
                  r="8"
                  fill="#ddd6fe"
                  stroke="#6d28d9"
                  strokeWidth="1.5"
                />
                <text
                  x={149 + idx * 22}
                  y="40.5"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#4c1d95"
                >
                  {formatMathText(String(idx + 1), notation)}
                </text>
              </g>
            ))}
            <text
              x="182"
              y="69"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#4c1d95"
            >
              {formatMathText('٤ عناصر = 4', notation)}
            </text>
          </g>

          {/* Right: Empty box (0) */}
          <g>
            <rect
              x="246"
              y="12"
              width="100"
              height="68"
              rx="10"
              fill="#fafafa"
              stroke="#94a3b8"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <text
              x="296"
              y="44"
              textAnchor="middle"
              fontSize="18"
              fontWeight="700"
              fill="#64748b"
            >
              {formatMathText('0', notation)}
            </text>
            <text
              x="296"
              y="69"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              خالية
            </text>
          </g>

          <text x="180" y="100" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#5b21b6">
            {formatMathText('الرموز الأساسية: 0، 1، 2، 3، 4، 5، 6، 7، 8، 9', notation)}
          </text>
        </svg>
      </div>
    );
  }

  if (kind === 'compare-steps') {
    return (
      <div className="rounded-lg border border-amber-200/80 bg-amber-50/45 p-2">
        <svg
          viewBox="0 0 360 130"
          className="w-full h-auto max-h-[140px]"
          role="img"
          aria-label="رسم توضيحي لمقارنة الأعداد وترتيبها تصاعدياً"
        >
          {/* Top Comparison Bars: 4,509 > 4,095 */}
          <rect x="12" y="10" width="336" height="58" rx="9" fill="#ffffff" stroke="#fde68a" strokeWidth="1.3" />
          {/* Left number bar (4,509 - taller hundreds) */}
          <rect x="26" y="22" width="122" height="22" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          <rect x="30" y="25" width="34" height="16" rx="4" fill="#f59e0b" fillOpacity="0.28" />
          <text x="87" y="37" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#78350f">
            {formatMathText('4,509', notation)}
          </text>
          <text x="87" y="59" textAnchor="middle" fontSize="10" fontWeight="600" fill="#92400e">
            {formatMathText('المئات: 5', notation)}
          </text>

          {/* > Open Mouth Symbol */}
          <path
            d="M167 24 L193 33 L167 42"
            fill="none"
            stroke="#b45309"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right number bar (4,095 - 0 in hundreds) */}
          <rect x="212" y="25" width="122" height="16" rx="6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
          <text x="273" y="37" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#334155">
            {formatMathText('4,095', notation)}
          </text>
          <text x="273" y="59" textAnchor="middle" fontSize="10" fontWeight="600" fill="#64748b">
            {formatMathText('المئات: 0', notation)}
          </text>

          {/* Bottom Ascending Steps: 295 < 308 < 320 */}
          <rect x="34" y="100" width="76" height="20" rx="5" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.3" />
          <text x="72" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
            {formatMathText('295', notation)}
          </text>

          <rect x="142" y="90" width="76" height="30" rx="5" fill="#fde68a" stroke="#d97706" strokeWidth="1.3" />
          <text x="180" y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
            {formatMathText('308', notation)}
          </text>

          <rect x="250" y="79" width="76" height="41" rx="5" fill="#fcd34d" stroke="#b45309" strokeWidth="1.4" />
          <text x="288" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
            {formatMathText('320', notation)}
          </text>

          <text x="126" y="112" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b45309">
            {'<'}
          </text>
          <text x="234" y="106" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b45309">
            {'<'}
          </text>
          <text x="64" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">
            ترتيب تصاعدي ↗
          </text>
        </svg>
      </div>
    );
  }

  if (kind === 'place-value-chart') {
    return (
      <div className="rounded-lg border border-sky-200/80 bg-sky-50/40 p-2" dir="ltr">
        <svg
          viewBox="0 0 360 144"
          className="w-full h-auto max-h-[154px]"
          role="img"
          aria-label="مخطط القيمة المكانية ومجسمات الخانات للعدد 3,648"
        >
          {/* x10 left arrows at top */}
          {[
            { x1: 294, x2: 238, mid: 266 },
            { x1: 204, x2: 148, mid: 176 },
            { x1: 114, x2: 58, mid: 86 },
          ].map((arr, idx) => (
            <g key={`arrow-${idx}`}>
              <path
                d={`M ${arr.x1} 17 Q ${arr.mid} 4 ${arr.x2} 17`}
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.5"
              />
              <polyline
                points={`${arr.x2 + 4},13 ${arr.x2},17 ${arr.x2 + 5},19`}
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text x={arr.mid} y="10" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0369a1">
                {formatMathText('10 أضعاف', notation)}
              </text>
            </g>
          ))}

          {/* Column 1: Thousands (3) */}
          <g>
            <rect x="14" y="24" width="76" height="108" rx="8" fill="#f0f9ff" stroke="#7dd3fc" strokeWidth="1.4" />
            <text x="52" y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0c4a6e">
              ألوف
            </text>
            {[0, 1, 2].map((i) => (
              <g key={`k-${i}`} transform={`translate(${24 + i * 19}, 47)`}>
                <rect x="0" y="4" width="14" height="14" rx="2" fill="#0284c7" fillOpacity="0.82" />
                <polygon points="0,4 4,0 18,0 14,4" fill="#38bdf8" />
                <polygon points="14,4 18,0 18,14 14,18" fill="#0369a1" />
              </g>
            ))}
            <text x="52" y="96" textAnchor="middle" fontSize="17" fontWeight="800" fill="#0c4a6e">
              {formatMathText('3', notation)}
            </text>
            <text x="52" y="118" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369a1">
              {formatMathText('3,000', notation)}
            </text>
          </g>

          {/* Column 2: Hundreds (6) */}
          <g>
            <rect x="100" y="24" width="76" height="108" rx="8" fill="#ecfdf5" stroke="#6ee7b7" strokeWidth="1.4" />
            <text x="138" y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#064e3b">
              مئات
            </text>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={`h-${i}`}
                x={116 + (i % 3) * 16}
                y={46 + Math.floor(i / 3) * 15}
                width="12"
                height="12"
                rx="1.5"
                fill="#10b981"
                fillOpacity="0.82"
                stroke="#047857"
                strokeWidth="0.8"
              />
            ))}
            <text x="138" y="96" textAnchor="middle" fontSize="17" fontWeight="800" fill="#064e3b">
              {formatMathText('6', notation)}
            </text>
            <text x="138" y="118" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#047857">
              {formatMathText('600', notation)}
            </text>
          </g>

          {/* Column 3: Tens (4) */}
          <g>
            <rect x="186" y="24" width="76" height="108" rx="8" fill="#fff7ed" stroke="#fdba74" strokeWidth="1.4" />
            <text x="224" y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#7c2d12">
              عشرات
            </text>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={`t-${i}`}
                x={203 + i * 11}
                y="46"
                width="6.5"
                height="28"
                rx="1.5"
                fill="#f97316"
                fillOpacity="0.85"
              />
            ))}
            <text x="224" y="96" textAnchor="middle" fontSize="17" fontWeight="800" fill="#7c2d12">
              {formatMathText('4', notation)}
            </text>
            <text x="224" y="118" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#c2410c">
              {formatMathText('40', notation)}
            </text>
          </g>

          {/* Column 4: Ones (8) */}
          <g>
            <rect x="272" y="24" width="74" height="108" rx="8" fill="#f5f3ff" stroke="#c4b5fd" strokeWidth="1.4" />
            <text x="309" y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#4c1d95">
              آحاد
            </text>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect
                key={`o-${i}`}
                x={287 + (i % 4) * 12}
                y={49 + Math.floor(i / 4) * 12}
                width="8"
                height="8"
                rx="1.5"
                fill="#8b5cf6"
                fillOpacity="0.85"
              />
            ))}
            <text x="309" y="96" textAnchor="middle" fontSize="17" fontWeight="800" fill="#4c1d95">
              {formatMathText('8', notation)}
            </text>
            <text x="309" y="118" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6d28d9">
              {formatMathText('8', notation)}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'reading-groups') {
    return (
      <div className="rounded-lg border border-sky-200/80 bg-sky-50/40 p-2">
        <svg
          viewBox="0 0 360 132"
          className="w-full h-auto max-h-[142px]"
          role="img"
          aria-label="رسم توضيحي لتقسيم العدد 4,572 إلى مجموعات للقراءة وحفظ الخانة بالصفر في 2,005"
        >
          {/* Reading direction arrow */}
          <line x1="76" y1="15" x2="256" y2="15" stroke="#0369a1" strokeWidth="1.6" />
          <polyline
            points="250,11 258,15 250,19"
            fill="none"
            stroke="#0369a1"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="166" y="11" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369a1">
            نقرأ من اليسار إلى اليمين
          </text>

          {/* Left group: 4 */}
          <rect x="24" y="24" width="102" height="54" rx="8" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.6" />
          <text x="75" y="49" textAnchor="middle" fontSize="18" fontWeight="800" fill="#0c4a6e">
            {formatMathText('4', notation)}
          </text>
          <text x="75" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369a1">
            أربعة آلاف
          </text>

          {/* Comma separator */}
          <text x="142" y="54" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f766e">
            ,
          </text>

          {/* Right group: 572 */}
          <rect x="158" y="24" width="178" height="54" rx="8" fill="#f0fdfa" stroke="#2dd4bf" strokeWidth="1.6" />
          <text x="247" y="49" textAnchor="middle" fontSize="18" fontWeight="800" fill="#134e4a">
            {formatMathText('5 7 2', notation)}
          </text>
          <text x="247" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f766e">
            وخمسمائة واثنان وسبعون
          </text>

          {/* Bottom placeholder demo: 2,005 */}
          <rect x="24" y="90" width="312" height="32" rx="7" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="86" y="110" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1e293b">
            {formatMathText('ألفان وخمسة:', notation)}
          </text>
          {[
            { val: '2', x: 162, zero: false },
            { val: '0', x: 204, zero: true },
            { val: '0', x: 240, zero: true },
            { val: '5', x: 276, zero: false },
          ].map((slot, i) => (
            <g key={`slot-${i}`}>
              <rect
                x={slot.x}
                y="95"
                width="28"
                height="22"
                rx="4"
                fill={slot.zero ? '#fef3c7' : '#f1f5f9'}
                stroke={slot.zero ? '#f59e0b' : '#94a3b8'}
                strokeWidth="1.2"
                strokeDasharray={slot.zero ? '3 2' : undefined}
              />
              <text
                x={slot.x + 14}
                y="110"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={slot.zero ? '#b45309' : '#0f172a'}
              >
                {formatMathText(slot.val, notation)}
              </text>
            </g>
          ))}
          <text x="197" y="110" textAnchor="middle" fontSize="14" fontWeight="700" fill="#64748b">
            ,
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-rose-200/80 bg-rose-50/40 p-2" dir="ltr">
      <svg
        viewBox="0 0 360 128"
        className="w-full h-auto max-h-[138px]"
        role="img"
        aria-label="خط الأعداد لتوضيح تقريب العدد 248 إلى 250 لأقرب عشرة"
      >
        {/* Left/Right Threshold Zones */}
        <rect x="26" y="16" width="154" height="22" rx="6" fill="#f1f5f9" />
        <text x="103" y="30.5" textAnchor="middle" direction="rtl" fontSize="10" fontWeight="700" fill="#475569">
          {formatMathText('من 0 إلى 4: تبقى كما هي', notation)}
        </text>

        <rect x="184" y="16" width="150" height="22" rx="6" fill="#ffe4e6" />
        <text x="259" y="30.5" textAnchor="middle" direction="rtl" fontSize="10" fontWeight="700" fill="#9f1239">
          {formatMathText('من 5 إلى 9: ترتفع 1', notation)}
        </text>

        {/* Main Number Line 240..250 */}
        <line x1="26" y1="86" x2="334" y2="86" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />

        {/* Midpoint dashed guide at 245 (x = 180) */}
        <line x1="180" y1="44" x2="180" y2="94" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="3 3" />

        {/* Ticks 240..250 */}
        {Array.from({ length: 11 }, (_, i) => {
          const x = 26 + i * 30.8;
          const val = 240 + i;
          const isEndpoint = i === 0 || i === 10;
          const isMid = i === 5;
          const isTarget = i === 8;
          return (
            <g key={val}>
              <line
                x1={x}
                y1={isEndpoint || isMid ? 78 : 81}
                x2={x}
                y2={isEndpoint || isMid ? 94 : 91}
                stroke={isTarget ? '#e11d48' : isEndpoint ? '#0f172a' : '#64748b'}
                strokeWidth={isEndpoint || isTarget ? 2.2 : 1.3}
              />
              {(isEndpoint || isMid || isTarget) && (
                <text
                  x={x}
                  y="110"
                  textAnchor="middle"
                  fontSize={isEndpoint || isTarget ? '11.5' : '10'}
                  fontWeight={isEndpoint || isTarget ? '800' : '700'}
                  fill={isTarget ? '#be123c' : '#1e293b'}
                >
                  {formatMathText(String(val), notation)}
                </text>
              )}
            </g>
          );
        })}

        {/* Curved rounding arc from 248 (x=272.4) to 250 (x=334) */}
        <path
          d="M 272.4 76 Q 303 46 331 74"
          fill="none"
          stroke="#e11d48"
          strokeWidth="2.2"
        />
        <polyline
          points="325,74 332,75 330,68"
          fill="none"
          stroke="#e11d48"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="272.4" cy="86" r="5" fill="#e11d48" />
        <circle cx="334" cy="86" r="4.5" fill="#0f766e" />

        <text x="303" y="54" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#9f1239">
          {formatMathText('≈ 250', notation)}
        </text>
      </svg>
    </div>
  );
}

type BlockTone = 'blue' | 'violet' | 'amber' | 'emerald';

const BLOCK_TONE_STYLES: Record<
  BlockTone,
  {
    divider: string;
    btn: string;
    counter: string;
    card: string;
    angle: string;
    navDivider: string;
    navBtn: string;
  }
> = {
  blue: {
    divider: 'border-blue-100',
    btn: 'border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100',
    counter: 'text-blue-900',
    card: 'border-blue-200/80 bg-blue-50/45',
    angle: 'text-blue-900',
    navDivider: 'border-blue-100',
    navBtn: 'border-blue-200 text-blue-900 hover:bg-blue-50',
  },
  violet: {
    divider: 'border-violet-100',
    btn: 'border-violet-300 bg-violet-50 text-violet-900 hover:bg-violet-100',
    counter: 'text-violet-900',
    card: 'border-violet-200/80 bg-violet-50/45',
    angle: 'text-violet-950',
    navDivider: 'border-violet-100',
    navBtn: 'border-violet-200 text-violet-900 hover:bg-violet-50',
  },
  amber: {
    divider: 'border-amber-100',
    btn: 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100',
    counter: 'text-amber-900',
    card: 'border-amber-200/80 bg-amber-50/45',
    angle: 'text-amber-950',
    navDivider: 'border-amber-100',
    navBtn: 'border-amber-200 text-amber-900 hover:bg-amber-50',
  },
  emerald: {
    divider: 'border-emerald-100',
    btn: 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
    counter: 'text-emerald-900',
    card: 'border-emerald-200/80 bg-emerald-50/45',
    angle: 'text-emerald-950',
    navDivider: 'border-emerald-100',
    navBtn: 'border-emerald-200 text-emerald-900 hover:bg-emerald-50',
  },
};

function BlockClarifier({
  tone,
  notation,
  clarifications,
  activeIdx,
  isLoading,
  onGenerate,
  onStep,
}: {
  tone: BlockTone;
  notation: NotationMode;
  clarifications: ClarifyExplanationItem[];
  activeIdx: number;
  isLoading: boolean;
  onGenerate: () => void;
  onStep: (delta: number) => void;
}) {
  const styles = BLOCK_TONE_STYLES[tone];
  const isLimitReached = clarifications.length >= MAX_CLARIFY_ATTEMPTS;
  const currentClarification = clarifications[activeIdx];

  return (
    <div className={`border-t ${styles.divider} pt-2 space-y-2`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isLimitReached || isLoading}
          className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors sm:text-xs ${
            isLimitReached
              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : `${styles.btn} cursor-pointer`
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{isLoading ? 'جاري التوضيح...' : 'لم أفهم، وضّح أكثر'}</span>
        </button>

        {clarifications.length > 0 && (
          <span className={`text-[11px] font-bold tabular-nums ${styles.counter}`}>
            {formatMathText(`شرح ${activeIdx + 1} من ${MAX_CLARIFY_ATTEMPTS}`, notation)}
          </span>
        )}
      </div>

      {currentClarification && (
        <div className={`rounded-lg border ${styles.card} p-2.5 space-y-2`}>
          <div className="space-y-1">
            <div className={`text-[11px] font-bold ${styles.angle}`}>
              {formatMathText(currentClarification.angle, notation)}
            </div>
            <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
              {formatMathText(currentClarification.explanation, notation)}
            </p>
          </div>

          <div className={`flex items-center justify-between gap-2 border-t ${styles.navDivider} pt-2`}>
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={() => onStep(-1)}
              className={`min-h-[32px] inline-flex items-center gap-1 rounded-md border bg-white px-2.5 py-1 text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${styles.navBtn}`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
              <span>السابق</span>
            </button>

            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
              {formatMathText(`${activeIdx + 1} / ${clarifications.length}`, notation)}
            </span>

            <button
              type="button"
              disabled={activeIdx >= clarifications.length - 1}
              onClick={() => onStep(1)}
              className={`min-h-[32px] inline-flex items-center gap-1 rounded-md border bg-white px-2.5 py-1 text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${styles.navBtn}`}
            >
              <span>التالي</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {isLimitReached && (
        <p className="rounded-md border border-amber-200 bg-amber-50/75 px-2.5 py-2 text-[11px] font-medium leading-relaxed text-amber-950">
          {formatMathText(
            'وصلت إلى الحد الأقصى (10 محاولات) لهذه الفقرة. يمكنك مراجعة الشروحات السابقة عبر زر «السابق».',
            notation
          )}
        </p>
      )}
    </div>
  );
}

export function ConceptSkillsAccordion({
  lesson,
  notation,
}: {
  lesson: LessonData;
  notation: NotationMode;
}) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [selectedSymbolByTopic, setSelectedSymbolByTopic] = useState<Record<number, number | null>>({});
  const [clarificationsByBlock, setClarificationsByBlock] = useState<
    Record<string, ClarifyExplanationItem[]>
  >({});
  const [activeClarifyIdxByBlock, setActiveClarifyIdxByBlock] = useState<Record<string, number>>({});
  const [loadingBlockKey, setLoadingBlockKey] = useState<string | null>(null);

  const topics = lesson.id === 1 ? LESSON_1_TOPICS : buildFallbackTopics(lesson);

  async function handleClarifyBlock(
    topicIdx: number,
    blockId: ConceptBlockId,
    blockTitle: string,
    blockContent: string,
    topic: ConceptTopicContent
  ) {
    const blockKey = `${topicIdx}-${blockId}`;
    const existing = clarificationsByBlock[blockKey] ?? [];
    if (existing.length >= MAX_CLARIFY_ATTEMPTS || loadingBlockKey === blockKey) {
      return;
    }

    const attemptIdx = existing.length;
    setLoadingBlockKey(blockKey);

    const curatedPool = LESSON_1_BLOCK_CLARIFICATIONS[topic.title]?.[blockId] ?? [];
    const fallbackItem: ClarifyExplanationItem = curatedPool[attemptIdx] ?? {
      angle: `توضيح مبسط (${attemptIdx + 1}):`,
      explanation: blockContent,
    };

    let nextItem: ClarifyExplanationItem = fallbackItem;

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'clarify-concept',
          lessonTitle: lesson.title,
          topicTitle: topic.title,
          blockTitle,
          blockContent,
          syllabusScope: lesson.hookSummary,
          coreIdea: topic.understandIdea.explanation,
          previousExplanations: existing.map((item) => item.explanation),
          attemptNumber: attemptIdx + 1,
          notation,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (
          !data.fallback &&
          data.item &&
          typeof data.item.angle === 'string' &&
          typeof data.item.explanation === 'string' &&
          data.item.explanation.trim().length > 0
        ) {
          nextItem = {
            angle: data.item.angle.trim(),
            explanation: data.item.explanation.trim(),
          };
        }
      }
    } catch {
      // Seamless local grounded fallback
    } finally {
      setClarificationsByBlock((prev) => {
        const list = prev[blockKey] ?? [];
        if (list.length >= MAX_CLARIFY_ATTEMPTS) return prev;
        return {
          ...prev,
          [blockKey]: [...list, nextItem],
        };
      });
      setActiveClarifyIdxByBlock((prev) => ({
        ...prev,
        [blockKey]: attemptIdx,
      }));
      setLoadingBlockKey((curr) => (curr === blockKey ? null : curr));
    }
  }

  function stepClarification(blockKey: string, delta: number) {
    const list = clarificationsByBlock[blockKey] ?? [];
    if (list.length === 0) return;
    setActiveClarifyIdxByBlock((prev) => {
      const curr = prev[blockKey] ?? list.length - 1;
      const next = Math.max(0, Math.min(list.length - 1, curr + delta));
      return { ...prev, [blockKey]: next };
    });
  }

  function getBlockState(topicIdx: number, blockId: ConceptBlockId) {
    const blockKey = `${topicIdx}-${blockId}`;
    const list = clarificationsByBlock[blockKey] ?? [];
    const activeIdx = Math.max(
      0,
      Math.min(list.length - 1, activeClarifyIdxByBlock[blockKey] ?? list.length - 1)
    );
    return {
      blockKey,
      list,
      activeIdx,
      isLoading: loadingBlockKey === blockKey,
    };
  }

  return (
    <div
      className="rounded-xl border border-teal-200 border-r-4 border-r-teal-600 bg-teal-50/60 p-3.5 sm:p-4 space-y-3 text-right"
      dir="rtl"
    >
      <h3 className="font-display text-base font-extrabold tracking-tight text-teal-950 sm:text-lg">
        بناء المفاهيم والمهارات الرياضية
      </h3>

      <div className="flex flex-col gap-2">
        {topics.map((topic, idx) => {
          const isExpanded = expandedIdx === idx;
          const selectedSymbolIdx = selectedSymbolByTopic[idx] ?? null;
          const activeSymbol =
            selectedSymbolIdx !== null ? topic.symbols[selectedSymbolIdx] ?? null : null;

          const understandState = getBlockState(idx, 'understand');
          const symbolsState = getBlockState(idx, 'symbols');
          const usageState = getBlockState(idx, 'usage');
          const benefitState = getBlockState(idx, 'benefit');

          const symbolsSummary = topic.symbols
            .map((item) => `${item.symbol} (${item.title}): ${item.meaning}`)
            .join(' ');
          const usageSummary = `${topic.learnUsage.steps.join(' ')} ${topic.learnUsage.examples
            .map((e) => `${e.label} ${e.detail}`)
            .join(' ')}`;

          return (
            <div
              key={topic.title}
              className={`overflow-hidden rounded-lg border border-r-[3px] transition-colors ${
                isExpanded
                  ? 'border-teal-600 border-r-teal-700 bg-white shadow-xs'
                  : 'border-teal-200/90 border-r-teal-500 bg-white hover:border-teal-400'
              }`}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                className={`min-h-[44px] w-full flex items-center justify-between gap-2.5 px-3 py-2 text-right text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  isExpanded
                    ? 'bg-teal-100/75 text-teal-950'
                    : 'text-slate-800 hover:bg-teal-50/70'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <TopicEmblem index={idx} isSelected={isExpanded} />
                  <span className="truncate">{formatMathText(topic.title, notation)}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180 text-teal-800' : 'text-teal-500'
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="border-t border-teal-100 bg-slate-50/70 p-3 space-y-2.5 sm:p-3.5">
                  {/* 1. افهم الفكرة */}
                  <div className="rounded-lg border border-blue-200/80 bg-white p-2.5 space-y-2.5 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-blue-950 sm:text-sm">
                      {formatMathText('١. افهم الفكرة', notation)}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                      {formatMathText(topic.understandIdea.explanation, notation)}
                    </p>
                    {topic.understandIdea.visualKind && (
                      <TopicVisualAid kind={topic.understandIdea.visualKind} notation={notation} />
                    )}
                    <BlockClarifier
                      tone="blue"
                      notation={notation}
                      clarifications={understandState.list}
                      activeIdx={understandState.activeIdx}
                      isLoading={understandState.isLoading}
                      onGenerate={() =>
                        handleClarifyBlock(
                          idx,
                          'understand',
                          '١. افهم الفكرة',
                          topic.understandIdea.explanation,
                          topic
                        )
                      }
                      onStep={(delta) => stepClarification(understandState.blockKey, delta)}
                    />
                  </div>

                  {/* 2. اضغط على الرمز وافهم معناه */}
                  <div className="rounded-lg border border-violet-200/80 bg-white p-2.5 space-y-2.5 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-violet-950 sm:text-sm">
                      {formatMathText('٢. اضغط على الرمز وافهم معناه', notation)}
                    </h4>

                    {topic.symbols.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {topic.symbols.map((item, symIdx) => {
                            const isSelected = selectedSymbolIdx === symIdx;
                            return (
                              <button
                                key={`${item.symbol}-${symIdx}`}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() =>
                                  setSelectedSymbolByTopic((prev) => ({
                                    ...prev,
                                    [idx]: isSelected ? null : symIdx,
                                  }))
                                }
                                className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer sm:text-sm ${
                                  isSelected
                                    ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                                    : 'border-violet-200 bg-violet-50/75 text-violet-950 hover:border-violet-400 hover:bg-violet-100/80'
                                }`}
                              >
                                <span dir={item.isLtr ? 'ltr' : 'rtl'} className="inline-block">
                                  {formatMathText(item.symbol, notation)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {activeSymbol ? (
                          <div className="rounded-lg border border-violet-200 bg-violet-50/55 p-2.5 space-y-1">
                            <div className="text-xs font-bold text-violet-950 sm:text-[13px]">
                              {formatMathText(activeSymbol.title, notation)}
                            </div>
                            <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                              {formatMathText(activeSymbol.meaning, notation)}
                            </p>
                            {activeSymbol.example && (
                              <div className="border-t border-violet-200/70 pt-1.5 text-[11px] font-medium text-violet-900 sm:text-xs">
                                <span className="font-bold">مثال: </span>
                                <span>{formatMathText(activeSymbol.example, notation)}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500 sm:text-xs">
                            اضغط على أي رمز أعلاه لعرض معناه ومثال توضيحي عليه.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600">
                        تتوضح رموز هذا المحور في الخطوات والأمثلة التالية.
                      </p>
                    )}

                    <BlockClarifier
                      tone="violet"
                      notation={notation}
                      clarifications={symbolsState.list}
                      activeIdx={symbolsState.activeIdx}
                      isLoading={symbolsState.isLoading}
                      onGenerate={() =>
                        handleClarifyBlock(
                          idx,
                          'symbols',
                          '٢. اضغط على الرمز وافهم معناه',
                          symbolsSummary,
                          topic
                        )
                      }
                      onStep={(delta) => stepClarification(symbolsState.blockKey, delta)}
                    />
                  </div>

                  {/* 3. تعلّم خطوة بخطوة */}
                  <div className="rounded-lg border border-amber-200/80 bg-white p-2.5 space-y-2.5 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-amber-950 sm:text-sm">
                      {formatMathText('٣. تعلّم خطوة بخطوة', notation)}
                    </h4>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-amber-900 sm:text-xs">
                        آلية العمل خطوة بخطوة:
                      </div>
                      <ol className="space-y-1 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                        {topic.learnUsage.steps.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-900 tabular-nums">
                              {formatMathText(String(sIdx + 1), notation)}
                            </span>
                            <span>{formatMathText(step, notation)}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="border-t border-amber-100 pt-2 space-y-1.5">
                      <div className="text-[11px] font-bold text-amber-900 sm:text-xs">
                        ثلاثة أمثلة محلولة:
                      </div>
                      <ul className="divide-y divide-amber-100/80 rounded-md bg-amber-50/45 px-2.5">
                        {topic.learnUsage.examples.map((ex, eIdx) => (
                          <li
                            key={eIdx}
                            className="py-1.5 text-xs leading-relaxed text-slate-800 sm:text-[13px]"
                          >
                            <span className="font-bold text-amber-950">
                              {formatMathText(ex.label, notation)}{' '}
                            </span>
                            <span>{formatMathText(ex.detail, notation)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <BlockClarifier
                      tone="amber"
                      notation={notation}
                      clarifications={usageState.list}
                      activeIdx={usageState.activeIdx}
                      isLoading={usageState.isLoading}
                      onGenerate={() =>
                        handleClarifyBlock(
                          idx,
                          'usage',
                          '٣. تعلّم خطوة بخطوة',
                          usageSummary,
                          topic
                        )
                      }
                      onStep={(delta) => stepClarification(usageState.blockKey, delta)}
                    />
                  </div>

                  {/* 4. الفائدة */}
                  <div className="rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-2 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-emerald-950 sm:text-sm">
                      {formatMathText('٤. الفائدة', notation)}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                      {formatMathText(topic.benefit, notation)}
                    </p>
                    <BlockClarifier
                      tone="emerald"
                      notation={notation}
                      clarifications={benefitState.list}
                      activeIdx={benefitState.activeIdx}
                      isLoading={benefitState.isLoading}
                      onGenerate={() =>
                        handleClarifyBlock(
                          idx,
                          'benefit',
                          '٤. الفائدة',
                          topic.benefit,
                          topic
                        )
                      }
                      onStep={(delta) => stepClarification(benefitState.blockKey, delta)}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
