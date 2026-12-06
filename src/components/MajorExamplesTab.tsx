import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  Globe2,
  ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { LessonData, NotationMode, UserProfile } from '../types';
import { MAJOR_OPTIONS } from '../data/constants';
import {
  getLesson1ExamplesForMajor,
  getLesson1MajorOverview,
  LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES,
  MAX_LIFE_BUSINESS_TECH_EXAMPLES,
  MAX_SPECIALTY_EXAMPLES,
  type ExampleVisualSpec,
  type Lesson1MajorExample,
} from '../data/lesson1MajorExamples';
import { buildExampleSvgDataUrl } from '../utils/exampleVisualImage';
import { formatMathText } from '../utils/notation';

interface MajorExamplesTabProps {
  user: UserProfile;
  lesson: LessonData;
  notation: NotationMode;
  onGoToExercises: () => void;
}

type DeckMode = 'specialty' | 'life';

function normalizeServerExample(
  raw: unknown,
  fallbackCategory?: 'الحياة اليومية' | 'الأعمال والتجارة' | 'التكنولوجيا'
): Lesson1MajorExample | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const scenario = typeof obj.scenario === 'string' ? obj.scenario.trim() : '';
  const numericalCue = typeof obj.numericalCue === 'string' ? obj.numericalCue.trim() : '';
  const topicBadge = typeof obj.topicBadge === 'string' ? obj.topicBadge.trim() : 'تطبيق عملي';
  if (!title || !scenario || !numericalCue) return null;

  let visual: ExampleVisualSpec = {
    kind: 'relation-pair',
    leftLabel: title,
    rightLabel: numericalCue,
    centerSymbol: '←',
    summary: topicBadge,
  };

  if (obj.visual && typeof obj.visual === 'object') {
    const v = obj.visual as Record<string, unknown>;
    const leftLabel =
      typeof v.leftLabel === 'string' && v.leftLabel.trim() ? v.leftLabel.trim() : title;
    const rightLabel =
      typeof v.rightLabel === 'string' && v.rightLabel.trim() ? v.rightLabel.trim() : numericalCue;
    const centerSymbol =
      typeof v.centerSymbol === 'string' && v.centerSymbol.trim() ? v.centerSymbol.trim() : '←';
    const summary =
      typeof v.summary === 'string' && v.summary.trim() ? v.summary.trim() : numericalCue;
    visual = {
      kind: 'relation-pair',
      leftLabel,
      rightLabel,
      centerSymbol,
      summary,
    };
  }

  const rawCategory = typeof obj.category === 'string' ? obj.category.trim() : '';
  const category: Lesson1MajorExample['category'] =
    rawCategory === 'الحياة اليومية' ||
    rawCategory === 'الأعمال والتجارة' ||
    rawCategory === 'التكنولوجيا'
      ? rawCategory
      : rawCategory === 'الأعمال'
        ? 'الأعمال والتجارة'
        : fallbackCategory;

  return {
    topicBadge,
    title,
    scenario,
    numericalCue,
    ...(category ? { category } : {}),
    visual,
  };
}

