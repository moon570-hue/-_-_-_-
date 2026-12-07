import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Cpu,
  Globe2,
  GraduationCap,
  ImageIcon,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { LessonData, NotationMode, UserProfile } from '../types';
import { MAJOR_OPTIONS } from '../data/constants';
import {
  getLesson1ExamplesForMajor,
  getLesson1MajorOverview,
  LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES,
  type ExampleVisualSpec,
  type Lesson1MajorExample,
} from '../data/lesson1MajorExamples';
import {
  getStructuredExampleContent,
  matchExampleRealPhoto,
} from '../utils/examplePhotoMatcher';
import { buildExampleSvgDataUrl } from '../utils/exampleVisualImage';
import {
  extractSignificantNumbers,
  generateOfflineParametricExample,
  getExampleImageCacheKey,
  getExclusionLists,
  getPreloadedDomainDecks,
  getPreloadedImageCache,
  isDuplicateOrNearDuplicate,
  TILE_TO_LIFE_CATEGORY,
  updateCachedDomainDecks,
  updateCachedExampleImage,
  type DeckExampleItem,
  type DomainTileId,
  type LifeCategory,
} from '../utils/majorExamplesCache';
import { formatMathText } from '../utils/notation';

interface MajorExamplesTabProps {
  user: UserProfile;
  lesson: LessonData;
  notation: NotationMode;
  onGoToExercises: () => void;
}

interface DomainDeckState {
  examplesByDomain: Record<DomainTileId, DeckExampleItem[]>;
  activeIndexByDomain: Record<DomainTileId, number>;
}

