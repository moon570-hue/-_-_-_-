import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookCheck,
  CheckCircle2,
  Compass,
  HelpCircle,
  Layers,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  ExerciseCategory,
  LessonData,
  NotationMode,
  SmartExerciseItem,
} from '../types';
import {
  CORE_EXERCISES_PER_CATEGORY,
  generateParametricSimilarExercise,
  getFallbackPoolForLesson,
  getInitialExercisesForLesson,
  isExerciseSafeForLesson,
  MAX_EXTRA_EXERCISES_PER_CATEGORY,
  TOTAL_CORE_EXERCISES,
} from '../data/lesson1GraduatedExercises';
import { formatMathText, isMathAnswerCorrect, normalizeMathAnswer } from '../utils/notation';

interface GraduatedExercisesTabProps {
  lesson: LessonData;
  previousLessons?: LessonData[];
  notation: NotationMode;
  onProgressChange?: (solvedCount: number, totalCount: number) => void;
}

interface ExerciseInteractionState {
  input: string;
  status: 'idle' | 'correct' | 'wrong';
  checkedInput: string;
  showInitialHint: boolean;
  showFirstStepHint: boolean;
  emptyWarning: boolean;
}

const DEFAULT_INTERACTION: ExerciseInteractionState = {
  input: '',
  status: 'idle',
  checkedInput: '',
  showInitialHint: false,
  showFirstStepHint: false,
  emptyWarning: false,
};

const CATEGORY_META: Record<
  ExerciseCategory,
  {
    tabLabel: string;
    badgeLabel: string;
    description: string;
    generateButtonLabel: string;
    badgeCls: string;
  }