export function MajorExamplesTab({
  user,
  lesson,
  notation,
  onGoToExercises,
}: MajorExamplesTabProps) {
  const majorIcon = MAJOR_OPTIONS.find((m) => m.label === user.major)?.icon ?? '🎯';
  const overview = getLesson1MajorOverview(user.major);
  const curatedMajorPool = getLesson1ExamplesForMajor(user.major);

  // Active deck inside the single main dark card ('specialty' or 'life')
  const [activeDeck, setActiveDeck] = useState<DeckMode>('specialty');

  // Specialty examples deck (starts with 1, capped strictly at 10)
  const [specialtyExamples, setSpecialtyExamples] = useState<Lesson1MajorExample[]>(() =>
    curatedMajorPool.slice(0, 1)
  );
  const [specialtyIdx, setSpecialtyIdx] = useState(0);

  // Life, Business & Technology examples deck (starts empty, capped strictly at 15)
  const [lifeExamples, setLifeExamples] = useState<Lesson1MajorExample[]>([]);
  const [lifeIdx, setLifeIdx] = useState(0);

  const [deckLoading, setDeckLoading] = useState(false);

  // Per-item generated image cache so السابق / التالي switch instantaneously
  const [imageCache, setImageCache] = useState<Record<string, string>>({});
  const [loadingImageKey, setLoadingImageKey] = useState<string | null>(null);

  const specialtyReachedCap = specialtyExamples.length >= MAX_SPECIALTY_EXAMPLES;
  const lifeReachedCap = lifeExamples.length >= MAX_LIFE_BUSINESS_TECH_EXAMPLES;

  const activeItems = activeDeck === 'specialty' ? specialtyExamples : lifeExamples;
  const activeIdx = activeDeck === 'specialty' ? specialtyIdx : lifeIdx;
  const activeMax =
    activeDeck === 'specialty' ? MAX_SPECIALTY_EXAMPLES : MAX_LIFE_BUSINESS_TECH_EXAMPLES;
  const activeExample = activeItems[activeIdx] ?? specialtyExamples[0];

  const activeImageKey = activeExample
    ? `${activeDeck}:${activeIdx}:${activeExample.title}:${notation}`
    : '';
  const cachedImageUrl = activeImageKey ? imageCache[activeImageKey] : undefined;
  const isImageLoading = Boolean(activeImageKey && !cachedImageUrl && loadingImageKey === activeImageKey);

  // Generate & cache real AI image (or SVG data-URL fallback) for the active dark card
  useEffect(() => {
    if (!activeExample || !activeImageKey || imageCache[activeImageKey]) {
      return;
    }

    let cancelled = false;
    const targetKey = activeImageKey;
    const targetExample = activeExample;
    const targetDeck = activeDeck;
    const domainLabel =
      targetDeck === 'specialty' ? user.major : (targetExample.category ?? 'الحياة اليومية');

    setLoadingImageKey(targetKey);

    async function loadImage() {
      let resolvedUrl: string | null = null;
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'example-image',
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            major: domainLabel,
            exampleTitle: targetExample.title,
            exampleScenario: targetExample.scenario,
            numericalCue: targetExample.numericalCue,
            notation,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.imageUrl === 'string' && data.imageUrl.startsWith('data:')) {
            resolvedUrl = data.imageUrl;
          }
        }
      } catch {
        // Ignore network error and use deterministic visual image fallback
      }

      if (!resolvedUrl) {
        resolvedUrl = buildExampleSvgDataUrl(
          targetExample.visual,
          targetExample.topicBadge,
          targetExample.numericalCue,
          notation
        );
      }

      setImageCache((prev) => (prev[targetKey] ? prev : { ...prev, [targetKey]: resolvedUrl! }));
      if (!cancelled) {
        setLoadingImageKey((prev) => (prev === targetKey ? null : prev));
      }
    }

    loadImage();

    return () => {
      cancelled = true;
    };
  }, [activeImageKey, activeExample, activeDeck, imageCache, lesson.hookSummary, lesson.title, notation, user.major]);

  async function generateNextSpecialtyExample() {
    if (deckLoading || specialtyReachedCap) return;
    setDeckLoading(true);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'major-examples',
          lessonTitle: lesson.title,
          syllabusScope: lesson.hookSummary,
          major: user.major,
          notation,
          existingTitles: specialtyExamples.map((ex) => ex.title),
          requestedCount: 1,
        }),
      });
      let nextItem: Lesson1MajorExample | null = null;
      if (response.ok) {
        const data = await response.json();
        if (!data?.fallback && Array.isArray(data?.items) && data.items.length > 0) {
          nextItem = normalizeServerExample(data.items[0]);
        }
      }
      setSpecialtyExamples((prev) => {
        if (prev.length >= MAX_SPECIALTY_EXAMPLES) return prev;
        const existingTitles = new Set(prev.map((x) => x.title.trim()));
        const candidate =
          nextItem && !existingTitles.has(nextItem.title.trim())
            ? nextItem
            : curatedMajorPool.find((x) => !existingTitles.has(x.title.trim()));
        if (!candidate) return prev;
        const updated = [...prev, candidate].slice(0, MAX_SPECIALTY_EXAMPLES);
        setSpecialtyIdx(updated.length - 1);
        return updated;
      });
    } catch {
      setSpecialtyExamples((prev) => {
        if (prev.length >= MAX_SPECIALTY_EXAMPLES) return prev;
        const existingTitles = new Set(prev.map((x) => x.title.trim()));
        const candidate = curatedMajorPool.find((x) => !existingTitles.has(x.title.trim()));
        if (!candidate) return prev;
        const updated = [...prev, candidate].slice(0, MAX_SPECIALTY_EXAMPLES);
        setSpecialtyIdx(updated.length - 1);
        return updated;
      });
    } finally {
      setDeckLoading(false);
    }
  }

  async function generateNextLifeExample() {
    if (deckLoading || lifeReachedCap) return;
    setDeckLoading(true);
    const categories: ('الحياة اليومية' | 'الأعمال والتجارة' | 'التكنولوجيا')[] = [
      'الحياة اليومية',
      'الأعمال والتجارة',
      'التكنولوجيا',
    ];
    const nextCategory = categories[lifeExamples.length % categories.length];

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'life-business-tech-examples',
          lessonTitle: lesson.title,
          syllabusScope: lesson.hookSummary,
          major: user.major,
          notation,
          existingTitles: lifeExamples.map((ex) => ex.title),
          requestedCount: 1,
        }),
      });
      let nextItem: Lesson1MajorExample | null = null;
      if (response.ok) {
        const data = await response.json();
        if (!data?.fallback && Array.isArray(data?.items) && data.items.length > 0) {
          nextItem = normalizeServerExample(data.items[0], nextCategory);
        }
      }
      setLifeExamples((prev) => {
        if (prev.length >= MAX_LIFE_BUSINESS_TECH_EXAMPLES) return prev;
        const existingTitles = new Set(prev.map((x) => x.title.trim()));
        const candidate =
          nextItem && !existingTitles.has(nextItem.title.trim())
            ? nextItem
            : LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
                (x) => !existingTitles.has(x.title.trim())
              );
        if (!candidate) return prev;
        const updated = [...prev, candidate].slice(0, MAX_LIFE_BUSINESS_TECH_EXAMPLES);
        setLifeIdx(updated.length - 1);
        return updated;
      });
    } catch {
      setLifeExamples((prev) => {
        if (prev.length >= MAX_LIFE_BUSINESS_TECH_EXAMPLES) return prev;
        const existingTitles = new Set(prev.map((x) => x.title.trim()));
        const candidate = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
          (x) => !existingTitles.has(x.title.trim())
        );
        if (!candidate) return prev;
        const updated = [...prev, candidate].slice(0, MAX_LIFE_BUSINESS_TECH_EXAMPLES);
        setLifeIdx(updated.length - 1);
        return updated;
      });
    } finally {
      setDeckLoading(false);
    }
  }

  function handleSpecialtyButtonClick() {
    if (deckLoading) return;
    if (activeDeck !== 'specialty') {
      setActiveDeck('specialty');
      return;
    }
    if (!specialtyReachedCap) {
      generateNextSpecialtyExample();
    }
  }

  function handleLifeButtonClick() {
    if (deckLoading) return;
    if (activeDeck !== 'life') {
      setActiveDeck('life');
      if (lifeExamples.length === 0) {
        generateNextLifeExample();
      }
      return;
    }
    if (!lifeReachedCap) {
      generateNextLifeExample();
    }
  }

  function handlePrevInsideCard() {
    if (activeIdx <= 0) return;
    if (activeDeck === 'specialty') {
      setSpecialtyIdx((i) => Math.max(0, i - 1));
    } else {
      setLifeIdx((i) => Math.max(0, i - 1));
    }
  }

  function handleNextInsideCard() {
    if (deckLoading) return;
    if (activeIdx < activeItems.length - 1) {
      if (activeDeck === 'specialty') {
        setSpecialtyIdx((i) => i + 1);
      } else {
        setLifeIdx((i) => i + 1);
      }
      return;
    }
    if (activeDeck === 'specialty' && !specialtyReachedCap) {
      generateNextSpecialtyExample();
    } else if (activeDeck === 'life' && !lifeReachedCap) {
      generateNextLifeExample();
    }
  }

  function getLifeCategoryMeta(category?: Lesson1MajorExample['category']) {
    if (category === 'الأعمال والتجارة') {
      return {
        label: 'الأعمال',
        cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
        icon: <Briefcase className="h-3.5 w-3.5" />,
      };
    }
    if (category === 'التكنولوجيا') {
      return {
        label: 'التكنولوجيا',
        cls: 'border-indigo-400/35 bg-indigo-400/15 text-indigo-200',
        icon: <Cpu className="h-3.5 w-3.5" />,
      };
    }
    return {
      label: 'الحياة اليومية',
      cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
      icon: <Globe2 className="h-3.5 w-3.5" />,
    };
  }

  const isNextDisabled =
    deckLoading ||
    (activeIdx >= activeItems.length - 1 &&
      ((activeDeck === 'specialty' && specialtyReachedCap) ||
        (activeDeck === 'life' && lifeReachedCap)));

  const lifeCatMeta = getLifeCategoryMeta(activeExample?.category);

  return (
    <div className="space-y-4">
      {/* 1. Heading */}
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
          أين يعيش هذا القانون في العالم الحقيقي؟
        </h2>
        <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
          {formatMathText(
            `تطبيقات واقعية مرتبطة مباشرة بموضوعات هذا الدرس (الكمية والصفر، المقارنة والترتيب، القيمة المكانية، القراءة والكتابة، والتقريب) داخل تخصص ${user.major} والحياة والأعمال.`,
            notation
          )}
        </p>
      </div>

      {/* 2. Single Main Dark Card ("المربع الأسود") Updated IN PLACE */}
      {activeExample && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 sm:p-6 text-white shadow-sm space-y-4">
          {/* Top Domain / Category Badge + Topic Pill + Progress Counter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {activeDeck === 'specialty' ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/35 bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-200">
                  <span aria-hidden="true">{majorIcon}</span>
                  <span>تخصص: {user.major}</span>
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${lifeCatMeta.cls}`}
                >
                  {lifeCatMeta.icon}
                  <span>{lifeCatMeta.label}</span>
                </span>
              )}

              <span className="rounded-lg border border-teal-400/35 bg-teal-500/15 px-2.5 py-1 text-[11px] font-bold text-teal-200">
                {formatMathText(activeExample.topicBadge, notation)}
              </span>
            </div>

            <span className="text-xs font-bold text-slate-300 tabular-nums">
              {formatMathText(`${activeIdx + 1} من ${activeMax}`, notation)}
            </span>
          </div>

          {/* Scenario Text + Embedded Image Slot strictly inside this same Dark Card */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7 space-y-3">
              <h3 className="font-display text-base font-bold leading-snug text-white sm:text-lg">
                {formatMathText(activeExample.title, notation)}
              </h3>

              <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                {formatMathText(activeExample.scenario, notation)}
              </p>

              {activeDeck === 'specialty' && activeIdx === 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs leading-relaxed text-slate-300">
                  <span className="font-bold text-blue-300">أين يظهر في {user.major}: </span>
                  <span>{formatMathText(overview.whereUsed, notation)}</span>
                </div>
              )}

              {/* Compact Notation / Value Pill */}
              <div>
                <span className="inline-flex items-center rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 font-math text-xs font-bold text-amber-200">
                  {formatMathText(activeExample.numericalCue, notation)}
                </span>
              </div>
            </div>

            {/* Single Embedded Image Slot inside the Dark Card */}
            <div className="md:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 flex items-center justify-center">
                {isImageLoading ? (
                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center animate-pulse">
                    <ImageIcon className="h-7 w-7 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-300">
                      جاري توليد الصورة التوضيحية...
                    </span>
                  </div>
                ) : cachedImageUrl ? (
                  <img
                    src={cachedImageUrl}
                    alt={activeExample.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-slate-400">
                    <ImageIcon className="h-6 w-6" />
                    <span className="text-[11px]">جاري تجهيز الصورة...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inside-Card Previous / Next Navigation Controls */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={handlePrevInsideCard}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                activeIdx <= 0
                  ? 'border-slate-800 bg-slate-900/50 text-slate-600 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800 cursor-pointer'
              }`}
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>السابق</span>
            </button>

            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {activeDeck === 'specialty'
                ? formatMathText(`أمثلة التخصص (${activeIdx + 1} / ${specialtyExamples.length})`, notation)
                : formatMathText(`الحياة والأعمال (${activeIdx + 1} / ${lifeExamples.length})`, notation)}
            </span>

            <button
              type="button"
              disabled={isNextDisabled}
              onClick={handleNextInsideCard}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                isNextDisabled
                  ? 'border-slate-800 bg-slate-900/50 text-slate-600 cursor-not-allowed'
                  : 'border-blue-500/40 bg-blue-600/20 text-blue-200 hover:bg-blue-600/35 cursor-pointer'
              }`}
            >
              <span>{deckLoading ? 'جاري التوليد...' : 'التالي'}</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Action Buttons Row directly below the single Dark Card (NO stacked cards below) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={deckLoading || (activeDeck === 'specialty' && specialtyReachedCap)}
          onClick={handleSpecialtyButtonClick}
          className={`min-h-[44px] inline-flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
            activeDeck === 'specialty' && specialtyReachedCap
              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : activeDeck === 'specialty'
                ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 shrink-0" />
            <span>
              {deckLoading && activeDeck === 'specialty' ? 'جاري التوليد...' : 'أمثلة من تخصصي'}
            </span>
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
              activeDeck === 'specialty' && specialtyReachedCap
                ? 'bg-slate-200 text-slate-500'
                : activeDeck === 'specialty'
                  ? 'bg-white/15 text-blue-200'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {formatMathText(`${specialtyExamples.length} / ${MAX_SPECIALTY_EXAMPLES}`, notation)}
          </span>
        </button>

        <button
          type="button"
          disabled={deckLoading || (activeDeck === 'life' && lifeReachedCap)}
          onClick={handleLifeButtonClick}
          className={`min-h-[44px] inline-flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
            activeDeck === 'life' && lifeReachedCap
              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : activeDeck === 'life'
                ? 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
                : 'border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100 cursor-pointer'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              {deckLoading && activeDeck === 'life'
                ? 'جاري التوليد...'
                : 'تطبيقات في الحياة والأعمال'}
            </span>
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
              activeDeck === 'life' && lifeReachedCap
                ? 'bg-slate-200 text-slate-500'
                : activeDeck === 'life'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-blue-800 border border-blue-200'
            }`}
          >
            {formatMathText(`${lifeExamples.length} / ${MAX_LIFE_BUSINESS_TECH_EXAMPLES}`, notation)}
          </span>
        </button>
      </div>

      {/* Clear Cap Notices (when 10 specialty or 15 life/business/tech examples reached) */}
      {activeDeck === 'specialty' && specialtyReachedCap && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
          <span>
            {formatMathText(
              `وصلت إلى الحد الأقصى لأمثلة التخصص (10 من 10 في ${user.major}). استخدم «السابق» و«التالي» لمراجعة الأمثلة أو جرّب «تطبيقات في الحياة والأعمال».`,
              notation
            )}
          </span>
        </div>
      )}

      {activeDeck === 'life' && lifeReachedCap && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
          <span>
            {formatMathText(
              'وصلت إلى الحد الأقصى لتطبيقات الحياة والأعمال والتكنولوجيا (15 من 15 مثالاً). استخدم «السابق» و«التالي» لمراجعة جميع الأمثلة.',
              notation
            )}
          </span>
        </div>
      )}

      {/* Shortcut to Tab 3 Exercises */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onGoToExercises}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
        >
          <span>جرّب فهمك في التمارين المتدرجة</span>
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
