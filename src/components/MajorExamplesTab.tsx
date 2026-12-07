import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  Globe2,
  GraduationCap,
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
import {
  getStructuredExampleContent,
  matchExampleRealPhoto,
} from '../utils/examplePhotoMatcher';
import { formatMathText } from '../utils/notation';

interface MajorExamplesTabProps {
  user: UserProfile;
  lesson: LessonData;
  notation: NotationMode;
  onGoToExercises: () => void;
}

type DeckMode = 'specialty' | 'life';
type LifeCategory = 'الحياة اليومية' | 'التكنولوجيا' | 'الأعمال والتجارة';
type DomainTileId = 'specialty' | 'daily' | 'tech' | 'business';

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeServerExample(
  raw: unknown,
  fallbackCategory?: LifeCategory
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
      : rawCategory === 'الأعمال' || rawCategory === 'الأعمال والمال'
        ? 'الأعمال والتجارة'
        : fallbackCategory;

  const situationText =
    typeof obj.situationText === 'string' && obj.situationText.trim()
      ? obj.situationText.trim()
      : undefined;
  const howApplied =
    typeof obj.howApplied === 'string' && obj.howApplied.trim()
      ? obj.howApplied.trim()
      : undefined;
  const whyNeeded =
    typeof obj.whyNeeded === 'string' && obj.whyNeeded.trim()
      ? obj.whyNeeded.trim()
      : undefined;

  return {
    topicBadge,
    title,
    scenario,
    ...(situationText ? { situationText } : {}),
    ...(howApplied ? { howApplied } : {}),
    ...(whyNeeded ? { whyNeeded } : {}),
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
  const aiImageUnavailableRef = useRef(false);

  const specialtyReachedCap = specialtyExamples.length >= MAX_SPECIALTY_EXAMPLES;
  const lifeReachedCap = lifeExamples.length >= MAX_LIFE_BUSINESS_TECH_EXAMPLES;

  const activeItems = activeDeck === 'specialty' ? specialtyExamples : lifeExamples;
  const activeIdx = activeDeck === 'specialty' ? specialtyIdx : lifeIdx;
  const activeMax =
    activeDeck === 'specialty' ? MAX_SPECIALTY_EXAMPLES : MAX_LIFE_BUSINESS_TECH_EXAMPLES;
  const activeExample = activeItems[activeIdx] ?? specialtyExamples[0];

  const activeTileId: DomainTileId =
    activeDeck === 'specialty'
      ? 'specialty'
      : activeExample?.category === 'التكنولوجيا'
        ? 'tech'
        : activeExample?.category === 'الأعمال والتجارة'
          ? 'business'
          : 'daily';

  const dailyCount = lifeExamples.filter((ex) => ex.category === 'الحياة اليومية').length;
  const techCount = lifeExamples.filter((ex) => ex.category === 'التكنولوجيا').length;
  const businessCount = lifeExamples.filter((ex) => ex.category === 'الأعمال والتجارة').length;

  const activeImageKey = activeExample
    ? `${activeDeck}:${activeIdx}:${activeExample.title}:${notation}`
    : '';
  const instantMatchedPhoto = activeExample
    ? matchExampleRealPhoto(activeExample, activeDeck, user.major)
    : undefined;
  const resolvedImageUrl =
    (activeImageKey ? imageCache[activeImageKey] : undefined) ?? instantMatchedPhoto;

  const structuredContent = activeExample
    ? getStructuredExampleContent(activeExample, activeDeck, user.major)
    : null;

  // Attempt live AI image generation when configured on the server; always display matched real photo immediately
  useEffect(() => {
    if (
      !activeExample ||
      !activeImageKey ||
      imageCache[activeImageKey] ||
      aiImageUnavailableRef.current
    ) {
      return;
    }

    let cancelled = false;
    const targetKey = activeImageKey;
    const targetExample = activeExample;
    const targetDeck = activeDeck;
    const domainLabel =
      targetDeck === 'specialty'
        ? user.major
        : targetExample.category === 'الأعمال والتجارة'
          ? 'الأعمال والمال'
          : (targetExample.category ?? 'الحياة اليومية');

    async function loadAiPhotoIfAvailable() {
      try {
        const res = await fetchWithTimeout(
          '/api/generate',
          {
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
          },
          12000
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.fallback) {
            aiImageUnavailableRef.current = true;
            return;
          }
          if (!cancelled && typeof data?.imageUrl === 'string' && data.imageUrl.startsWith('data:')) {
            setImageCache((prev) =>
              prev[targetKey] ? prev : { ...prev, [targetKey]: data.imageUrl }
            );
          }
        }
      } catch {
        // Keep the matched photorealistic image seamlessly
      }
    }

    loadAiPhotoIfAvailable();

    return () => {
      cancelled = true;
    };
  }, [
    activeImageKey,
    activeExample,
    activeDeck,
    imageCache,
    lesson.hookSummary,
    lesson.title,
    notation,
    user.major,
  ]);

  async function generateNextSpecialtyExample() {
    if (deckLoading || specialtyReachedCap) return;
    setDeckLoading(true);
    try {
      const response = await fetchWithTimeout('/api/generate', {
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

  async function generateNextLifeExample(preferredCategory?: LifeCategory) {
    if (deckLoading || lifeReachedCap) return;
    setDeckLoading(true);
    const categories: LifeCategory[] = ['الحياة اليومية', 'الأعمال والتجارة', 'التكنولوجيا'];
    const nextCategory =
      preferredCategory ?? categories[lifeExamples.length % categories.length];

    try {
      const response = await fetchWithTimeout('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'life-business-tech-examples',
          lessonTitle: lesson.title,
          syllabusScope: lesson.hookSummary,
          major: user.major,
          preferredCategory: nextCategory,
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
                (x) =>
                  x.category === nextCategory && !existingTitles.has(x.title.trim())
              ) ??
              LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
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
        const candidate =
          LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
            (x) =>
              x.category === nextCategory && !existingTitles.has(x.title.trim())
          ) ??
          LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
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

  function handleDomainTileClick(tileId: DomainTileId) {
    if (deckLoading) return;

    if (tileId === 'specialty') {
      setActiveDeck('specialty');
      return;
    }

    const targetCategory: LifeCategory =
      tileId === 'tech'
        ? 'التكنولوجيا'
        : tileId === 'business'
          ? 'الأعمال والتجارة'
          : 'الحياة اليومية';

    setActiveDeck('life');

    // If an example for this domain already exists in lifeExamples, focus it immediately
    const existingMatchingIndices = lifeExamples
      .map((ex, idx) => (ex.category === targetCategory ? idx : -1))
      .filter((idx) => idx >= 0);

    if (existingMatchingIndices.length > 0) {
      // If user is already viewing one of this domain's examples, cycle to the next loaded one if available
      const currentPos = existingMatchingIndices.indexOf(lifeIdx);
      const nextTargetIdx =
        currentPos >= 0 && existingMatchingIndices.length > 1
          ? existingMatchingIndices[(currentPos + 1) % existingMatchingIndices.length]
          : existingMatchingIndices[0];
      setLifeIdx(nextTargetIdx);
      return;
    }

    // Otherwise add the first curated syllabus-grounded example for this domain instantaneously
    if (!lifeReachedCap) {
      const existingTitles = new Set(lifeExamples.map((x) => x.title.trim()));
      const curatedCandidate = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
        (x) => x.category === targetCategory && !existingTitles.has(x.title.trim())
      );
      if (curatedCandidate) {
        const updated = [...lifeExamples, curatedCandidate].slice(
          0,
          MAX_LIFE_BUSINESS_TECH_EXAMPLES
        );
        setLifeExamples(updated);
        setLifeIdx(updated.length - 1);
      } else {
        generateNextLifeExample(targetCategory);
      }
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

  function handleGenerateMoreExamples() {
    if (deckLoading) return;
    if (activeDeck === 'specialty') {
      if (!specialtyReachedCap) {
        generateNextSpecialtyExample();
      }
      return;
    }
    if (!lifeReachedCap) {
      const preferredCategory: LifeCategory | undefined =
        activeTileId === 'tech'
          ? 'التكنولوجيا'
          : activeTileId === 'business'
            ? 'الأعمال والتجارة'
            : activeTileId === 'daily'
              ? 'الحياة اليومية'
              : undefined;
      generateNextLifeExample(preferredCategory);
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
        label: 'الأعمال والمال',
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

  const domainTiles: {
    id: DomainTileId;
    title: string;
    subtitle: string;
    badgeText: string;
    icon: typeof GraduationCap;
    activeCardCls: string;
    activeIconCls: string;
    activeBadgeCls: string;
    inactiveIconCls: string;
  }[] = [
    {
      id: 'specialty',
      title: 'التخصص الدراسي',
      subtitle: `تخصص ${user.major}`,
      badgeText: formatMathText(`${specialtyExamples.length}/${MAX_SPECIALTY_EXAMPLES}`, notation),
      icon: GraduationCap,
      activeCardCls: 'border-blue-400/75 bg-blue-500/15 ring-1 ring-blue-400/35',
      activeIconCls: 'bg-blue-500/25 text-blue-200 border-blue-400/40',
      activeBadgeCls: 'bg-blue-500/25 text-blue-100 border-blue-400/40',
      inactiveIconCls: 'bg-slate-800 text-blue-300 border-slate-700',
    },
    {
      id: 'daily',
      title: 'الحياة اليومية',
      subtitle: 'العدّ والمقارنة اليومية',
      badgeText:
        dailyCount > 0 ? formatMathText(`${dailyCount} مثال`, notation) : 'عرض مثال',
      icon: Globe2,
      activeCardCls: 'border-emerald-400/75 bg-emerald-500/15 ring-1 ring-emerald-400/35',
      activeIconCls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40',
      activeBadgeCls: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/40',
      inactiveIconCls: 'bg-slate-800 text-emerald-300 border-slate-700',
    },
    {
      id: 'tech',
      title: 'التكنولوجيا',
      subtitle: 'الأجهزة والبيانات الرقمية',
      badgeText:
        techCount > 0 ? formatMathText(`${techCount} مثال`, notation) : 'عرض مثال',
      icon: Cpu,
      activeCardCls: 'border-indigo-400/75 bg-indigo-500/15 ring-1 ring-indigo-400/35',
      activeIconCls: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40',
      activeBadgeCls: 'bg-indigo-500/25 text-indigo-100 border-indigo-400/40',
      inactiveIconCls: 'bg-slate-800 text-indigo-300 border-slate-700',
    },
    {
      id: 'business',
      title: 'الأعمال والمال',
      subtitle: 'الفواتير والمخزون والتقريب',
      badgeText:
        businessCount > 0 ? formatMathText(`${businessCount} مثال`, notation) : 'عرض مثال',
      icon: Briefcase,
      activeCardCls: 'border-amber-400/75 bg-amber-500/15 ring-1 ring-amber-400/35',
      activeIconCls: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
      activeBadgeCls: 'bg-amber-500/25 text-amber-100 border-amber-400/40',
      inactiveIconCls: 'bg-slate-800 text-amber-300 border-slate-700',
    },
  ];

  return (
    <div className="space-y-4 text-right">
      {/* 1. Heading */}
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
          أين يعيش هذا القانون في العالم الحقيقي؟
        </h2>
        <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
          {formatMathText(
            `تطبيقات واقعية مرتبطة مباشرة بموضوعات هذا الدرس (الكمية والصفر، المقارنة والترتيب، القيمة المكانية، القراءة والكتابة، والتقريب) داخل تخصص ${user.major} والحياة والتكنولوجيا والأعمال.`,
            notation
          )}
        </p>
      </div>

      {/* 2. Single Main Dark Card ("المربع الأسود") with Integrated 2x2 Domain Tiles */}
      {activeExample && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-6 text-white shadow-sm space-y-5">
          {/* 2x2 Interactive Domain Tiles Grid */}
          <div
            className="grid grid-cols-2 gap-2 sm:gap-3"
            role="tablist"
            aria-label="أقسام التطبيقات الواقعية"
          >
            {domainTiles.map((tile) => {
              const Icon = tile.icon;
              const isSelected = activeTileId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={deckLoading}
                  onClick={() => handleDomainTileClick(tile.id)}
                  className={`min-w-0 rounded-xl border p-2.5 sm:p-3.5 text-right transition-all cursor-pointer ${
                    isSelected
                      ? tile.activeCardCls
                      : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 hover:bg-slate-900'
                  } ${deckLoading ? 'opacity-75 cursor-wait' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                        isSelected ? tile.activeIconCls : tile.inactiveIconCls
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </span>

                    <span
                      className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isSelected
                          ? tile.activeBadgeCls
                          : 'border-slate-700/80 bg-slate-800/90 text-slate-300'
                      }`}
                    >
                      {tile.badgeText}
                    </span>
                  </div>

                  <div className="mt-2 truncate font-display text-xs font-bold text-white sm:text-sm">
                    {tile.title}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
                    {tile.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800/90 pt-4 space-y-4">
            {/* Top Domain / Category Badge + Topic Pill + Progress Counter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {activeDeck === 'specialty' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/35 bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-200">
                    <span aria-hidden="true">{majorIcon}</span>
                    <span>التخصص الدراسي: {user.major}</span>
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

            {/* Card Title */}
            <h3 className="font-display text-base font-bold leading-snug text-white sm:text-xl">
              {formatMathText(activeExample.title, notation)}
            </h3>

            {/* 1. Natural Realistic Photo Right At The Top Under The Title */}
            {resolvedImageUrl && (
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900">
                <img
                  src={resolvedImageUrl}
                  alt={activeExample.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            {/* 2. Structured Content Directly Below The Image */}
            {structuredContent && (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  <span className="font-bold text-amber-300">الموقف: </span>
                  <span>{formatMathText(structuredContent.situationText, notation)}</span>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  <span className="font-bold text-blue-300">كيف نستخدم المفهوم: </span>
                  <span>{formatMathText(structuredContent.howApplied, notation)}</span>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  <span className="font-bold text-emerald-300">لماذا نحتاجه: </span>
                  <span>{formatMathText(structuredContent.whyNeeded, notation)}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="inline-flex items-center rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 font-math text-xs font-bold text-amber-200">
                    {formatMathText(activeExample.numericalCue, notation)}
                  </span>
                  {activeDeck === 'specialty' && activeIdx === 0 && (
                    <span className="text-[11px] leading-relaxed text-slate-400">
                      {formatMathText(overview.whereUsed, notation)}
                    </span>
                  )}
                </div>
              </div>
            )}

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
                  ? formatMathText(
                      `أمثلة التخصص (${activeIdx + 1} / ${specialtyExamples.length})`,
                      notation
                    )
                  : formatMathText(
                      `الحياة والأعمال (${activeIdx + 1} / ${lifeExamples.length})`,
                      notation
                    )}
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
        </div>
      )}

      {/* 3. Primary Generate More Examples Action + Synchronized Deck Controls */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={
            deckLoading ||
            (activeDeck === 'specialty' ? specialtyReachedCap : lifeReachedCap)
          }
          onClick={handleGenerateMoreExamples}
          className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
            deckLoading ||
            (activeDeck === 'specialty' ? specialtyReachedCap : lifeReachedCap)
              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800 cursor-pointer shadow-xs'
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{deckLoading ? 'جاري توليد المثال التالي...' : 'توليد المزيد من الأمثلة'}</span>
        </button>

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
              {formatMathText(
                `${lifeExamples.length} / ${MAX_LIFE_BUSINESS_TECH_EXAMPLES}`,
                notation
              )}
            </span>
          </button>
        </div>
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
