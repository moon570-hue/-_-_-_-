import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { LessonData, NotationMode } from '../types';
import { formatMathText } from '../utils/notation';

type VisualAidKind =
  | 'quantity-dots'
  | 'compare-steps'
  | 'place-value-chart'
  | 'reading-groups'
  | 'rounding-line';

interface ConceptTopicContent {
  title: string;
  whatILearn: {
    coreConcept: string;
    partsAndSymbols: string;
    visualKind?: VisualAidKind;
  };
  howToUse: {
    steps: string[];
    workedExample: string;
  };
  whatIGain: {
    practicalCapability: string;
  };
}

const LESSON_1_TOPICS: ConceptTopicContent[] = [
  {
    title: 'معنى العدد والكمية',
    whatILearn: {
      coreConcept:
        'العدد هو الرمز الذي يدلّ على كمية محددة من الأشياء؛ فكل كمية يمكن التعبير عنها باستخدام الأرقام العشرة الأساسية: 0، 1، 2، 3، 4، 5، 6، 7، 8، 9.',
      partsAndSymbols:
        'الأرقام من 1 إلى 9 تمثل كميات موجودة، بينما يدل الرمز 0 (الصفر) على عدم وجود وحدات في تلك الخانة. وعند اكتمال 10 وحدات نضمّها معاً في حزمة واحدة تسمى عشرة (ويمكنك ملاحظة ذلك مباشرة في المحاكاة التفاعلية أعلاه).',
      visualKind: 'quantity-dots',
    },
    howToUse: {
      steps: [
        'اربط كل عنصر أمامك برقم واحد متتابع بدءاً من 1.',
        'توقّف عند آخر عنصر؛ فيكون الرقم الأخير هو العدد الممثل للكمية كلها.',
        'إذا لم يوجد أي عنصر أو كانت الخانة خالية، اكتب الرمز 0.',
      ],
      workedExample:
        'مثال تطبيقي: لعدّ 6 كتب على الطاولة، نعدّها واحداً تلو الآخر (1، 2، 3، 4، 5، 6)، فيكون العدد المعبر عن الكمية كلها هو 6.',
    },
    whatIGain: {
      practicalCapability:
        'تستطيع تمييز الكميات وتسجيلها برموز واضحة ومختصرة مثل عدّ قطع النقود، وعدد الطلاب في الصف، أو عدد الصفحات المتبقية في كتابك.',
    },
  },
  {
    title: 'العد والمقارنة والترتيب',
    whatILearn: {
      coreConcept:
        'العدّ هو المتابعة بالترتيب خطوة بعد خطوة، والمقارنة هي تحديد أيهما أكبر أو أصغر أو متساويان، والترتيب هو صفّ الأعداد تصاعدياً (من الأصغر للأكبر) أو تنازلياً (من الأكبر للأصغر).',
      partsAndSymbols:
        'علامات المقارنة هي: > (أكبر من، وتنفتح فتحتها دائماً جهة العدد الأكبر)، و< (أصغر من)، و= (يساوي، عندما تتساوى الكميتان).',
      visualKind: 'compare-steps',
    },
    howToUse: {
      steps: [
        'عدّ خانات كل عدد أولاً؛ فالعدد ذو الخانات الأكثر هو الأكبر دائماً (مثلاً 1,000 > 999).',
        'إذا تساوى عدد الخانات، ابدأ المقارنة من الخانة الكبرى يساراً.',
        'انتقل خانةً بعد خانة نحو اليمين حتى تجد أول رقمين مختلفين؛ فالرقم الأكبر يحدد العدد الأكبر.',
      ],
      workedExample:
        'مثال تطبيقي: لمقارنة 4,509 و4,095؛ كلاهما من 4 خانات، وخانة الألوف متساوية (4 = 4)، وفي المئات 5 > 0، إذن 4,509 > 4,095.',
    },
    whatIGain: {
      practicalCapability:
        'تتمكن من مقارنة الأسعار في المتجر، وترتيب الدرجات والنتائج من الأعلى للأدنى، ومعرفة الكمية الأكبر أو الأقل فوراً دون إعادة العدّ.',
    },
  },
  {
    title: 'القيمة المكانية',
    whatILearn: {
      coreConcept:
        'قيمة كل رقم تتحدد بحسب خانته (موضعه) داخل العدد؛ فالرقم نفسه تتضاعف قيمته 10 مرات كلما انتقل خانةً واحدة نحو اليسار.',
      partsAndSymbols:
        'تترتب الخانات من اليمين إلى اليسار: الآحاد، ثم العشرات، ثم المئات، ثم الألوف. ويُوضع الصفر (0) لحفظ أي خانة خالية حتى لا تتغير مواقع بقية الأرقام (كما يظهر في تفكيك الخانات بالمحاكاة أعلاه).',
      visualKind: 'place-value-chart',
    },
    howToUse: {
      steps: [
        'حدّد موقع الرقم المطلوب بدءاً من أقصى اليمين (الأولى آحاد، الثانية عشرات، الثالثة مئات، الرابعة ألوف).',
        'أعطِ الرقم وزنه بحسب خانته: يبقى كما هو في الآحاد، ويُضاف صفر واحد في العشرات، وصفران في المئات، وثلاثة أصفار في الألوف.',
      ],
      workedExample:
        'مثال تطبيقي: في العدد 3,648؛ الرقم 6 يقع في الخانة الثالثة من اليمين (المئات)، لذلك قيمته المكانية هي 600.',
    },
    whatIGain: {
      practicalCapability:
        'تفهم بدقة وزن كل رقم داخل أي عدد كبير، وتميّز فوراً الفرق بين أعداد متشابهة الأرقام مثل 25 و205 و2,050 في الفواتير والقياسات.',
    },
  },
  {
    title: 'قراءة الأعداد وكتابتها',
    whatILearn: {
      coreConcept:
        'قراءة العدد تعني نطق قيمته لفظياً من اليسار إلى اليمين بذكر اسم كل منزلة، وكتابته تعني وضع كل رقم في خانته الصحيحة كما سُمع.',
      partsAndSymbols:
        'تُستخدم الفاصلة (,) لفصل كل ثلاث خانات من اليمين وتمييز منزلة الألوف بوضوح، بينما يحفظ الصفر (0) أي خانة غير منطوقة أثناء الكتابة.',
      visualKind: 'reading-groups',
    },
    howToUse: {
      steps: [
        'قسّم العدد من اليمين إلى مجموعات من ثلاث خانات.',
        'اقرأ مجموعة الألوف في اليسار أولاً متبوعة بكلمة «آلاف»، ثم اقرأ المئات، ثم الآحاد فالعشرات.',
        'عند كتابة عدد مسموع، املأ الخانات الأربع من اليسار لليمين وضع 0 في أي خانة لم تُذكر.',
      ],
      workedExample:
        'مثال تطبيقي: العدد 4,572 يُقرأ «أربعة آلاف وخمسمائة واثنان وسبعون»، وعبارة «ألفان وخمسة» تُكتب 2,005 بوضع صفرين في المئات والعشرات.',
    },
    whatIGain: {
      practicalCapability:
        'تقرأ الأرقام الكبيرة وتكتبها بصورة صحيحة خالية من الأخطاء عند التعامل مع قراءات العدادات، والشيكات، والتواريخ، والبيانات الرقمية.',
    },
  },
  {
    title: 'التقريب',
    whatILearn: {
      coreConcept:
        'التقريب هو استبدال العدد الدقيق بأقرب عدد مألوف ينتهي بأصفار (لأقرب عشرة أو مئة أو ألف) لتسهيل التقدير السريع.',
      partsAndSymbols:
        'يرمز للتقريب بالعلامة ≈ (يساوي تقريباً)، وتعتمد القاعدة على تحديد «منزلة التقريب» والنظر إلى الرقم المجاور لها مباشرةً من جهة اليمين.',
      visualKind: 'rounding-line',
    },
    howToUse: {
      steps: [
        'حدّد منزلة التقريب المطلوبة (العشرات أو المئات مثلاً).',
        'انظر للرقم الذي يسبقها مباشرة من اليمين: إذا كان 0، 1، 2، 3، أو 4 تبقى المنزلة كما هي؛ وإذا كان 5، 6، 7، 8، أو 9 نزيد رقم المنزلة بمقدار 1.',
        'حوّل جميع الخانات الواقعة على يمين منزلة التقريب إلى أصفار.',
      ],
      workedExample:
        'مثال تطبيقي: لتقريب 248 لأقرب عشرة: منزلة العشرات هي 4 وأمامها 8 (5 فأكثر)، فنرفع العشرات إلى 5 وتصبح الآحاد 0: الناتج ≈ 250.',
    },
    whatIGain: {
      practicalCapability:
        'تقدّر المبالغ والتكاليف وأعداد الحضور بسرعة في ذهنك، وتتحقق فوراً من معقولية أي رقم قبل اعتماده.',
    },
  },
];