function formatExampleCountBadge(count: number, notation: NotationMode): string {
  if (count <= 0) return 'جاهز';
  if (count === 1) return formatMathText('1 مثال', notation);
  if (count === 2) return formatMathText('2 مثالان', notation);
  if (count <= 10) return formatMathText(`${count} أمثلة`, notation);
  return formatMathText(`${count} مثالاً`, notation);
}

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
): DeckExampleItem | null {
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
    fallbackCategory ??
    (rawCategory === 'الحياة اليومية' ||
    rawCategory === 'الأعمال والتجارة' ||
    rawCategory === 'التكنولوجيا'
      ? rawCategory
      : rawCategory === 'الأعمال' || rawCategory === 'الأعمال والمال'
        ? 'الأعمال والتجارة'
        : undefined);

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
    isAiGenerated: true,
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

  // Start with NO domain tile active so example details stay hidden until user clicks a tile
  const [activeDomain, setActiveDomain] = useState<DomainTileId | null>(null);
  const activeDomainRef = useRef<DomainTileId | null>(null);
  activeDomainRef.current = activeDomain;

  // Atomic per-domain decks + indices so examplesByDomain[domain] and activeIndexByDomain[domain] never desync
  const [deckState, setDeckState] = useState<DomainDeckState>(() => ({
    examplesByDomain: getPreloadedDomainDecks(lesson.id, user.major, notation),
    activeIndexByDomain: {
      specialty: 0,
      daily: 0,
      tech: 0,
      business: 0,
    },
  }));

  const [generatingDomain, setGeneratingDomain] = useState<DomainTileId | null>(null);
  const generatingDomainRef = useRef<DomainTileId | null>(null);

  // Hydrate per-example image cache immediately from preloaded cache
  const [imageCache, setImageCache] = useState<Record<string, string>>(() =>
    getPreloadedImageCache(lesson.id, user.major, notation)
  );
  const [loadingImageKeys, setLoadingImageKeys] = useState<Record<string, boolean>>({});
  const [failedAiImageKeys, setFailedAiImageKeys] = useState<Record<string, boolean>>({});
  const inFlightImageKeysRef = useRef<Set<string>>(new Set());
  const noApiKeyRef = useRef(false);

  const deckLoading = generatingDomain !== null;
  const activeItems = activeDomain ? deckState.examplesByDomain[activeDomain] : [];
  const activeIdx = activeDomain ? deckState.activeIndexByDomain[activeDomain] : 0;
  const activeExample = activeDomain ? activeItems[activeIdx] : undefined;
  const activeDeckMode: 'specialty' | 'life' =
    activeDomain === 'specialty' ? 'specialty' : 'life';

  const activeImageKey =
    activeDomain && activeExample ? getExampleImageCacheKey(activeDomain, activeExample) : '';

  const strictMatchedPhoto =
    activeDomain && activeExample
      ? matchExampleRealPhoto(
          activeExample,
          activeDeckMode,
          user.major,
          !activeExample.isAiGenerated
        )
      : undefined;

  const cachedImageUrl = activeImageKey ? imageCache[activeImageKey] : undefined;
  const isImageGenerating = Boolean(activeImageKey && loadingImageKeys[activeImageKey]);
  const shouldGenerateAiImage = Boolean(
    activeDomain &&
      activeExample &&
      activeImageKey &&
      !cachedImageUrl &&
      !noApiKeyRef.current &&
      !failedAiImageKeys[activeImageKey] &&
      (activeExample.isAiGenerated || !strictMatchedPhoto)
  );

  const fallbackDiagramUrl = activeExample
    ? buildExampleSvgDataUrl(
        activeExample.visual,
        activeExample.topicBadge,
        activeExample.numericalCue,
        notation
      )
    : undefined;

  const resolvedImageUrl =
    cachedImageUrl ??
    strictMatchedPhoto ??
    (isImageGenerating || shouldGenerateAiImage ? undefined : fallbackDiagramUrl);

  const structuredContent =
    activeDomain && activeExample
      ? getStructuredExampleContent(activeExample, activeDeckMode, user.major)
      : null;

  // Keep session cache synchronized whenever examplesByDomain updates (never alters activeDomain)
  useEffect(() => {
    updateCachedDomainDecks(lesson.id, user.major, deckState.examplesByDomain, notation);
  }, [deckState.examplesByDomain, lesson.id, notation, user.major]);

  // Cache strict matched local photos immediately per example key
  useEffect(() => {
    if (!activeImageKey || !strictMatchedPhoto || imageCache[activeImageKey]) {
      return;
    }
    if (activeExample?.isAiGenerated) {
      return;
    }
    updateCachedExampleImage(lesson.id, user.major, activeImageKey, strictMatchedPhoto);
    setImageCache((prev) =>
      prev[activeImageKey] ? prev : { ...prev, [activeImageKey]: strictMatchedPhoto }
    );
  }, [
    activeExample?.isAiGenerated,
    activeImageKey,
    imageCache,
    lesson.id,
    strictMatchedPhoto,
    user.major,
  ]);

  // Generate scenario-aligned AI image for AI-generated or unmatched examples and persist in cache
  useEffect(() => {
    if (
      !activeDomain ||
      !activeExample ||
      !activeImageKey ||
      !shouldGenerateAiImage ||
      inFlightImageKeysRef.current.has(activeImageKey)
    ) {
      return;
    }

    let cancelled = false;
    const targetKey = activeImageKey;
    const targetExample = activeExample;
    const targetTile = activeDomain;
    const domainLabel =
      targetTile === 'specialty'
        ? user.major
        : targetTile === 'business'
          ? 'الأعمال والمال'
          : targetTile === 'tech'
            ? 'التكنولوجيا'
            : 'الحياة اليومية';

    inFlightImageKeysRef.current.add(targetKey);
    setLoadingImageKeys((prev) => ({ ...prev, [targetKey]: true }));

    async function loadScenarioAlignedAiPhoto() {
      try {
        const res = await fetchWithTimeout(
          '/api/generate',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'example-image',
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              syllabusScope: lesson.hookSummary,
              major: domainLabel,
              exampleTitle: targetExample.title,
              exampleScenario: targetExample.scenario,
              numericalCue: targetExample.numericalCue,
              notation,
            }),
          },
          15000
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.fallback) {
            if (data?.fallbackReason === 'no-api-key') {
              noApiKeyRef.current = true;
            }
            if (!cancelled) {
              setFailedAiImageKeys((prev) => ({ ...prev, [targetKey]: true }));
            }
            return;
          }
          if (typeof data?.imageUrl === 'string' && data.imageUrl.startsWith('data:')) {
            updateCachedExampleImage(lesson.id, user.major, targetKey, data.imageUrl);
            setImageCache((prev) =>
              prev[targetKey] ? prev : { ...prev, [targetKey]: data.imageUrl }
            );
            return;
          }
        }
        if (!cancelled) {
          setFailedAiImageKeys((prev) => ({ ...prev, [targetKey]: true }));
        }
      } catch {
        if (!cancelled) {
          setFailedAiImageKeys((prev) => ({ ...prev, [targetKey]: true }));
        }
      } finally {
        inFlightImageKeysRef.current.delete(targetKey);
        setLoadingImageKeys((prev) => {
          if (!prev[targetKey]) return prev;
          const next = { ...prev };
          delete next[targetKey];
          return next;
        });
      }
    }

    loadScenarioAlignedAiPhoto();

    return () => {
      cancelled = true;
    };
  }, [
    activeDomain,
    activeExample,
    activeImageKey,
    lesson.hookSummary,
    lesson.id,
    lesson.title,
    notation,
    shouldGenerateAiImage,
    user.major,
  ]);

  function getUniqueFallbackExampleForDomain(
    targetDomain: DomainTileId,
    existingItems: DeckExampleItem[]
  ): DeckExampleItem {
    if (targetDomain === 'specialty') {
      const curated = curatedMajorPool.find(
        (x) => !isDuplicateOrNearDuplicate(x, existingItems)
      );
      if (curated) return { ...curated };
    } else {
      const targetCategory = TILE_TO_LIFE_CATEGORY[targetDomain];
      const curated = LESSON_1_LIFE_BUSINESS_TECH_EXAMPLES.find(
        (x) => x.category === targetCategory && !isDuplicateOrNearDuplicate(x, existingItems)
      );
      if (curated) return { ...curated };
    }

    return generateOfflineParametricExample(
      targetDomain,
      user.major,
      existingItems,
      existingItems.length
    );
  }

  async function requestServerExampleForDomain(
    targetDomain: DomainTileId,
    exclusionSource: DeckExampleItem[]
  ): Promise<DeckExampleItem | null> {
    const isSpecialty = targetDomain === 'specialty';
    const preferredCategory = isSpecialty ? undefined : TILE_TO_LIFE_CATEGORY[targetDomain];
    const { existingTitles, existingScenarios, existingNumbers } =
      getExclusionLists(exclusionSource);

    const response = await fetchWithTimeout('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: isSpecialty ? 'major-examples' : 'life-business-tech-examples',
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        syllabusScope: lesson.hookSummary,
        major: user.major,
        ...(preferredCategory ? { preferredCategory } : {}),
        notation,
        existingTitles,
        existingScenarios,
        existingNumbers,
        requestedCount: 1,
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (data?.fallback || !Array.isArray(data?.items) || data.items.length === 0) {
      return null;
    }
    return normalizeServerExample(data.items[0], preferredCategory);
  }

  async function generateNextExampleForLockedDomain(lockedTargetDomain: DomainTileId) {
    if (generatingDomainRef.current !== null) return;
    generatingDomainRef.current = lockedTargetDomain;
    setGeneratingDomain(lockedTargetDomain);

    // Lock activeDomain strictly to the domain the user clicked on
    setActiveDomain(lockedTargetDomain);

    const snapshotList = deckState.examplesByDomain[lockedTargetDomain];
    let acceptedItem: DeckExampleItem | null = null;

    try {
      const firstCandidate = await requestServerExampleForDomain(
        lockedTargetDomain,
        snapshotList
      );
      if (firstCandidate && !isDuplicateOrNearDuplicate(firstCandidate, snapshotList)) {
        acceptedItem = firstCandidate;
      } else if (firstCandidate) {
        // Server produced a duplicate or near-duplicate — retry once with rejected item in exclusion list
        const expandedExclusions = [...snapshotList, firstCandidate];
        const retryCandidate = await requestServerExampleForDomain(
          lockedTargetDomain,
          expandedExclusions
        );
        if (retryCandidate && !isDuplicateOrNearDuplicate(retryCandidate, snapshotList)) {
          acceptedItem = retryCandidate;
        }
      }
    } catch {
      // Offline or timeout — seamlessly fall through to unique local/parametric fallback
    }

    setDeckState((prev) => {
      const currentList = prev.examplesByDomain[lockedTargetDomain];
      const finalCandidate =
        acceptedItem && !isDuplicateOrNearDuplicate(acceptedItem, currentList)
          ? acceptedItem
          : getUniqueFallbackExampleForDomain(lockedTargetDomain, currentList);

      // Final safety check: never append identical/near-identical item
      const safeCandidate = isDuplicateOrNearDuplicate(finalCandidate, currentList)
        ? generateOfflineParametricExample(
            lockedTargetDomain,
            user.major,
            [
              ...currentList,
              {
                ...finalCandidate,
                numericalCue: `${finalCandidate.numericalCue} ${extractSignificantNumbers(finalCandidate.title).join(' ')}`,
              },
            ],
            currentList.length + 31
          )
        : finalCandidate;

      const updatedList = [...currentList, safeCandidate];
      return {
        examplesByDomain: {
          ...prev.examplesByDomain,
          [lockedTargetDomain]: updatedList,
        },
        activeIndexByDomain: {
          ...prev.activeIndexByDomain,
          [lockedTargetDomain]: updatedList.length - 1,
        },
      };
    });

    // Guarantee activeDomain remains locked to lockedTargetDomain after generation completes
    setActiveDomain(lockedTargetDomain);
    generatingDomainRef.current = null;
    setGeneratingDomain(null);
  }

  function handleDomainTileClick(tileId: DomainTileId) {
    // While generating for a locked target domain, do not switch away
    if (generatingDomainRef.current !== null) return;

    setActiveDomain(tileId);
    if (deckState.examplesByDomain[tileId].length === 0) {
      setDeckState((prev) => {
        if (prev.examplesByDomain[tileId].length > 0) return prev;
        const starter = getUniqueFallbackExampleForDomain(tileId, []);
        return {
          examplesByDomain: {
            ...prev.examplesByDomain,
            [tileId]: [starter],
          },
          activeIndexByDomain: {
            ...prev.activeIndexByDomain,
            [tileId]: 0,
          },
        };
      });
    }
  }

  function handleGenerateMoreExamples() {
    const targetDomain = activeDomainRef.current;
    if (!targetDomain || generatingDomainRef.current !== null) return;
    generateNextExampleForLockedDomain(targetDomain);
  }

  function handlePrevInsideCard() {
    const targetDomain = activeDomainRef.current;
    if (!targetDomain) return;
    setDeckState((prev) => {
      const curIdx = prev.activeIndexByDomain[targetDomain];
      if (curIdx <= 0) return prev;
      return {
        ...prev,
        activeIndexByDomain: {
          ...prev.activeIndexByDomain,
          [targetDomain]: curIdx - 1,
        },
      };
    });
  }

  function handleNextInsideCard() {
    const targetDomain = activeDomainRef.current;
    if (!targetDomain || generatingDomainRef.current !== null) return;

    const currentList = deckState.examplesByDomain[targetDomain];
    const currentIdx = deckState.activeIndexByDomain[targetDomain];

    if (currentIdx < currentList.length - 1) {
      setDeckState((prev) => ({
        ...prev,
        activeIndexByDomain: {
          ...prev.activeIndexByDomain,
          [targetDomain]: Math.min(
            prev.examplesByDomain[targetDomain].length - 1,
            prev.activeIndexByDomain[targetDomain] + 1
          ),
        },
      }));
      return;
    }

    generateNextExampleForLockedDomain(targetDomain);
  }

  function getLifeCategoryMeta(tileId: Exclude<DomainTileId, 'specialty'>) {
    if (tileId === 'business') {
      return {
        label: 'الأعمال والمال',
        cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
        icon: <Briefcase className="h-3.5 w-3.5" />,
      };
    }
    if (tileId === 'tech') {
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

  const isNextDisabled = !activeDomain || deckLoading;

  const lifeCatMeta =
    activeDomain && activeDomain !== 'specialty'
      ? getLifeCategoryMeta(activeDomain)
      : null;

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
      badgeText: formatExampleCountBadge(deckState.examplesByDomain.specialty.length, notation),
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
      badgeText: formatExampleCountBadge(deckState.examplesByDomain.daily.length, notation),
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
      badgeText: formatExampleCountBadge(deckState.examplesByDomain.tech.length, notation),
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
      badgeText: formatExampleCountBadge(deckState.examplesByDomain.business.length, notation),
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

      {/* 2. Main Dark Card with Integrated 2x2 Domain Tiles + Active Domain Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-6 text-white shadow-sm space-y-5">
        {/* 2x2 Interactive Domain Tiles Grid (Always visible at top) */}
        <div
          className="grid grid-cols-2 gap-2 sm:gap-3"
          role="tablist"
          aria-label="أقسام التطبيقات الواقعية"
        >
          {domainTiles.map((tile) => {
            const Icon = tile.icon;
            const isSelected = activeDomain === tile.id;
            const isLockedOther = deckLoading && !isSelected;
            return (
              <button
                key={tile.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                disabled={isLockedOther}
                onClick={() => handleDomainTileClick(tile.id)}
                className={`min-w-0 rounded-xl border p-2.5 sm:p-3.5 text-right transition-all ${
                  isSelected
                    ? tile.activeCardCls
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 hover:bg-slate-900'
                } ${isLockedOther ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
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

        {/* Example Content: hidden until one of the 4 domain tiles is clicked */}
        {activeDomain && activeExample && (
          <motion.div
            key={`${activeDomain}:${activeIdx}:${activeExample.title}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="border-t border-slate-800/90 pt-4 space-y-4"
          >
            {/* Top Domain / Category Badge + Topic Pill + Progress Counter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {activeDomain === 'specialty' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/35 bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-200">
                    <span aria-hidden="true">{majorIcon}</span>
                    <span>التخصص الدراسي: {user.major}</span>
                  </span>
                ) : (
                  lifeCatMeta && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${lifeCatMeta.cls}`}
                    >
                      {lifeCatMeta.icon}
                      <span>{lifeCatMeta.label}</span>
                    </span>
                  )
                )}

                <span className="rounded-lg border border-teal-400/35 bg-teal-500/15 px-2.5 py-1 text-[11px] font-bold text-teal-200">
                  {formatMathText(activeExample.topicBadge, notation)}
                </span>
              </div>

              <span className="text-xs font-bold text-slate-300 tabular-nums">
                {formatMathText(`${activeIdx + 1} من ${activeItems.length}`, notation)}
              </span>
            </div>

            {/* Card Title */}
            <h3 className="font-display text-base font-bold leading-snug text-white sm:text-xl">
              {formatMathText(activeExample.title, notation)}
            </h3>

            {/* Scenario-Aligned Photo or Exact Visual Diagram */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900">
              {resolvedImageUrl ? (
                <img
                  src={resolvedImageUrl}
                  alt={activeExample.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-900/90 px-4 text-center text-xs text-slate-300">
                  <ImageIcon className="h-6 w-6 animate-pulse text-blue-400" />
                  <span>جاري توليد صورة مطابقة لمشهد المثال...</span>
                </div>
              )}
            </div>

            {/* Structured Content Directly Below The Image */}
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
                  {activeDomain === 'specialty' && activeIdx === 0 && (
                    <span className="text-[11px] leading-relaxed text-slate-400">
                      {formatMathText(overview.whereUsed, notation)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Inside-Card Navigation Controls + Generate More Examples Action */}
            <div className="space-y-3 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between gap-2">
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
                  {activeDomain === 'specialty'
                    ? formatMathText(
                        `التخصص الدراسي (${activeIdx + 1} / ${activeItems.length})`,
                        notation
                      )
                    : formatMathText(
                        `${lifeCatMeta?.label ?? ''} (${activeIdx + 1} / ${activeItems.length})`,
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

              <button
                type="button"
                disabled={deckLoading}
                onClick={handleGenerateMoreExamples}
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                  deckLoading
                    ? 'border-slate-800 bg-slate-900 text-slate-400 cursor-wait'
                    : 'border-blue-500/50 bg-blue-600 text-white hover:bg-blue-500 cursor-pointer shadow-xs'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  {deckLoading ? 'جاري توليد المثال التالي...' : 'توليد المزيد من الأمثلة'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </div>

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