> = {
  graduated: {
    tabLabel: '١. التمارين المتدرجة',
    badgeLabel: 'التمارين المتدرجة',
    description: 'تدرّج من السهل إلى المتوسط ضمن مهارات الدرس الحالي فقط.',
    generateButtonLabel: 'توليد أسئلة إضافية',
    badgeCls: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  cumulative: {
    tabLabel: '٢. التمارين التراكمية',
    badgeLabel: 'التمارين التراكمية',
    description: 'دمج مهارتين أو أكثر مما تعلمته حتى الآن دون أي موضوعات لم تُدرس بعد.',
    generateButtonLabel: 'توليد أسئلة إضافية',
    badgeCls: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  integrative: {
    tabLabel: '٣. التمارين التكاملية',
    badgeLabel: 'التمارين التكاملية',
    description: 'مسائل متعددة الأفكار وتطبيقات واقعية في حدود توصيف الدرس.',
    generateButtonLabel: 'توليد أسئلة إضافية',
    badgeCls: 'border-teal-200 bg-teal-50 text-teal-800',
  },
};

function normalizeServerExercise(
  raw: unknown,
  category: ExerciseCategory,
  difficulty: 'easy' | 'medium',
  fallbackConceptKey: string
): SmartExerciseItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const topicTitle = typeof obj.topicTitle === 'string' ? obj.topicTitle.trim() : '';
  const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
  const displayAnswer = typeof obj.displayAnswer === 'string' ? obj.displayAnswer.trim() : '';
  const initialHint = typeof obj.initialHint === 'string' ? obj.initialHint.trim() : '';
  const firstStepHint = typeof obj.firstStepHint === 'string' ? obj.firstStepHint.trim() : '';
  const ruleUsed = typeof obj.ruleUsed === 'string' ? obj.ruleUsed.trim() : '';
  const whyCorrect = typeof obj.whyCorrect === 'string' ? obj.whyCorrect.trim() : '';
  const mistakeClue = typeof obj.mistakeClue === 'string' ? obj.mistakeClue.trim() : '';
  const steps = Array.isArray(obj.steps)
    ? obj.steps.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];
  const rawAcceptable = Array.isArray(obj.acceptableAnswers)
    ? obj.acceptableAnswers.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  const acceptableSet = new Set<string>([
    ...rawAcceptable,
    displayAnswer,
    displayAnswer.replace(/,/g, ''),
  ]);
  const acceptableAnswers = Array.from(acceptableSet).filter(Boolean);

  if (
    !topicTitle ||
    !prompt ||
    !displayAnswer ||
    !initialHint ||
    !firstStepHint ||
    !ruleUsed ||
    !whyCorrect ||
    !mistakeClue ||
    steps.length === 0 ||
    acceptableAnswers.length === 0
  ) {
    return null;
  }

  return {
    id: `ai-ex-${category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    difficulty,
    topicTitle,
    conceptKey: fallbackConceptKey,
    prompt,
    acceptableAnswers,
    displayAnswer,
    initialHint,
    firstStepHint,
    ruleUsed,
    steps,
    whyCorrect,
    mistakeClue,
  };
}

export function GraduatedExercisesTab({
  lesson,
  previousLessons = [],
  notation,
  onProgressChange,
}: GraduatedExercisesTabProps) {
  const [activeCategory, setActiveCategory] = useState<ExerciseCategory>('graduated');

  const [decks, setDecks] = useState<Record<ExerciseCategory, SmartExerciseItem[]>>(() => ({
    graduated: getInitialExercisesForLesson(lesson, 'graduated'),
    cumulative: getInitialExercisesForLesson(lesson, 'cumulative'),
    integrative: getInitialExercisesForLesson(lesson, 'integrative'),
  }));

  const [indices, setIndices] = useState<Record<ExerciseCategory, number>>({
    graduated: 0,
    cumulative: 0,
    integrative: 0,
  });

  const [interactions, setInteractions] = useState<Record<string, ExerciseInteractionState>>({});
  const [completedCoreIds, setCompletedCoreIds] = useState<Record<string, boolean>>({});
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>({});
  const [generatingMore, setGeneratingMore] = useState(false);
  const [generatingSimilar, setGeneratingSimilar] = useState(false);
  const [generationFeedback, setGenerationFeedback] = useState<{
    category: ExerciseCategory;
    tone: 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const decksRef = useRef(decks);
  decksRef.current = decks;
  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;

  const prevLessonIdRef = useRef(lesson.id);
  useEffect(() => {
    if (prevLessonIdRef.current === lesson.id) return;
    prevLessonIdRef.current = lesson.id;
    setDecks({
      graduated: getInitialExercisesForLesson(lesson, 'graduated'),
      cumulative: getInitialExercisesForLesson(lesson, 'cumulative'),
      integrative: getInitialExercisesForLesson(lesson, 'integrative'),
    });
    setIndices({ graduated: 0, cumulative: 0, integrative: 0 });
    setInteractions({});
    setCompletedCoreIds({});
    setSolvedIds({});
    setGenerationFeedback(null);
  }, [lesson]);

  const rawActiveDeck = decks[activeCategory];
  const activeDeck = useMemo(
    () =>
      rawActiveDeck.length > 0
        ? rawActiveDeck
        : getInitialExercisesForLesson(lesson, activeCategory),
    [rawActiveDeck, lesson, activeCategory]
  );

  const activeIdx = Math.min(Math.max(0, indices[activeCategory] ?? 0), Math.max(0, activeDeck.length - 1));
  const currentExercise = activeDeck[activeIdx];
  const currentMeta = CATEGORY_META[activeCategory];

  const currentInteraction = currentExercise
    ? (interactions[currentExercise.id] ?? DEFAULT_INTERACTION)
    : DEFAULT_INTERACTION;

  const coreItems = useMemo(() => activeDeck.filter((ex) => ex.isCore), [activeDeck]);
  const extraItems = useMemo(() => activeDeck.filter((ex) => !ex.isCore), [activeDeck]);
  const isCurrentCore = Boolean(currentExercise?.isCore);
  const corePos = isCurrentCore
    ? Math.max(0, coreItems.findIndex((ex) => ex.id === currentExercise?.id)) + 1
    : 0;
  const extraPos = !isCurrentCore
    ? Math.max(0, extraItems.findIndex((ex) => ex.id === currentExercise?.id)) + 1
    : 0;

  const reachedExtraMax = extraItems.length >= MAX_EXTRA_EXERCISES_PER_CATEGORY;

  const coreStats = useMemo(() => {
    const categories: ExerciseCategory[] = ['graduated', 'cumulative', 'integrative'];
    const perCategory: Record<ExerciseCategory, { done: number; total: number }> = {
      graduated: { done: 0, total: 0 },
      cumulative: { done: 0, total: 0 },
      integrative: { done: 0, total: 0 },
    };
    let doneTotal = 0;
    let totalCore = 0;

    for (const cat of categories) {
      let catDone = 0;
      let catTotal = 0;
      for (const ex of decks[cat]) {
        if (ex.isCore) {
          catTotal += 1;
          if (completedCoreIds[ex.id]) {
            catDone += 1;
          }
        }
      }
      perCategory[cat] = { done: catDone, total: catTotal || CORE_EXERCISES_PER_CATEGORY };
      doneTotal += catDone;
      totalCore += catTotal || CORE_EXERCISES_PER_CATEGORY;
    }

    return {
      perCategory,
      doneTotal,
      totalCore: totalCore || TOTAL_CORE_EXERCISES,
    };
  }, [decks, completedCoreIds]);

  const previousLessonsSummary = useMemo(() => {
    if (previousLessons.length === 0) return '';
    return previousLessons.map((l) => `الدرس ${l.id}: ${l.title} (${l.hookSummary})`).join(' | ');
  }, [previousLessons]);

  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;
  const lastReportedProgressRef = useRef<{ solved: number; total: number } | null>(null);

  // Sync Tab 3 core progress (out of 9) & unlock progress in parent Mastery bar only when values actually change
  useEffect(() => {
    if (!onProgressChangeRef.current) return;
    const solved = coreStats.doneTotal;
    const total = coreStats.totalCore;
    const last = lastReportedProgressRef.current;
    if (last && last.solved === solved && last.total === total) return;
    lastReportedProgressRef.current = { solved, total };
    onProgressChangeRef.current(solved, total);
  }, [coreStats]);

  function updateCurrentInteraction(patch: Partial<ExerciseInteractionState>) {
    if (!currentExercise) return;
    setInteractions((prev) => ({
      ...prev,
      [currentExercise.id]: {
        ...(prev[currentExercise.id] ?? DEFAULT_INTERACTION),
        ...patch,
      },
    }));
  }

  function handleCheckAnswer() {
    if (!currentExercise) return;
    const trimmed = currentInteraction.input.trim();
    if (!trimmed) {
      updateCurrentInteraction({ emptyWarning: true });
      return;
    }

    const commaStripped = lesson.id === 1 ? trimmed.replace(/،|,/g, '') : trimmed;
    const correct =
      isMathAnswerCorrect(trimmed, currentExercise.acceptableAnswers) ||
      isMathAnswerCorrect(commaStripped, currentExercise.acceptableAnswers);

    updateCurrentInteraction({
      status: correct ? 'correct' : 'wrong',
      checkedInput: trimmed,
      emptyWarning: false,
    });

    // Mark core exercises completed immediately upon submission (both correct and incorrect, since full steps are shown)
    if (currentExercise.isCore) {
      setCompletedCoreIds((prev) =>
        prev[currentExercise.id] ? prev : { ...prev, [currentExercise.id]: true }
      );
    }

    if (correct) {
      setSolvedIds((prev) =>
        prev[currentExercise.id] ? prev : { ...prev, [currentExercise.id]: true }
      );
    }
  }

  function getMistakeFeedbackText(ex: SmartExerciseItem, checkedRaw: string): string {
    const norm = normalizeMathAnswer(checkedRaw);
    if (norm && ex.specificMistakes) {
      for (const m of ex.specificMistakes) {
        if (m.wrongValues.some((w) => normalizeMathAnswer(w) === norm)) {
          return m.clue;
        }
      }
    }
    return ex.mistakeClue;
  }

  async function handleGenerateMoreInCategory() {
    const targetCategory = activeCategoryRef.current;
    const initialList = decksRef.current[targetCategory] ?? [];
    const initialExtras = initialList.filter((ex) => !ex.isCore);
    if (generatingMore || generatingSimilar || initialExtras.length >= MAX_EXTRA_EXERCISES_PER_CATEGORY) {
      return;
    }

    setGeneratingMore(true);
    setGenerationFeedback(null);

    const nextDifficulty: 'easy' | 'medium' = initialExtras.length < 3 ? 'easy' : 'medium';
    const existingPrompts = new Set(initialList.map((ex) => ex.prompt.trim()));
    const fallbackPool = getFallbackPoolForLesson(lesson, targetCategory);
    const seedExercise = currentExercise ?? initialList[0];

    try {
      let nextItem: SmartExerciseItem | null = null;
      let apiHadError = false;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'graduated-category-exercise',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            category: targetCategory,
            difficulty: nextDifficulty,
            notation,
            existingPrompts: Array.from(existingPrompts),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data?.fallback && data?.item) {
            const normalized = normalizeServerExercise(
              data.item,
              targetCategory,
              nextDifficulty,
              seedExercise?.conceptKey ?? `${targetCategory}-ai`
            );
            if (
              normalized &&
              isExerciseSafeForLesson(lesson.id, normalized) &&
              !existingPrompts.has(normalized.prompt.trim())
            ) {
              nextItem = normalized;
            }
          }
        } else {
          apiHadError = true;
        }
      } catch {
        apiHadError = true;
      } finally {
        clearTimeout(timeoutId);
      }

      if (!nextItem) {
        const poolMatch = fallbackPool.find((ex) => !existingPrompts.has(ex.prompt.trim()));
        if (poolMatch) {
          nextItem = poolMatch;
        } else if (seedExercise) {
          nextItem = generateParametricSimilarExercise(lesson, seedExercise, existingPrompts);
        }
      }

      if (!nextItem) {
        setGenerationFeedback({
          category: targetCategory,
          tone: 'error',
          message: 'تعذر تجهيز سؤال إضافي جديد الآن. حاول مجدداً.',
        });
        return;
      }

      const uniqueExtra: SmartExerciseItem = {
        ...nextItem,
        id: `extra-${targetCategory}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: targetCategory,
        isCore: false,
      };

      const latestList = decksRef.current[targetCategory] ?? [];
      const corePart = latestList.filter((ex) => ex.isCore);
      const extraPart = latestList.filter((ex) => !ex.isCore);
      if (extraPart.length >= MAX_EXTRA_EXERCISES_PER_CATEGORY) {
        return;
      }

      const updatedDeck = [...corePart, ...extraPart, uniqueExtra];
      const newExtraIndex = updatedDeck.length - 1;
      setDecks((prev) => ({ ...prev, [targetCategory]: updatedDeck }));
      setIndices((prev) => ({ ...prev, [targetCategory]: newExtraIndex }));
      setGenerationFeedback({
        category: targetCategory,
        tone: apiHadError ? 'warning' : 'info',
        message: apiHadError
          ? 'تم توليد سؤال إضافي من البنك الموثّق لتوصيف الدرس (لا يُحتسب ضمن الـ 9 الأساسية).'
          : 'تمت إضافة سؤال إضافي جديد للتدريب الاختياري (لا يُحتسب ضمن الـ 9 الأساسية).',
      });
    } finally {
      setGeneratingMore(false);
    }
  }

  async function handleGenerateSimilarExercise() {
    const targetCategory = activeCategoryRef.current;
    const targetSource = currentExercise;
    if (!targetSource || generatingSimilar || generatingMore) return;

    setGeneratingSimilar(true);
    setGenerationFeedback(null);

    const initialList = decksRef.current[targetCategory] ?? [];
    const existingPrompts = new Set(initialList.map((ex) => ex.prompt.trim()));
    existingPrompts.add(targetSource.prompt.trim());

    try {
      let similarItem: SmartExerciseItem | null = null;
      let apiHadError = false;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'similar-exercise',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            category: targetCategory,
            difficulty: targetSource.difficulty,
            topicTitle: targetSource.topicTitle,
            sourcePrompt: targetSource.prompt,
            notation,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data?.fallback && data?.item) {
            const normalized = normalizeServerExercise(
              data.item,
              targetCategory,
              targetSource.difficulty,
              targetSource.conceptKey
            );
            if (
              normalized &&
              isExerciseSafeForLesson(lesson.id, normalized) &&
              !existingPrompts.has(normalized.prompt.trim())
            ) {
              similarItem = { ...normalized, isSimilarVariant: true, isCore: false };
            }
          }
        } else {
          apiHadError = true;
        }
      } catch {
        apiHadError = true;
      } finally {
        clearTimeout(timeoutId);
      }

      if (!similarItem) {
        similarItem = generateParametricSimilarExercise(lesson, targetSource, existingPrompts);
      }

      const uniqueSimilar: SmartExerciseItem = {
        ...similarItem,
        id: `sim-${targetCategory}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: targetCategory,
        isSimilarVariant: true,
        isCore: false,
      };

      const latestList = decksRef.current[targetCategory] ?? [];
      const corePart = latestList.filter((ex) => ex.isCore);
      const extraPart = latestList.filter((ex) => !ex.isCore);
      const nextExtras =
        extraPart.length < MAX_EXTRA_EXERCISES_PER_CATEGORY
          ? [...extraPart, uniqueSimilar]
          : [...extraPart.slice(1), uniqueSimilar];
      const updatedDeck = [...corePart, ...nextExtras];
      const newExtraIndex = updatedDeck.length - 1;

      setDecks((prev) => ({ ...prev, [targetCategory]: updatedDeck }));
      setIndices((prev) => ({ ...prev, [targetCategory]: newExtraIndex }));
      setGenerationFeedback({
        category: targetCategory,
        tone: apiHadError ? 'warning' : 'info',
        message: 'تم تجهيز تمرين مشابه للتدريب بنفس المفهوم والمستوى (اختياري ولا يُحتسب ضمن الـ 9).',
      });
    } finally {
      setGeneratingSimilar(false);
    }
  }

  function handlePrevExercise() {
    if (activeIdx <= 0) return;
    setIndices((prev) => ({
      ...prev,
      [activeCategory]: Math.max(0, activeIdx - 1),
    }));
  }

  function handleNextExercise() {
    if (activeIdx >= activeDeck.length - 1) return;
    setIndices((prev) => ({
      ...prev,
      [activeCategory]: Math.min(activeDeck.length - 1, activeIdx + 1),
    }));
  }

  const categoryIcon = (cat: ExerciseCategory) => {
    if (cat === 'graduated') return <ListChecks className="h-3.5 w-3.5 shrink-0" />;
    if (cat === 'cumulative') return <Layers className="h-3.5 w-3.5 shrink-0" />;
    return <Compass className="h-3.5 w-3.5 shrink-0" />;
  };

  return (
    <div className="space-y-4">
      {/* Compact Overall Core Progress Bar (out of 9 core exercises: 3 + 3 + 3) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <span>تقدّم التمارين الأساسية (لفتح المحطة التالية):</span>
        </div>
        <span
          className={`rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums ${
            coreStats.doneTotal >= coreStats.totalCore
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-blue-200 bg-white text-blue-800'
          }`}
        >
          {formatMathText(`${coreStats.doneTotal} من ${coreStats.totalCore}`, notation)}
        </span>
      </div>

      {/* 1. Three-Category Segmented Sub-Switcher */}
      <div
        className="rounded-xl border border-slate-200 bg-slate-100 p-1.5"
        role="tablist"
        aria-label="فئات التمارين"
      >
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
          {(['graduated', 'cumulative', 'integrative'] as ExerciseCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const isSelected = activeCategory === cat;
            const catProgress = coreStats.perCategory[cat];
            const catComplete = catProgress.done >= catProgress.total;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] inline-flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer sm:w-full ${
                  isSelected
                    ? 'bg-white text-blue-800 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {categoryIcon(cat)}
                  <span>{meta.tabLabel}</span>
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    catComplete
                      ? 'bg-emerald-100 text-emerald-800'
                      : isSelected
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {formatMathText(`${catProgress.done}/${catProgress.total}`, notation)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Single Active Exercise Card (primary focus right below category switcher) */}
      {currentExercise && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          {/* Card Header: Number, Category Badge, Difficulty & Core/Optional Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                {formatMathText(
                  isCurrentCore
                    ? `تمرين أساسي ${corePos} من ${coreItems.length}`
                    : currentExercise.isSimilarVariant
                      ? `تمرين مشابه · إضافي ${extraPos} من ${extraItems.length}`
                      : `سؤال إضافي ${extraPos} من ${extraItems.length}`,
                  notation
                )}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${currentMeta.badgeCls}`}
              >
                {categoryIcon(activeCategory)}
                <span>{currentMeta.badgeLabel}</span>
              </span>

              <span
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                  currentExercise.difficulty === 'easy'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {currentExercise.difficulty === 'easy' ? 'سهل' : 'متوسط'}
              </span>

              {currentExercise.isCore ? (
                <span className="rounded-lg border border-blue-200 bg-blue-50/70 px-2 py-1 text-[11px] font-bold text-blue-800">
                  {formatMathText(`أساسي (ضمن الـ ${TOTAL_CORE_EXERCISES})`, notation)}
                </span>
              ) : (
                <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
                  {currentExercise.isSimilarVariant ? 'تدريب مشابه (اختياري)' : 'سؤال إضافي (اختياري)'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                {formatMathText(currentExercise.topicTitle, notation)}
              </span>
              {(solvedIds[currentExercise.id] || completedCoreIds[currentExercise.id]) && (
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600 shrink-0"
                  aria-label="تم التحقق وعرض الحل"
                />
              )}
            </div>
          </div>

          {/* Clear Problem Statement */}
          <div className="font-display text-base sm:text-lg font-bold leading-relaxed text-slate-900">
            {formatMathText(currentExercise.prompt, notation)}
          </div>

          {/* Answer Input + Check Answer Button */}
          <div className="space-y-2.5">
            <label
              htmlFor={`smart-exercise-input-${currentExercise.id}`}
              className="block text-xs font-semibold text-slate-600"
            >
              أدخل إجابتك:
            </label>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id={`smart-exercise-input-${currentExercise.id}`}
                type="text"
                value={currentInteraction.input}
                onChange={(e) => {
                  updateCurrentInteraction({
                    input: e.target.value,
                    emptyWarning: false,
                    ...(currentInteraction.status !== 'idle' ? { status: 'idle' } : {}),
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCheckAnswer();
                  }
                }}
                placeholder={
                  currentExercise.inputHint
                    ? formatMathText(currentExercise.inputHint, notation)
                    : 'اكتب الإجابة هنا...'
                }
                className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-4 font-math text-base text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />

              <button
                type="button"
                onClick={handleCheckAnswer}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer shrink-0"
              >
                <BookCheck className="h-4 w-4 shrink-0" />
                <span>تحقق من الإجابة</span>
              </button>
            </div>

            {currentInteraction.emptyWarning && (
              <p className="text-xs font-semibold text-amber-700">
                اكتب إجابتك أولاً ثم اضغط على «تحقق من الإجابة».
              </p>
            )}
          </div>

          {/* Two Progressive Hint Triggers Below Input (Before Checking) */}
          {currentInteraction.status === 'idle' && (
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentInteraction({
                      showInitialHint: !currentInteraction.showInitialHint,
                    })
                  }
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    currentInteraction.showInitialHint
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>تلميح أولي</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateCurrentInteraction({
                      showFirstStepHint: !currentInteraction.showFirstStepHint,
                    })
                  }
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    currentInteraction.showFirstStepHint
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>خطوة مساعدة</span>
                </button>
              </div>

              {currentInteraction.showInitialHint && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                  <span className="font-bold">تلميح أولي: </span>
                  <span>{formatMathText(currentExercise.initialHint, notation)}</span>
                </div>
              )}

              {currentInteraction.showFirstStepHint && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-950">
                  <span className="font-bold">الخطوة الأولى: </span>
                  <span>{formatMathText(currentExercise.firstStepHint, notation)}</span>
                </div>
              )}
            </div>
          )}

          {/* 3. Rich Immediate Feedback After Clicking "تحقق من الإجابة" */}
          {currentInteraction.status !== 'idle' && (
            <div
              className={`rounded-xl border p-4 space-y-3.5 ${
                currentInteraction.status === 'correct'
                  ? 'border-emerald-200 bg-emerald-50/75'
                  : 'border-rose-200 bg-rose-50/75'
              }`}
            >
              {/* Status Headline */}
              {currentInteraction.status === 'correct' ? (
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                  <span>
                    أحسنت! إجابتك (
                    <span className="font-math">
                      {formatMathText(currentExercise.displayAnswer, notation)}
                    </span>
                    ) صحيحة تماماً.
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-950">
                    <XCircle className="h-5 w-5 text-rose-700 shrink-0" />
                    <span>
                      إجابتك (
                      <span className="font-math">
                        {formatMathText(currentInteraction.checkedInput, notation)}
                      </span>
                      ) غير صحيحة هذه المرة — لا تقلق، الفكرة ستتضح الآن!
                    </span>
                  </div>

                  {/* Mistake Clue */}
                  <div className="rounded-lg border border-rose-200/80 bg-white/85 px-3 py-2 text-xs leading-relaxed text-rose-950">
                    <span className="font-bold text-rose-800">أين حدث الخطأ؟ </span>
                    <span>
                      {formatMathText(
                        getMistakeFeedbackText(currentExercise, currentInteraction.checkedInput),
                        notation
                      )}
                    </span>
                  </div>
                </div>
              )}

              {/* Rule Used */}
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
                <div className="font-bold text-blue-800 mb-0.5">القاعدة المستخدمة:</div>
                <div>{formatMathText(currentExercise.ruleUsed, notation)}</div>
              </div>

              {/* Complete Step-by-Step Solution */}
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-900">
                  <span>الحل بالخطوات:</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-math text-blue-800">
                    الإجابة الصحيحة: {formatMathText(currentExercise.displayAnswer, notation)}
                  </span>
                </div>
                <ol className="space-y-1 text-xs leading-relaxed text-slate-700 list-decimal list-inside">
                  {currentExercise.steps.map((step, idx) => (
                    <li key={idx}>{formatMathText(step, notation)}</li>
                  ))}
                </ol>
              </div>

              {/* Why This Result Is Right */}
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
                <span className="font-bold text-emerald-800">لماذا هذه الإجابة صحيحة؟ </span>
                <span>{formatMathText(currentExercise.whyCorrect, notation)}</span>
              </div>

              {/* Similar Exercise CTA in Both Cases */}
              <div className="pt-0.5">
                <button
                  type="button"
                  disabled={generatingSimilar || generatingMore}
                  onClick={handleGenerateSimilarExercise}
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-white px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-50 transition-colors cursor-pointer shadow-2xs"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 shrink-0 ${generatingSimilar ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {generatingSimilar ? 'جاري تجهيز تمرين مشابه...' : 'تمرين مشابه للتدريب'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Clean Previous / Next Controls inside the Category Deck */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={handlePrevExercise}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                activeIdx <= 0
                  ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              <span>السابق</span>
            </button>

            <span className="text-xs font-semibold text-slate-600 tabular-nums text-center">
              {formatMathText(
                isCurrentCore
                  ? extraItems.length > 0
                    ? `${corePos} من ${coreItems.length} · +${extraItems.length} إضافي`
                    : `${corePos} من ${coreItems.length}`
                  : `إضافي ${extraPos} من ${extraItems.length}`,
                notation
              )}
            </span>

            <button
              type="button"
              disabled={activeIdx >= activeDeck.length - 1}
              onClick={handleNextExercise}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                activeIdx >= activeDeck.length - 1
                  ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                  : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 cursor-pointer'
              }`}
            >
              <span>التالي</span>
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* Brief status/error feedback for extra/similar exercise generation */}
      {generationFeedback && generationFeedback.category === activeCategory && (
        <div
          role={generationFeedback.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            generationFeedback.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : generationFeedback.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : 'border-blue-200 bg-blue-50/80 text-blue-900'
          }`}
        >
          {formatMathText(generationFeedback.message, notation)}
        </div>
      )}

      {/* 3. Generate Extra Questions Bar Placed Below Each Category — Excluded From the 9 Unlock Count */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
        <div className="space-y-1">
          <p className="text-xs leading-relaxed text-slate-700">
            {activeCategory === 'cumulative' && lesson.id === 1
              ? 'بما أن هذا هو الدرس الأول، تجمع هذه التمارين بين مهارتين أو أكثر من مهارات الدرس الأول نفسها.'
              : currentMeta.description}
          </p>
          <p className="text-[11px] font-semibold text-slate-500">
            {formatMathText(
              `الأسئلة الإضافية للتدريب الاختياري فقط (${extraItems.length}/${MAX_EXTRA_EXERCISES_PER_CATEGORY}) ولا تُحتسب ضمن الـ ${TOTAL_CORE_EXERCISES} تمارين الأساسية المطلوبة لفتح المحطة التالية.`,
              notation
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={generatingMore || generatingSimilar || reachedExtraMax}
          onClick={handleGenerateMoreInCategory}
          className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            reachedExtraMax
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 cursor-default'
              : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 cursor-pointer'
          }`}
        >
          <Sparkles className={`h-3.5 w-3.5 shrink-0 ${generatingMore ? 'animate-pulse' : ''}`} />
          <span>
            {generatingMore
              ? 'جاري توليد سؤال إضافي...'
              : reachedExtraMax
                ? formatMathText(
                    `اكتملت الأسئلة الإضافية (${MAX_EXTRA_EXERCISES_PER_CATEGORY}/${MAX_EXTRA_EXERCISES_PER_CATEGORY})`,
                    notation
                  )
                : currentMeta.generateButtonLabel}
          </span>
        </button>
      </div>
    </div>
  );
}