function buildFallbackTopics(lesson: LessonData): ConceptTopicContent[] {
  const titles = lesson.hookSummary
    .replace(/[.،؛]+$/g, '')
    .split('،')
    .map((part) => part.trim())
    .filter(Boolean);

  return titles.map((title, idx) => ({
    title,
    whatILearn: {
      coreConcept: lesson.simpleDefinition,
      partsAndSymbols: lesson.twoLineSolution,
    },
    howToUse: {
      steps:
        lesson.workedExample.steps.length > 0
          ? lesson.workedExample.steps
          : [lesson.mechanismPoints[idx] ?? lesson.mechanismPoints[0] ?? lesson.simpleDefinition],
      workedExample: `${lesson.workedExample.problem} ← ${lesson.workedExample.finalAnswer}`,
    },
    whatIGain: {
      practicalCapability:
        lesson.applications[idx % Math.max(1, lesson.applications.length)]?.explanation ??
        lesson.twoLineSolution,
    },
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
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-200 bg-violet-50/70 px-3 py-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className="h-3 w-3 rounded-full border border-violet-400 bg-violet-300/70"
            />
          ))}
        </div>
        <span className="text-[11px] font-bold text-violet-900">
          {formatMathText('٥ عناصر = الرمز 5  |  خانة خالية = 0', notation)}
        </span>
      </div>
    );
  }

  if (kind === 'compare-steps') {
    return (
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-bold text-amber-950">
        <span>{formatMathText('الألوف متساوية (4 = 4)', notation)}</span>
        <span className="rounded bg-amber-200/80 px-2 py-0.5 font-math" dir="ltr">
          {formatMathText('4,509 > 4,095', notation)}
        </span>
      </div>
    );
  }

  if (kind === 'place-value-chart') {
    const cols = [
      { label: 'ألوف', digit: '3', val: '3,000', tone: 'text-sky-900 bg-sky-50 border-sky-200' },
      { label: 'مئات', digit: '6', val: '600', tone: 'text-emerald-900 bg-emerald-50 border-emerald-200' },
      { label: 'عشرات', digit: '4', val: '40', tone: 'text-orange-900 bg-orange-50 border-orange-200' },
      { label: 'آحاد', digit: '8', val: '8', tone: 'text-violet-900 bg-violet-50 border-violet-200' },
    ];
    return (
      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center" dir="ltr">
        {cols.map((c) => (
          <div key={c.label} className={`rounded-md border px-1 py-1.5 ${c.tone}`}>
            <div className="text-[10px] font-semibold">{c.label}</div>
            <div className="font-math text-sm font-bold tabular-nums">
              {formatMathText(c.digit, notation)}
            </div>
            <div className="text-[10px] font-medium opacity-85 tabular-nums">
              {formatMathText(c.val, notation)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (kind === 'reading-groups') {
    return (
      <div className="mt-2 grid grid-cols-2 gap-2 text-center text-[11px]" dir="ltr">
        <div className="rounded-md border border-sky-200 bg-sky-50/80 px-2 py-1.5 text-sky-950">
          <div className="font-math text-sm font-bold tabular-nums">{formatMathText('4,', notation)}</div>
          <div className="font-semibold">أربعة آلاف</div>
        </div>
        <div className="rounded-md border border-teal-200 bg-teal-50/80 px-2 py-1.5 text-teal-950">
          <div className="font-math text-sm font-bold tabular-nums">{formatMathText('572', notation)}</div>
          <div className="font-semibold">وخمسمائة واثنان وسبعون</div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] font-bold text-rose-950">
      <span>{formatMathText('248 لأقرب عشرة ← 250', notation)}</span>
      <span>{formatMathText('248 لأقرب مئة ≈ 200', notation)}</span>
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
  const topics = lesson.id === 1 ? LESSON_1_TOPICS : buildFallbackTopics(lesson);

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
                  {/* 1. ماذا أتعلم؟ */}
                  <div className="rounded-lg border border-blue-200/80 bg-white p-2.5 space-y-1.5 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-blue-950 sm:text-sm">
                      {formatMathText('١. ماذا أتعلم؟', notation)}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                      {formatMathText(topic.whatILearn.coreConcept, notation)}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                      {formatMathText(topic.whatILearn.partsAndSymbols, notation)}
                    </p>
                    {topic.whatILearn.visualKind && (
                      <TopicVisualAid kind={topic.whatILearn.visualKind} notation={notation} />
                    )}
                  </div>

                  {/* 2. كيف أستخدمه؟ */}
                  <div className="rounded-lg border border-amber-200/80 bg-white p-2.5 space-y-2 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-amber-950 sm:text-sm">
                      {formatMathText('٢. كيف أستخدمه؟', notation)}
                    </h4>
                    <ol className="space-y-1 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                      {topic.howToUse.steps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2">
                          <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-900 tabular-nums">
                            {formatMathText(String(sIdx + 1), notation)}
                          </span>
                          <span>{formatMathText(step, notation)}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="rounded-md border border-amber-200/70 bg-amber-50/60 px-2.5 py-1.5 text-xs font-medium leading-relaxed text-amber-950 sm:text-[13px]">
                      {formatMathText(topic.howToUse.workedExample, notation)}
                    </div>
                  </div>

                  {/* 3. ماذا أستفيد؟ */}
                  <div className="rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-1 sm:p-3">
                    <h4 className="font-display text-xs font-bold text-emerald-950 sm:text-sm">
                      {formatMathText('٣. ماذا أستفيد؟', notation)}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                      {formatMathText(topic.whatIGain.practicalCapability, notation)}
                    </p>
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
